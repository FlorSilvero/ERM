import { z } from "zod";

export const updateTenantSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(120).optional(),
    currency: z.string().min(3).max(3).optional(),
    taxRate: z.coerce.number().min(0).max(100).optional(),
    invoicePrefix: z.string().min(1).max(10).optional(),
    orderPrefix: z.string().min(1).max(10).optional(),
    logoUrl: z.string().url().optional().nullable(),
    address: z.string().max(300).optional().nullable(),
    phone: z.string().max(40).optional().nullable(),
    email: z.string().email().optional().nullable(),
    taxId: z.string().max(60).optional().nullable(),
  }),
});

export type UpdateTenantInput = z.infer<typeof updateTenantSchema>["body"];
