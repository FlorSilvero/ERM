import { describe, expect, it } from "vitest";
import { calculateOrderTotals } from "../../src/modules/sales/pricing";

describe("calculateOrderTotals", () => {
  it("calcula subtotal, impuestos y total de una línea simple", () => {
    const result = calculateOrderTotals([{ quantity: 2, unitPrice: 10, taxRate: 21 }]);

    expect(result.subtotal).toBe(20);
    expect(result.discountAmount).toBe(0);
    expect(result.taxAmount).toBe(4.2);
    expect(result.total).toBe(24.2);
  });

  it("aplica descuentos por línea antes de calcular el impuesto", () => {
    const result = calculateOrderTotals([{ quantity: 1, unitPrice: 100, discount: 10, taxRate: 21 }]);

    // (100 - 10) * 1.21 = 108.9
    expect(result.subtotal).toBe(100);
    expect(result.discountAmount).toBe(10);
    expect(result.taxAmount).toBe(18.9);
    expect(result.total).toBe(108.9);
  });

  it("suma correctamente varias líneas con tasas de impuesto distintas", () => {
    const result = calculateOrderTotals([
      { quantity: 3, unitPrice: 5.5, taxRate: 10 },
      { quantity: 1, unitPrice: 20, discount: 5, taxRate: 21 },
    ]);

    // línea 1: 16.5 subtotal, 1.65 tax, 18.15 total
    // línea 2: 20 subtotal, 5 discount, 15 taxable, 3.15 tax, 18.15 total
    expect(result.subtotal).toBe(36.5);
    expect(result.discountAmount).toBe(5);
    expect(result.taxAmount).toBe(4.8);
    expect(result.total).toBe(36.3);
    expect(result.lines).toHaveLength(2);
  });

  it("no permite que el descuento supere el subtotal de la línea", () => {
    const result = calculateOrderTotals([{ quantity: 1, unitPrice: 10, discount: 999, taxRate: 0 }]);

    expect(result.discountAmount).toBe(10);
    expect(result.total).toBe(0);
  });

  it("evita errores de redondeo de coma flotante típicos de JS", () => {
    const result = calculateOrderTotals([{ quantity: 3, unitPrice: 0.1, taxRate: 0 }]);
    expect(result.subtotal).toBe(0.3); // 0.1 * 3 en float puro da 0.30000000000000004
  });

  it("rechaza pedidos sin productos", () => {
    expect(() => calculateOrderTotals([])).toThrow("al menos un producto");
  });

  it("rechaza cantidades menores o iguales a cero", () => {
    expect(() => calculateOrderTotals([{ quantity: 0, unitPrice: 10 }])).toThrow("mayor a cero");
  });

  it("rechaza precios negativos", () => {
    expect(() => calculateOrderTotals([{ quantity: 1, unitPrice: -5 }])).toThrow("no puede ser negativo");
  });
});
