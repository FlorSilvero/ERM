import { apiClient } from "@/lib/api-client";
import type { Paginated, Permission, Role, TeamUser } from "@/lib/types";

export async function listUsers(filters: { page: number; pageSize: number; search?: string }) {
  const { data } = await apiClient.get<Paginated<TeamUser>>("/users", { params: filters });
  return data;
}

export interface CreateUserInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  roleId: string;
  phone?: string;
}

export async function createUser(input: CreateUserInput) {
  const { data } = await apiClient.post<TeamUser>("/users", input);
  return data;
}

export async function updateUser(id: string, input: { firstName?: string; lastName?: string; roleId?: string; isActive?: boolean }) {
  const { data } = await apiClient.patch<TeamUser>(`/users/${id}`, input);
  return data;
}

export async function listRoles() {
  const { data } = await apiClient.get<{ items: Role[] }>("/users/roles");
  return data.items;
}

export async function listPermissionsCatalog() {
  const { data } = await apiClient.get<{ items: Permission[] }>("/users/roles/permissions-catalog");
  return data.items;
}

export async function createRole(input: { name: string; description?: string; permissionCodes: string[] }) {
  const { data } = await apiClient.post<Role>("/users/roles", input);
  return data;
}

export async function deleteRole(id: string) {
  await apiClient.delete(`/users/roles/${id}`);
}
