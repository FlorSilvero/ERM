import { apiClient } from "@/lib/api-client";
import type { Customer, Order, Paginated } from "@/lib/types";

export async function listCustomers(filters: { page: number; pageSize: number; search?: string }) {
  const { data } = await apiClient.get<Paginated<Customer>>("/customers", { params: filters });
  return data;
}

export interface CustomerInput {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  notes?: string;
}

export async function createCustomer(input: CustomerInput) {
  const { data } = await apiClient.post<Customer>("/customers", input);
  return data;
}

export async function updateCustomer(id: string, input: Partial<CustomerInput> & { isActive?: boolean }) {
  const { data } = await apiClient.patch<Customer>(`/customers/${id}`, input);
  return data;
}

export async function deleteCustomer(id: string) {
  await apiClient.delete(`/customers/${id}`);
}

export interface PurchaseHistory {
  orders: Order[];
  totalOrders: number;
  totalSpent: number;
}

export async function getPurchaseHistory(id: string) {
  const { data } = await apiClient.get<PurchaseHistory>(`/customers/${id}/orders`);
  return data;
}
