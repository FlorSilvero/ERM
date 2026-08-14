import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .regex(/[A-Z]/, "La contraseña debe tener al menos una mayúscula")
  .regex(/[a-z]/, "La contraseña debe tener al menos una minúscula")
  .regex(/[0-9]/, "La contraseña debe tener al menos un número");

export const idParamSchema = z.object({ params: z.object({ id: z.string().uuid() }) });

export const listUsersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().optional(),
  }),
});

export const createUserSchema = z.object({
  body: z.object({
    firstName: z.string().min(1).max(80),
    lastName: z.string().min(1).max(80),
    email: z.string().email(),
    password: passwordSchema,
    roleId: z.string().uuid(),
    phone: z.string().max(40).optional(),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    firstName: z.string().min(1).max(80).optional(),
    lastName: z.string().min(1).max(80).optional(),
    phone: z.string().max(40).optional(),
    roleId: z.string().uuid().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const setUserPasswordSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ password: passwordSchema }),
});

export const createRoleSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(80),
    description: z.string().max(300).optional(),
    permissionCodes: z.array(z.string()).default([]),
  }),
});

export const updateRoleSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    name: z.string().min(1).max(80).optional(),
    description: z.string().max(300).optional(),
    permissionCodes: z.array(z.string()).optional(),
  }),
});

export type CreateUserInput = z.infer<typeof createUserSchema>["body"];
export type UpdateUserInput = z.infer<typeof updateUserSchema>["body"];
export type CreateRoleInput = z.infer<typeof createRoleSchema>["body"];
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>["body"];
