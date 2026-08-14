import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "../../src/modules/auth/auth.schema";

describe("auth.schema", () => {
  it("acepta un registro válido", () => {
    const result = registerSchema.safeParse({
      body: {
        tenantName: "Mi Tienda",
        tenantSlug: "mi-tienda",
        firstName: "Ana",
        lastName: "Pérez",
        email: "ana@mitienda.com",
        password: "Password123",
      },
    });
    expect(result.success).toBe(true);
  });

  it("rechaza contraseñas débiles", () => {
    const result = registerSchema.safeParse({
      body: {
        tenantName: "Mi Tienda",
        tenantSlug: "mi-tienda",
        firstName: "Ana",
        lastName: "Pérez",
        email: "ana@mitienda.com",
        password: "abc",
      },
    });
    expect(result.success).toBe(false);
  });

  it("rechaza slugs con mayúsculas o caracteres inválidos", () => {
    const result = registerSchema.safeParse({
      body: {
        tenantName: "Mi Tienda",
        tenantSlug: "Mi Tienda!",
        firstName: "Ana",
        lastName: "Pérez",
        email: "ana@mitienda.com",
        password: "Password123",
      },
    });
    expect(result.success).toBe(false);
  });

  it("rechaza emails con formato inválido en login", () => {
    const result = loginSchema.safeParse({ body: { email: "no-es-un-email", password: "x" } });
    expect(result.success).toBe(false);
  });
});
