import { z } from "zod";

export const listInvoicesSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(["DRAFT", "ISSUED", "FISCAL_PENDING", "FISCAL_ISSUED", "CANCELLED", "VOID"]).optional(),
    customerId: z.string().uuid().optional(),
  }),
});

export const idParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const createInvoiceSchema = z.object({
  body: z.object({
    orderId: z.string().uuid(),
    dueDate: z.coerce.date().optional(),
  }),
});

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>["body"];
