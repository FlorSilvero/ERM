import { prisma } from "../../config/prisma";
import { AppError } from "../../common/errors/AppError";
import type { CreateCustomerInput, UpdateCustomerInput } from "./customers.schema";

interface ListFilters {
  page: number;
  pageSize: number;
  search?: string;
}

export async function listCustomers(tenantId: string, filters: ListFilters) {
  const where = {
    tenantId,
    ...(filters.search
      ? {
          OR: [
            { firstName: { contains: filters.search, mode: "insensitive" as const } },
            { lastName: { contains: filters.search, mode: "insensitive" as const } },
            { email: { contains: filters.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.customer.count({ where }),
  ]);

  return { items, total, page: filters.page, pageSize: filters.pageSize };
}

export async function getCustomer(tenantId: string, id: string) {
  const customer = await prisma.customer.findFirst({ where: { id, tenantId } });
  if (!customer) throw AppError.notFound("Cliente no encontrado");
  return customer;
}

export async function createCustomer(tenantId: string, input: CreateCustomerInput) {
  return prisma.customer.create({
    data: { ...input, email: input.email || undefined, tenantId },
  });
}

export async function updateCustomer(tenantId: string, id: string, input: UpdateCustomerInput) {
  await getCustomer(tenantId, id);
  return prisma.customer.update({
    where: { id },
    data: { ...input, email: input.email || undefined },
  });
}

export async function deleteCustomer(tenantId: string, id: string) {
  await getCustomer(tenantId, id);
  return prisma.customer.update({ where: { id }, data: { isActive: false } });
}

export async function getCustomerPurchaseHistory(tenantId: string, id: string) {
  await getCustomer(tenantId, id);

  const orders = await prisma.order.findMany({
    where: { tenantId, customerId: id },
    include: { items: { include: { product: { select: { id: true, name: true, sku: true } } } }, invoice: true },
    orderBy: { createdAt: "desc" },
  });

  const totalSpent = orders
    .filter((o) => o.status === "PAID" || o.status === "SHIPPED")
    .reduce((sum, o) => sum + Number(o.total), 0);

  return { orders, totalOrders: orders.length, totalSpent };
}
