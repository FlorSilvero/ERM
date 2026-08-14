/**
 * Pure order-total calculation, shared by the sales module (creating orders)
 * and invoicing (mirroring the order's totals onto the invoice). Uses
 * integer-cent arithmetic throughout to avoid floating point rounding drift
 * on money math.
 */

export interface OrderLineInput {
  quantity: number;
  unitPrice: number;
  /** Flat monetary discount applied to this line (not a percentage). */
  discount?: number;
  /** Percentage, e.g. 21 for 21%. */
  taxRate?: number;
}

export interface OrderLineTotals {
  subtotal: number;
  discount: number;
  taxAmount: number;
  total: number;
}

export interface OrderTotals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  lines: OrderLineTotals[];
}

const toCents = (value: number) => Math.round(value * 100);
const fromCents = (cents: number) => Math.round(cents) / 100;

export function calculateOrderTotals(items: OrderLineInput[]): OrderTotals {
  if (items.length === 0) {
    throw new Error("El pedido debe tener al menos un producto");
  }

  let subtotalCents = 0;
  let discountCents = 0;
  let taxCents = 0;

  const lines = items.map((item): OrderLineTotals => {
    if (item.quantity <= 0) throw new Error("La cantidad debe ser mayor a cero");
    if (item.unitPrice < 0) throw new Error("El precio no puede ser negativo");

    const lineSubtotalCents = toCents(item.unitPrice) * item.quantity;
    const lineDiscountCents = Math.min(toCents(item.discount ?? 0), lineSubtotalCents);
    const taxableCents = lineSubtotalCents - lineDiscountCents;
    const lineTaxCents = Math.round(taxableCents * ((item.taxRate ?? 0) / 100));
    const lineTotalCents = taxableCents + lineTaxCents;

    subtotalCents += lineSubtotalCents;
    discountCents += lineDiscountCents;
    taxCents += lineTaxCents;

    return {
      subtotal: fromCents(lineSubtotalCents),
      discount: fromCents(lineDiscountCents),
      taxAmount: fromCents(lineTaxCents),
      total: fromCents(lineTotalCents),
    };
  });

  return {
    subtotal: fromCents(subtotalCents),
    discountAmount: fromCents(discountCents),
    taxAmount: fromCents(taxCents),
    total: fromCents(subtotalCents - discountCents + taxCents),
    lines,
  };
}
