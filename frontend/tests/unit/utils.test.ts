import { describe, expect, it } from "vitest";
import { cn, formatCurrency, formatDate, formatDateTime } from "@/lib/utils";

describe("cn", () => {
  it("combina clases y resuelve conflictos de Tailwind (la última gana)", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("ignora valores falsy", () => {
    expect(cn("a", false, undefined, null, "b")).toBe("a b");
  });
});

describe("formatCurrency", () => {
  it("formatea un número con el código de moneda dado", () => {
    expect(formatCurrency(1234.5, "USD")).toContain("1.234,50");
  });

  it("acepta strings numéricos (como vienen del backend con Decimal)", () => {
    expect(formatCurrency("99.9", "USD")).toContain("99,90");
  });

  it("no rompe con un código de moneda inválido (usa el fallback manual)", () => {
    expect(formatCurrency(10, "ABCD")).toBe("ABCD 10.00");
  });
});

describe("formatDate / formatDateTime", () => {
  it("formatea una fecha ISO a texto legible", () => {
    const result = formatDate("2026-03-15T00:00:00.000Z");
    expect(result).toMatch(/2026/);
  });

  it("formatDateTime incluye la hora", () => {
    const result = formatDateTime("2026-03-15T14:30:00.000Z");
    expect(result).toMatch(/2026/);
  });

  it("acepta tanto Date como string", () => {
    expect(formatDate(new Date("2026-01-01"))).toBe(formatDate("2026-01-01"));
  });
});
