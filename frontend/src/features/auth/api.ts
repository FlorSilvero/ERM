import { apiClient } from "@/lib/api-client";
import type { AuthTenant, AuthUser } from "@/store/auth.store";

interface AuthResponse {
  accessToken: string;
  user: AuthUser;
  tenant: AuthTenant;
}

export async function login(input: { tenantSlug: string; email: string; password: string }) {
  const { data } = await apiClient.post<AuthResponse>("/auth/login", input);
  return data;
}

export async function registerTenant(input: {
  tenantName: string;
  tenantSlug: string;
  currency: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}) {
  const { data } = await apiClient.post<AuthResponse>("/auth/register", input);
  return data;
}

export async function logout() {
  await apiClient.post("/auth/logout");
}

export async function forgotPassword(input: { tenantSlug: string; email: string }) {
  const { data } = await apiClient.post<{ message: string }>("/auth/forgot-password", input);
  return data;
}
