import { apiClient } from "@/lib/api-client";
import type { Order, OrderStatus, Paginated } from "@/lib/types";

export async function listOrders(filters: { page: number; pageSize: number; status?: OrderStatus; customerId?: string }) {
  const { data } = await apiClient.get<Paginated<Order>>("/sales/orders", { params: filters });
  return data;
}

export async function getOrder(id: string) {
  const { data } = await apiClient.get<Order>(`/sales/orders/${id}`);
  return data;
}

export interface CreateOrderInput {
  customerId: string;
  notes?: string;
  items: { productId: string; quantity: number; discount?: number }[];
}

export async function createOrder(input: CreateOrderInput) {
  const { data } = await apiClient.post<Order>("/sales/orders", input);
  return data;
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const { data } = await apiClient.patch<Order>(`/sales/orders/${id}/status`, { status });
  return data;
}
