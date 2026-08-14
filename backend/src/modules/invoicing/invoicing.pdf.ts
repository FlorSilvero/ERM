import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import type { Customer, Invoice, Order, OrderItem, Product, Tenant } from "@prisma/client";

const STORAGE_DIR = path.resolve(process.cwd(), "storage", "invoices");

type InvoiceWithRelations = Invoice & {
  customer: Customer;
  order: Order & { items: (OrderItem & { product: Product })[] };
};

function money(value: unknown, currency: string) {
  return `${currency} ${Number(value).toFixed(2)}`;
}

export function invoicePdfPath(invoiceId: string) {
  return path.join(STORAGE_DIR, `${invoiceId}.pdf`);
}

export async function generateInvoicePdf(invoice: InvoiceWithRelations, tenant: Tenant): Promise<string> {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
  const filePath = invoicePdfPath(invoice.id);

  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);

  // Header
  doc.fontSize(20).text(tenant.name, { continued: false });
  doc.fontSize(9).fillColor("#555").text(tenant.address ?? "");
  if (tenant.taxId) doc.text(`CUIT/RUC/NIT: ${tenant.taxId}`);
  if (tenant.email) doc.text(tenant.email);
  doc.moveDown(1.5);

  doc.fillColor("#000").fontSize(16).text(`Factura ${invoice.invoiceNumber}`, { align: "right" });
  doc.fontSize(9).fillColor("#555").text(`Fecha de emisión: ${invoice.issueDate.toLocaleDateString()}`, { align: "right" });
  if (invoice.dueDate) {
    doc.text(`Vencimiento: ${invoice.dueDate.toLocaleDateString()}`, { align: "right" });
  }
  doc.text(`Pedido: ${invoice.order.orderNumber}`, { align: "right" });
  doc.moveDown(1.5);

  // Customer
  doc.fillColor("#000").fontSize(11).text("Cliente", { underline: true });
  doc.fontSize(10).text(`${invoice.customer.firstName} ${invoice.customer.lastName}`);
  if (invoice.customer.email) doc.text(invoice.customer.email);
  if (invoice.customer.phone) doc.text(invoice.customer.phone);
  if (invoice.customer.address) doc.text(invoice.customer.address);
  if (invoice.customer.taxId) doc.text(`Doc/CUIT: ${invoice.customer.taxId}`);
  doc.moveDown(1.5);

  // Items table
  const currency = tenant.currency;
  const tableTop = doc.y;
  const columns = { desc: 50, qty: 300, price: 360, tax: 430, total: 490 };

  doc.fontSize(9).fillColor("#555");
  doc.text("Producto", columns.desc, tableTop);
  doc.text("Cant.", columns.qty, tableTop);
  doc.text("Precio", columns.price, tableTop);
  doc.text("Imp.", columns.tax, tableTop);
  doc.text("Total", columns.total, tableTop);
  doc.moveTo(50, tableTop + 14).lineTo(545, tableTop + 14).strokeColor("#ccc").stroke();

  let y = tableTop + 22;
  doc.fillColor("#000").fontSize(9);
  for (const item of invoice.order.items) {
    doc.text(item.product.name, columns.desc, y, { width: 240 });
    doc.text(String(item.quantity), columns.qty, y);
    doc.text(money(item.unitPrice, currency), columns.price, y);
    doc.text(`${Number(item.taxRate).toFixed(0)}%`, columns.tax, y);
    doc.text(money(item.total, currency), columns.total, y);
    y += 20;
  }

  doc.moveTo(50, y + 4).lineTo(545, y + 4).strokeColor("#ccc").stroke();
  y += 16;

  doc.fontSize(10);
  doc.text(`Subtotal: ${money(invoice.subtotal, currency)}`, 380, y, { align: "right", width: 165 });
  y += 16;
  if (Number(invoice.discountAmount) > 0) {
    doc.text(`Descuento: -${money(invoice.discountAmount, currency)}`, 380, y, { align: "right", width: 165 });
    y += 16;
  }
  doc.text(`Impuestos: ${money(invoice.taxAmount, currency)}`, 380, y, { align: "right", width: 165 });
  y += 16;
  doc.fontSize(12).text(`Total: ${money(invoice.total, currency)}`, 380, y, { align: "right", width: 165 });

  doc.fontSize(8).fillColor("#999").text(
    "Documento generado electrónicamente.",
    50,
    780,
    { align: "center", width: 495 },
  );

  doc.end();

  await new Promise<void>((resolve, reject) => {
    stream.on("finish", () => resolve());
    stream.on("error", reject);
  });

  return filePath;
}
