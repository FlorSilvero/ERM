import { prisma } from "../../config/prisma";
import { AppError } from "../../common/errors/AppError";
import type {
  CategoryInput,
  CreateProductInput,
  StockMovementInput,
  SupplierInput,
  UpdateProductInput,
} from "./inventory.schema";

interface Pagination {
  page: number;
  pageSize: number;
}

// ---------------------------------------------------------------------------
// PRODUCTS
// ---------------------------------------------------------------------------

interface ListProductsFilters extends Pagination {
  search?: string;
  categoryId?: string;
  supplierId?: string;
  lowStock?: boolean;
}

export async function listProducts(tenantId: string, filters: ListProductsFilters) {
  const where = {
    tenantId,
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.supplierId ? { supplierId: filters.supplierId } : {}),
    ...(filters.search
      ? {
          OR: [
            { name: { contains: filters.search, mode: "insensitive" as const } },
            { sku: { contains: filters.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: true, supplier: true },
      orderBy: { name: "asc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.product.count({ where }),
  ]);

  const filtered = filters.lowStock ? items.filter((p) => p.stock <= p.minStock) : items;

  return { items: filtered, total: filters.lowStock ? filtered.length : total, page: filters.page, pageSize: filters.pageSize };
}

export async function getProduct(tenantId: string, id: string) {
  const product = await prisma.product.findFirst({
    where: { id, tenantId },
    include: { category: true, supplier: true },
  });
  if (!product) throw AppError.notFound("Producto no encontrado");
  return product;
}

export async function createProduct(tenantId: string, input: CreateProductInput) {
  const duplicate = await prisma.product.findUnique({ where: { tenantId_sku: { tenantId, sku: input.sku } } });
  if (duplicate) throw AppError.conflict("Ya existe un producto con ese SKU");

  return prisma.product.create({
    data: { ...input, tenantId },
    include: { category: true, supplier: true },
  });
}

export async function updateProduct(tenantId: string, id: string, input: UpdateProductInput) {
  await getProduct(tenantId, id);

  if (input.sku) {
    const duplicate = await prisma.product.findUnique({ where: { tenantId_sku: { tenantId, sku: input.sku } } });
    if (duplicate && duplicate.id !== id) throw AppError.conflict("Ya existe un producto con ese SKU");
  }

  return prisma.product.update({
    where: { id },
    data: input,
    include: { category: true, supplier: true },
  });
}

export async function deleteProduct(tenantId: string, id: string) {
  await getProduct(tenantId, id);
  // Soft delete: products may be referenced by historical orders/invoices.
  return prisma.product.update({ where: { id }, data: { isActive: false } });
}

export async function listLowStockProducts(tenantId: string) {
  const products = await prisma.product.findMany({ where: { tenantId, isActive: true }, include: { category: true } });
  return products.filter((p) => p.stock <= p.minStock);
}

// ---------------------------------------------------------------------------
// STOCK MOVEMENTS
// ---------------------------------------------------------------------------

export async function registerStockMovement(
  tenantId: string,
  userId: string,
  productId: string,
  input: StockMovementInput,
) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({ where: { id: productId, tenantId } });
    if (!product) throw AppError.notFound("Producto no encontrado");

    const delta = input.type === "OUT" ? -input.quantity : input.quantity;
    const newStock = product.stock + delta;

    if (newStock < 0) {
      throw AppError.badRequest(`Stock insuficiente. Stock actual: ${product.stock}`);
    }

    const [, movement] = await Promise.all([
      tx.product.update({ where: { id: productId }, data: { stock: newStock } }),
      tx.stockMovement.create({
        data: {
          tenantId,
          productId,
          type: input.type,
          quantity: delta,
          reason: input.reason,
          referenceType: "MANUAL",
          userId,
        },
      }),
    ]);

    return { movement, stock: newStock };
  });
}

interface ListMovementsFilters extends Pagination {
  productId?: string;
}

export async function listStockMovements(tenantId: string, filters: ListMovementsFilters) {
  const where = { tenantId, ...(filters.productId ? { productId: filters.productId } : {}) };

  const [items, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      include: { product: { select: { id: true, name: true, sku: true } }, user: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.stockMovement.count({ where }),
  ]);

  return { items, total, page: filters.page, pageSize: filters.pageSize };
}

// ---------------------------------------------------------------------------
// CATEGORIES
// ---------------------------------------------------------------------------

export async function listCategories(tenantId: string) {
  return prisma.category.findMany({ where: { tenantId }, orderBy: { name: "asc" } });
}

export async function createCategory(tenantId: string, input: CategoryInput) {
  const duplicate = await prisma.category.findUnique({ where: { tenantId_name: { tenantId, name: input.name } } });
  if (duplicate) throw AppError.conflict("Ya existe una categoría con ese nombre");
  return prisma.category.create({ data: { ...input, tenantId } });
}

export async function updateCategory(tenantId: string, id: string, input: Partial<CategoryInput>) {
  const existing = await prisma.category.findFirst({ where: { id, tenantId } });
  if (!existing) throw AppError.notFound("Categoría no encontrada");
  return prisma.category.update({ where: { id }, data: input });
}

export async function deleteCategory(tenantId: string, id: string) {
  const existing = await prisma.category.findFirst({ where: { id, tenantId } });
  if (!existing) throw AppError.notFound("Categoría no encontrada");
  const productsUsingIt = await prisma.product.count({ where: { categoryId: id } });
  if (productsUsingIt > 0) {
    throw AppError.conflict("No se puede eliminar: hay productos asignados a esta categoría");
  }
  await prisma.category.delete({ where: { id } });
}

// ---------------------------------------------------------------------------
// SUPPLIERS
// ---------------------------------------------------------------------------

export async function listSuppliers(tenantId: string) {
  return prisma.supplier.findMany({ where: { tenantId }, orderBy: { name: "asc" } });
}

export async function createSupplier(tenantId: string, input: SupplierInput) {
  return prisma.supplier.create({ data: { ...input, tenantId } });
}

export async function updateSupplier(tenantId: string, id: string, input: Partial<SupplierInput> & { isActive?: boolean }) {
  const existing = await prisma.supplier.findFirst({ where: { id, tenantId } });
  if (!existing) throw AppError.notFound("Proveedor no encontrado");
  return prisma.supplier.update({ where: { id }, data: input });
}

export async function deleteSupplier(tenantId: string, id: string) {
  const existing = await prisma.supplier.findFirst({ where: { id, tenantId } });
  if (!existing) throw AppError.notFound("Proveedor no encontrado");
  return prisma.supplier.update({ where: { id }, data: { isActive: false } });
}
