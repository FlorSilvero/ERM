import { z } from "zod";

export const listOrdersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(["PENDING", "PAID", "SHIPPED", "CANCELLED"]).optional(),
    customerId: z.string().uuid().optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const createOrderSchema = z.object({
  body: z.object({
    customerId: z.string().uuid(),
    notes: z.string().max(1000).optional(),
    items: z
      .array(
        z.object({
          productId: z.string().uuid(),
          quantity: z.coerce.number().int().positive(),
          discount: z.coerce.number().nonnegative().default(0),
          taxRate: z.coerce.number().min(0).max(100).optional(),
        }),
      )
      .min(1, "El pedido debe tener al menos un producto"),
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(["PAID", "SHIPPED", "CANCELLED"]),
  }),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>["body"];
