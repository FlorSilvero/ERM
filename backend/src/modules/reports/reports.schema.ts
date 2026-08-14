import { z } from "zod";

export const exportSalesSchema = z.object({
  query: z.object({
    format: z.enum(["csv", "xlsx"]).default("xlsx"),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    status: z.enum(["PENDING", "PAID", "SHIPPED", "CANCELLED"]).optional(),
  }),
});

export const createExpenseSchema = z.object({
  body: z.object({
    category: z.string().min(1).max(80),
    description: z.string().max(500).optional(),
    amount: z.coerce.number().positive(),
    date: z.coerce.date().optional(),
  }),
});

export const listExpensesSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>["body"];
