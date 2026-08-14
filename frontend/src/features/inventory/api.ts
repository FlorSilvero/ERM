import { apiClient } from "@/lib/api-client";
import type { Category, Paginated, Product, StockMovement, StockMovementType, Supplier } from "@/lib/types";

export interface ProductFilters {
  page: number;
  pageSize: number;
  search?: string;
  categoryId?: string;
  supplierId?: string;
  lowStock?: boolean;
}

export async function listProducts(filters: ProductFilters) {
  const { data } = await apiClient.get<Paginated<Product>>("/inventory/products", { params: filters });
  return data;
}

export interface ProductInput {
  sku: string;
  name: string;
  description?: string;
  categoryId?: string | null;
  supplierId?: string | null;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  unit: string;
}

export async function createProduct(input: ProductInput) {
  const { data } = await apiClient.post<Product>("/inventory/products", input);
  return data;
}

export async function updateProduct(id: string, input: Partial<ProductInput> & { isActive?: boolean }) {
  const { data } = await apiClient.patch<Product>(`/inventory/products/${id}`, input);
  return data;
}

export async function deleteProduct(id: string) {
  await apiClient.delete(`/inventory/products/${id}`);
}

export async function registerStockMovement(
  productId: string,
  input: { type: StockMovementType; quantity: number; reason?: string },
) {
  const { data } = await apiClient.post(`/inventory/products/${productId}/stock-movements`, input);
  return data;
}

export async function listStockMovements(filters: { page: number; pageSize: number; productId?: string }) {
  const { data } = await apiClient.get<Paginated<StockMovement>>("/inventory/stock-movements", { params: filters });
  return data;
}

export async function listCategories() {
  const { data } = await apiClient.get<{ items: Category[] }>("/inventory/categories");
  return data.items;
}

export async function createCategory(input: { name: string; description?: string }) {
  const { data } = await apiClient.post<Category>("/inventory/categories", input);
  return data;
}

export async function deleteCategory(id: string) {
  await apiClient.delete(`/inventory/categories/${id}`);
}

export async function listSuppliers() {
  const { data } = await apiClient.get<{ items: Supplier[] }>("/inventory/suppliers");
  return data.items;
}

export async function createSupplier(input: { name: string; contactName?: string; email?: string; phone?: string }) {
  const { data } = await apiClient.post<Supplier>("/inventory/suppliers", input);
  return data;
}

export async function deleteSupplier(id: string) {
  await apiClient.delete(`/inventory/suppliers/${id}`);
}
