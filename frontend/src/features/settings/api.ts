import { apiClient } from "@/lib/api-client";
import type { TenantSettings } from "@/lib/types";

export async function getSettings() {
  const { data } = await apiClient.get<TenantSettings>("/settings");
  return data;
}

export interface UpdateSettingsInput {
  name?: string;
  currency?: string;
  taxRate?: number;
  invoicePrefix?: string;
  orderPrefix?: string;
  address?: string;
  phone?: string;
  email?: string;
  taxId?: string;
}

export async function updateSettings(input: UpdateSettingsInput) {
  const { data } = await apiClient.patch<TenantSettings>("/settings", input);
  return data;
}
