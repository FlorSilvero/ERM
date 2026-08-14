import ExcelJS from "exceljs";
import type { OrderStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import type { CreateExpenseInput } from "./reports.schema";

const PAID_STATUSES: OrderStatus[] = ["PAID", "SHIPPED"];

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfMonthsAgo(date: Date, monthsAgo: number) {
  return new Date(date.getFullYear(), date.getMonth() - monthsAgo, 1);
}

export async function getDashboard(tenantId: string) {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const sixMonthsAgo = startOfMonthsAgo(now, 5);

  const [salesThisMonthAgg, ordersThisMonth, stockLevels, totalCustomers, topProductRows, monthlyOrders, monthlyExpenses] =
    await Promise.all([
      prisma.order.aggregate({
        where: { tenantId, status: { in: PAID_STATUSES }, createdAt: { gte: monthStart } },
        _sum: { total: true },
      }),
      prisma.order.count({ where: { tenantId, createdAt: { gte: monthStart }, status: { not: "CANCELLED" } } }),
      prisma.product.findMany({ where: { tenantId, isActive: true }, select: { stock: true, minStock: true } }),
      prisma.customer.count({ where: { tenantId, isActive: true } }),
      prisma.orderItem.groupBy({
        by: ["productId"],
        where: { order: { tenantId, status: { in: PAID_STATUSES }, createdAt: { gte: monthStart } } },
        _sum: { quantity: true, total: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      prisma.order.findMany({
        where: { tenantId, status: { in: PAID_STATUSES }, createdAt: { gte: sixMonthsAgo } },
        select: { total: true, createdAt: true },
      }),
      prisma.expense.findMany({
        where: { tenantId, date: { gte: sixMonthsAgo } },
        select: { amount: true, date: true },
      }),
    ]);

  const lowStockCount = stockLevels.filter((p) => p.stock <= p.minStock).length;

  const productIds = topProductRows.map((r) => r.productId);
  const products = await prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true, sku: true } });
  const productById = new Map(products.map((p) => [p.id, p]));

  const topProducts = topProductRows.map((r) => ({
    productId: r.productId,
    name: productById.get(r.productId)?.name ?? "Producto eliminado",
    sku: productById.get(r.productId)?.sku ?? "",
    quantitySold: r._sum.quantity ?? 0,
    revenue: Number(r._sum.total ?? 0),
  }));

  const monthBuckets: { month: string; revenue: number; expenses: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const bucketStart = startOfMonthsAgo(now, i);
    const label = bucketStart.toLocaleDateString("es-AR", { month: "short", year: "numeric" });
    monthBuckets.push({ month: label, revenue: 0, expenses: 0 });
  }

  const monthIndex = (date: Date) => {
    const diff = (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth());
    return 5 - diff;
  };

  for (const order of monthlyOrders) {
    const idx = monthIndex(order.createdAt);
    if (idx >= 0 && idx < 6) monthBuckets[idx].revenue += Number(order.total);
  }
  for (const expense of monthlyExpenses) {
    const idx = monthIndex(expense.date);
    if (idx >= 0 && idx < 6) monthBuckets[idx].expenses += Number(expense.amount);
  }

  return {
    salesThisMonth: Number(salesThisMonthAgg._sum.total ?? 0),
    ordersThisMonth,
    lowStockCount,
    totalCustomers,
    topProducts,
    revenueVsExpenses: monthBuckets,
  };
}

export async function createExpense(tenantId: string, input: CreateExpenseInput) {
  return prisma.expense.create({ data: { ...input, tenantId } });
}

export async function listExpenses(tenantId: string, page: number, pageSize: number) {
  const where = { tenantId };
  const [items, total] = await Promise.all([
    prisma.expense.findMany({ where, orderBy: { date: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.expense.count({ where }),
  ]);
  return { items, total, page, pageSize };
}

interface ExportFilters {
  from?: Date;
  to?: Date;
  status?: OrderStatus;
}

export async function exportSales(tenantId: string, filters: ExportFilters, format: "csv" | "xlsx") {
  const orders = await prisma.order.findMany({
    where: {
      tenantId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.from || filters.to
        ? { createdAt: { ...(filters.from ? { gte: filters.from } : {}), ...(filters.to ? { lte: filters.to } : {}) } }
        : {}),
    },
    include: { customer: true },
    orderBy: { createdAt: "desc" },
  });

  const rows = orders.map((o) => ({
    numero: o.orderNumber,
    fecha: o.createdAt.toISOString().slice(0, 10),
    cliente: `${o.customer.firstName} ${o.customer.lastName}`,
    estado: o.status,
    subtotal: Number(o.subtotal),
    descuento: Number(o.discountAmount),
    impuestos: Number(o.taxAmount),
    total: Number(o.total),
  }));

  if (format === "csv") {
    const header = "Numero,Fecha,Cliente,Estado,Subtotal,Descuento,Impuestos,Total";
    const csvLines = rows.map((r) =>
      [r.numero, r.fecha, `"${r.cliente.replace(/"/g, '""')}"`, r.estado, r.subtotal, r.descuento, r.impuestos, r.total].join(","),
    );
    const content = [header, ...csvLines].join("\n");
    return { buffer: Buffer.from(content, "utf-8"), filename: "ventas.csv", contentType: "text/csv" };
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Ventas");
  sheet.columns = [
    { header: "Número", key: "numero", width: 16 },
    { header: "Fecha", key: "fecha", width: 14 },
    { header: "Cliente", key: "cliente", width: 30 },
    { header: "Estado", key: "estado", width: 14 },
    { header: "Subtotal", key: "subtotal", width: 14 },
    { header: "Descuento", key: "descuento", width: 14 },
    { header: "Impuestos", key: "impuestos", width: 14 },
    { header: "Total", key: "total", width: 14 },
  ];
  sheet.addRows(rows);
  sheet.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(buffer),
    filename: "ventas.xlsx",
    contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
}
