import bcrypt from "bcrypt";
import { prisma } from "../../config/prisma";
import { AppError } from "../../common/errors/AppError";
import type { CreateRoleInput, CreateUserInput, UpdateRoleInput, UpdateUserInput } from "./users.schema";

const BCRYPT_ROUNDS = 12;

const userSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  role: { select: { id: true, name: true } },
} as const;

// ---------------------------------------------------------------------------
// USERS
// ---------------------------------------------------------------------------

interface ListFilters {
  page: number;
  pageSize: number;
  search?: string;
}

export async function listUsers(tenantId: string, filters: ListFilters) {
  const where = {
    tenantId,
    ...(filters.search
      ? {
          OR: [
            { firstName: { contains: filters.search, mode: "insensitive" as const } },
            { lastName: { contains: filters.search, mode: "insensitive" as const } },
            { email: { contains: filters.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  return { items, total, page: filters.page, pageSize: filters.pageSize };
}

export async function getUser(tenantId: string, id: string) {
  const user = await prisma.user.findFirst({ where: { id, tenantId }, select: userSelect });
  if (!user) throw AppError.notFound("Usuario no encontrado");
  return user;
}

export async function createUser(tenantId: string, input: CreateUserInput) {
  const role = await prisma.role.findFirst({ where: { id: input.roleId, tenantId } });
  if (!role) throw AppError.badRequest("El rol seleccionado no existe en esta tienda");

  const existing = await prisma.user.findUnique({
    where: { tenantId_email: { tenantId, email: input.email.toLowerCase() } },
  });
  if (existing) throw AppError.conflict("Ya existe un usuario con ese email en esta tienda");

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  return prisma.user.create({
    data: {
      tenantId,
      email: input.email.toLowerCase(),
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      phone: input.phone,
      roleId: input.roleId,
    },
    select: userSelect,
  });
}

export async function updateUser(tenantId: string, id: string, actingUserId: string, input: UpdateUserInput) {
  const existing = await prisma.user.findFirst({ where: { id, tenantId } });
  if (!existing) throw AppError.notFound("Usuario no encontrado");

  if (input.roleId) {
    const role = await prisma.role.findFirst({ where: { id: input.roleId, tenantId } });
    if (!role) throw AppError.badRequest("El rol seleccionado no existe en esta tienda");
  }

  if (id === actingUserId && input.isActive === false) {
    throw AppError.badRequest("No podés desactivar tu propio usuario");
  }

  return prisma.user.update({ where: { id }, data: input, select: userSelect });
}

export async function setUserPassword(tenantId: string, id: string, password: string) {
  const existing = await prisma.user.findFirst({ where: { id, tenantId } });
  if (!existing) throw AppError.notFound("Usuario no encontrado");

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null } }),
    prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);

  return { message: "Contraseña actualizada" };
}

// ---------------------------------------------------------------------------
// ROLES & PERMISSIONS
// ---------------------------------------------------------------------------

export async function listPermissionsCatalog() {
  return prisma.permission.findMany({ orderBy: [{ module: "asc" }, { code: "asc" }] });
}

export async function listRoles(tenantId: string) {
  const roles = await prisma.role.findMany({
    where: { tenantId },
    include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
    orderBy: { name: "asc" },
  });

  return roles.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isSystem: r.isSystem,
    userCount: r._count.users,
    permissions: r.permissions.map((rp) => rp.permission.code),
  }));
}

export async function createRole(tenantId: string, input: CreateRoleInput) {
  const duplicate = await prisma.role.findUnique({ where: { tenantId_name: { tenantId, name: input.name } } });
  if (duplicate) throw AppError.conflict("Ya existe un rol con ese nombre");

  const permissions = await prisma.permission.findMany({ where: { code: { in: input.permissionCodes } } });

  return prisma.role.create({
    data: {
      tenantId,
      name: input.name,
      description: input.description,
      isSystem: false,
      permissions: { create: permissions.map((p) => ({ permissionId: p.id })) },
    },
    include: { permissions: { include: { permission: true } } },
  });
}

export async function updateRole(tenantId: string, id: string, input: UpdateRoleInput) {
  const role = await prisma.role.findFirst({ where: { id, tenantId } });
  if (!role) throw AppError.notFound("Rol no encontrado");

  if (input.name && input.name !== role.name) {
    const duplicate = await prisma.role.findUnique({ where: { tenantId_name: { tenantId, name: input.name } } });
    if (duplicate) throw AppError.conflict("Ya existe un rol con ese nombre");
  }

  return prisma.$transaction(async (tx) => {
    if (input.permissionCodes) {
      const permissions = await tx.permission.findMany({ where: { code: { in: input.permissionCodes } } });
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      await tx.rolePermission.createMany({
        data: permissions.map((p) => ({ roleId: id, permissionId: p.id })),
        skipDuplicates: true,
      });
    }

    return tx.role.update({
      where: { id },
      data: { name: input.name, description: input.description },
      include: { permissions: { include: { permission: true } } },
    });
  });
}

export async function deleteRole(tenantId: string, id: string) {
  const role = await prisma.role.findFirst({ where: { id, tenantId }, include: { _count: { select: { users: true } } } });
  if (!role) throw AppError.notFound("Rol no encontrado");
  if (role.isSystem) throw AppError.badRequest("No se pueden eliminar los roles predeterminados del sistema");
  if (role._count.users > 0) throw AppError.conflict("No se puede eliminar: hay usuarios con este rol asignado");

  await prisma.role.delete({ where: { id } });
}
