import { apiClient } from "@/lib/api-client";
import type { Invoice, InvoiceStatus, Paginated } from "@/lib/types";

export async function listInvoices(filters: { page: number; pageSize: number; status?: InvoiceStatus; customerId?: string }) {
  const { data } = await apiClient.get<Paginated<Invoice>>("/invoicing/invoices", { params: filters });
  return data;
}

export async function createInvoice(orderId: string) {
  const { data } = await apiClient.post<Invoice>("/invoicing/invoices", { orderId });
  return data;
}

export async function cancelInvoice(id: string) {
  const { data } = await apiClient.patch<Invoice>(`/invoicing/invoices/${id}/cancel`);
  return data;
}

export async function downloadInvoicePdf(id: string, invoiceNumber: string) {
  const { data } = await apiClient.get(`/invoicing/invoices/${id}/pdf`, { responseType: "blob" });
  const url = URL.createObjectURL(data as Blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${invoiceNumber}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
}
