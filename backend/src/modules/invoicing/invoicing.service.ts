import type { InvoiceStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../common/errors/AppError";
import { nextSequenceNumber } from "../../common/utils/sequence";
import { generateInvoicePdf, invoicePdfPath } from "./invoicing.pdf";
import type { CreateInvoiceInput } from "./invoicing.schema";

const invoiceInclude = {
  customer: true,
  order: { include: { items: { include: { product: true } } } },
} as const;

interface ListFilters {
  page: number;
  pageSize: number;
  status?: InvoiceStatus;
  customerId?: string;
}

export async function listInvoices(tenantId: string, filters: ListFilters) {
  const where = {
    tenantId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.customerId ? { customerId: filters.customerId } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: { customer: true, order: { select: { orderNumber: true } } },
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.invoice.count({ where }),
  ]);

  return { items, total, page: filters.page, pageSize: filters.pageSize };
}

export async function getInvoice(tenantId: string, id: string) {
  const invoice = await prisma.invoice.findFirst({ where: { id, tenantId }, include: invoiceInclude });
  if (!invoice) throw AppError.notFound("Factura no encontrada");
  return invoice;
}

export async function createInvoice(tenantId: string, input: CreateInvoiceInput) {
  const order = await prisma.order.findFirst({
    where: { id: input.orderId, tenantId },
    include: { items: { include: { product: true } }, customer: true, invoice: true },
  });

  if (!order) throw AppError.notFound("Pedido no encontrado");
  if (order.invoice) throw AppError.conflict("Este pedido ya tiene una factura asociada");
  if (order.status !== "PAID" && order.status !== "SHIPPED") {
    throw AppError.badRequest("Solo se pueden facturar pedidos pagados o enviados");
  }

  const tenant = await prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } });

  const invoice = await prisma.$transaction(async (tx) => {
    const invoiceNumber = await nextSequenceNumber(tx, tenantId, "INVOICE", tenant.invoicePrefix);
    return tx.invoice.create({
      data: {
        tenantId,
        invoiceNumber,
        orderId: order.id,
        customerId: order.customerId,
        dueDate: input.dueDate,
        subtotal: order.subtotal,
        taxAmount: order.taxAmount,
        discountAmount: order.discountAmount,
        total: order.total,
        status: "ISSUED",
      },
      include: invoiceInclude,
    });
  });

  const pdfPath = await generateInvoicePdf(invoice, tenant);
  const updated = await prisma.invoice.update({
    where: { id: invoice.id },
    data: { pdfUrl: pdfPath },
    include: invoiceInclude,
  });

  return updated;
}

export async function cancelInvoice(tenantId: string, id: string) {
  const invoice = await getInvoice(tenantId, id);
  if (invoice.status === "CANCELLED" || invoice.status === "VOID") {
    throw AppError.badRequest("La factura ya está anulada");
  }

  // Once a fiscal authority has accepted the document, it must be formally VOIDed
  // instead of just cancelled internally (matches most e-invoicing regulations).
  const nextStatus: InvoiceStatus = invoice.status === "FISCAL_ISSUED" ? "VOID" : "CANCELLED";

  return prisma.invoice.update({ where: { id }, data: { status: nextStatus }, include: invoiceInclude });
}

export async function getInvoicePdfPath(tenantId: string, id: string) {
  const invoice = await getInvoice(tenantId, id);
  if (!invoice.pdfUrl) throw AppError.notFound("El PDF de esta factura todavía no fue generado");
  return { path: invoicePdfPath(invoice.id), invoiceNumber: invoice.invoiceNumber };
}
