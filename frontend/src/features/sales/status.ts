import type { OrderStatus, InvoiceStatus } from "@/lib/types";

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; variant: "secondary" | "success" | "warning" | "destructive" }> = {
  PENDING: { label: "Pendiente", variant: "warning" },
  PAID: { label: "Pagado", variant: "success" },
  SHIPPED: { label: "Enviado", variant: "secondary" },
  CANCELLED: { label: "Cancelado", variant: "destructive" },
};

export const INVOICE_STATUS_META: Record<InvoiceStatus, { label: string; variant: "secondary" | "success" | "warning" | "destructive" }> = {
  DRAFT: { label: "Borrador", variant: "secondary" },
  ISSUED: { label: "Emitida", variant: "success" },
  FISCAL_PENDING: { label: "Pend. fiscal", variant: "warning" },
  FISCAL_ISSUED: { label: "Emitida (fiscal)", variant: "success" },
  CANCELLED: { label: "Cancelada", variant: "destructive" },
  VOID: { label: "Anulada", variant: "destructive" },
};
