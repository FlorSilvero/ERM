import { apiClient } from "@/lib/api-client";
import type { DashboardData } from "@/lib/types";

export async function fetchDashboard() {
  const { data } = await apiClient.get<DashboardData>("/reports/dashboard");
  return data;
}

export async function exportSales(params: { format: "csv" | "xlsx"; from?: string; to?: string; status?: string }) {
  const { data } = await apiClient.get("/reports/export/sales", {
    params,
    responseType: "blob",
  });
  return data as Blob;
}
