import { prisma } from "../../config/prisma";
import type { UpdateTenantInput } from "./tenants.schema";

export async function getTenantSettings(tenantId: string) {
  return prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } });
}

export async function updateTenantSettings(tenantId: string, input: UpdateTenantInput) {
  return prisma.tenant.update({ where: { id: tenantId }, data: input });
}
