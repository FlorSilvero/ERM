import { z } from "zod";

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
});

export const listProductsSchema = z.object({
  query: paginationSchema.extend({
    categoryId: z.string().uuid().optional(),
    supplierId: z.string().uuid().optional(),
    lowStock: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => v === "true"),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const createProductSchema = z.object({
  body: z.object({
    sku: z.string().min(1).max(60),
    name: z.string().min(1).max(160),
    description: z.string().max(2000).optional(),
    categoryId: z.string().uuid().optional().nullable(),
    supplierId: z.string().uuid().optional().nullable(),
    price: z.coerce.number().nonnegative(),
    cost: z.coerce.number().nonnegative().default(0),
    stock: z.coerce.number().int().nonnegative().default(0),
    minStock: z.coerce.number().int().nonnegative().default(0),
    unit: z.string().min(1).max(20).default("unit"),
    imageUrl: z.string().url().optional().nullable(),
  }),
});

export const updateProductSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: createProductSchema.shape.body.partial().extend({
    isActive: z.boolean().optional(),
  }),
});

export const stockMovementSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.discriminatedUnion("type", [
    z.object({
      type: z.literal("IN"),
      quantity: z.coerce.number().int().positive(),
      reason: z.string().max(300).optional(),
    }),
    z.object({
      type: z.literal("OUT"),
      quantity: z.coerce.number().int().positive(),
      reason: z.string().max(300).optional(),
    }),
    z.object({
      type: z.literal("ADJUSTMENT"),
      quantity: z.coerce.number().int().refine((v) => v !== 0, "La cantidad no puede ser 0"),
      reason: z.string().max(300).optional(),
    }),
  ]),
});

export const listStockMovementsSchema = z.object({
  query: paginationSchema.omit({ search: true }).extend({
    productId: z.string().uuid().optional(),
  }),
});

export const categorySchema = z.object({
  body: z.object({
    name: z.string().min(1).max(120),
    description: z.string().max(500).optional(),
    parentId: z.string().uuid().optional().nullable(),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: categorySchema.shape.body.partial(),
});

export const supplierSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(160),
    contactName: z.string().max(160).optional(),
    email: z.string().email().optional(),
    phone: z.string().max(40).optional(),
    address: z.string().max(300).optional(),
    taxId: z.string().max(60).optional(),
  }),
});

export const updateSupplierSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: supplierSchema.shape.body.partial().extend({ isActive: z.boolean().optional() }),
});

export type CreateProductInput = z.infer<typeof createProductSchema>["body"];
export type UpdateProductInput = z.infer<typeof updateProductSchema>["body"];
export type StockMovementInput = z.infer<typeof stockMovementSchema>["body"];
export type CategoryInput = z.infer<typeof categorySchema>["body"];
export type SupplierInput = z.infer<typeof supplierSchema>["body"];
