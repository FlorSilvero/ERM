import type { OrderStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../common/errors/AppError";
import { nextSequenceNumber } from "../../common/utils/sequence";
import { calculateOrderTotals } from "./pricing";
import type { CreateOrderInput } from "./sales.schema";

interface ListFilters {
  page: number;
  pageSize: number;
  status?: OrderStatus;
  customerId?: string;
}

const orderInclude = {
  customer: true,
  seller: { select: { id: true, firstName: true, lastName: true } },
  items: { include: { product: { select: { id: true, name: true, sku: true } } } },
  invoice: true,
} as const;

export async function listOrders(tenantId: string, filters: ListFilters) {
  const where = {
    tenantId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.customerId ? { customerId: filters.customerId } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.order.count({ where }),
  ]);

  return { items, total, page: filters.page, pageSize: filters.pageSize };
}

export async function getOrder(tenantId: string, id: string) {
  const order = await prisma.order.findFirst({ where: { id, tenantId }, include: orderInclude });
  if (!order) throw AppError.notFound("Pedido no encontrado");
  return order;
}

export async function createOrder(tenantId: string, sellerId: string, input: CreateOrderInput) {
  return prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.findUniqueOrThrow({ where: { id: tenantId } });

    const customer = await tx.customer.findFirst({ where: { id: input.customerId, tenantId, isActive: true } });
    if (!customer) throw AppError.notFound("Cliente no encontrado");

    const productIds = input.items.map((i) => i.productId);
    const products = await tx.product.findMany({ where: { id: { in: productIds }, tenantId } });
    const productById = new Map(products.map((p) => [p.id, p]));

    for (const item of input.items) {
      const product = productById.get(item.productId);
      if (!product || !product.isActive) {
        throw AppError.badRequest(`Producto no encontrado: ${item.productId}`);
      }
      if (product.stock < item.quantity) {
        throw AppError.badRequest(`Stock insuficiente para "${product.name}". Disponible: ${product.stock}`);
      }
    }

    const defaultTaxRate = Number(tenant.taxRate);
    const totals = calculateOrderTotals(
      input.items.map((item) => ({
        quantity: item.quantity,
        unitPrice: Number(productById.get(item.productId)!.price),
        discount: item.discount,
        taxRate: item.taxRate ?? defaultTaxRate,
      })),
    );

    const orderNumber = await nextSequenceNumber(tx, tenantId, "ORDER", tenant.orderPrefix);

    const order = await tx.order.create({
      data: {
        tenantId,
        orderNumber,
        customerId: input.customerId,
        sellerId,
        status: "PENDING",
        subtotal: totals.subtotal,
        taxAmount: totals.taxAmount,
        discountAmount: totals.discountAmount,
        total: totals.total,
        notes: input.notes,
        items: {
          create: input.items.map((item, idx) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: productById.get(item.productId)!.price,
            discount: totals.lines[idx].discount,
            taxRate: item.taxRate ?? defaultTaxRate,
            total: totals.lines[idx].total,
          })),
        },
      },
      include: orderInclude,
    });

    for (const item of input.items) {
      const product = productById.get(item.productId)!;
      await tx.product.update({ where: { id: product.id }, data: { stock: { decrement: item.quantity } } });
      await tx.stockMovement.create({
        data: {
          tenantId,
          productId: product.id,
          type: "OUT",
          quantity: -item.quantity,
          reason: `Pedido ${orderNumber}`,
          referenceType: "ORDER",
          referenceId: order.id,
          userId: sellerId,
        },
      });
    }

    return order;
  });
}

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: [],
  CANCELLED: [],
};

export async function updateOrderStatus(tenantId: string, id: string, userId: string, nextStatus: OrderStatus) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { id, tenantId }, include: { items: true } });
    if (!order) throw AppError.notFound("Pedido no encontrado");

    const allowed = ALLOWED_TRANSITIONS[order.status];
    if (!allowed.includes(nextStatus)) {
      throw AppError.badRequest(`No se puede pasar un pedido de "${order.status}" a "${nextStatus}"`);
    }

    if (nextStatus === "CANCELLED") {
      for (const item of order.items) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
        await tx.stockMovement.create({
          data: {
            tenantId,
            productId: item.productId,
            type: "IN",
            quantity: item.quantity,
            reason: `Cancelación pedido ${order.orderNumber}`,
            referenceType: "ORDER",
            referenceId: order.id,
            userId,
          },
        });
      }
    }

    return tx.order.update({ where: { id }, data: { status: nextStatus }, include: orderInclude });
  });
}
