import bcrypt from "bcrypt";
import type { Prisma } from "@prisma/client";
import type { Request } from "express";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { AppError } from "../../common/errors/AppError";
import { ALL_PERMISSIONS, DEFAULT_ROLES } from "../../common/permissions";
import { addDuration, generateSecureToken, hashToken, signAccessToken } from "../../common/utils/tokens";
import type { ForgotPasswordInput, LoginInput, RegisterInput, ResetPasswordInput } from "./auth.schema";

const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION = "15m";
const PASSWORD_RESET_DURATION = "1h";

export const REFRESH_COOKIE_NAME = "refresh_token";
export const REFRESH_COOKIE_PATH = "/api/auth";

const roleWithPermissionsInclude = {
  role: { include: { permissions: { include: { permission: true } } } },
} as const;

function permissionCodesOf(user: { role: { permissions: { permission: { code: string } }[] } }): string[] {
  return user.role.permissions.map((rp) => rp.permission.code);
}

function toPublicUser(
  user: {
    id: string;
    tenantId: string;
    email: string;
    firstName: string;
    lastName: string;
    role: { id: string; name: string };
  },
  permissions: string[],
) {
  return {
    id: user.id,
    tenantId: user.tenantId,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: { id: user.role.id, name: user.role.name },
    permissions,
  };
}

/** Ensures the global permission catalog exists (idempotent). Call once on server boot. */
export async function ensurePermissionsSeeded() {
  for (const p of ALL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: p.code },
      create: p,
      update: { module: p.module, description: p.description },
    });
  }

  // The "Administrador" system role always means "every permission that exists".
  // When new permissions are added in a later release, backfill them onto every
  // tenant's Administrador role so existing stores don't lose access silently.
  const [permissions, adminRoles] = await Promise.all([
    prisma.permission.findMany({ select: { id: true } }),
    prisma.role.findMany({ where: { name: "Administrador", isSystem: true }, select: { id: true } }),
  ]);

  if (adminRoles.length === 0) return;

  await prisma.rolePermission.createMany({
    data: adminRoles.flatMap((role) => permissions.map((p) => ({ roleId: role.id, permissionId: p.id }))),
    skipDuplicates: true,
  });
}

type PrismaOrTx = typeof prisma | Prisma.TransactionClient;

/** Creates the 4 default roles (with their permission sets) for a brand-new tenant. */
export async function createDefaultRolesForTenant(
  client: PrismaOrTx,
  tenantId: string,
): Promise<Record<string, string>> {
  const permissions = await client.permission.findMany();
  const idByCode = new Map(permissions.map((p) => [p.code, p.id]));

  const roleIdByName: Record<string, string> = {};
  for (const def of DEFAULT_ROLES) {
    const role = await client.role.create({
      data: {
        tenantId,
        name: def.name,
        description: def.description,
        isSystem: true,
        permissions: {
          create: def.permissions
            .map((code) => idByCode.get(code))
            .filter((id): id is string => Boolean(id))
            .map((permissionId) => ({ permissionId })),
        },
      },
    });
    roleIdByName[def.name] = role.id;
  }
  return roleIdByName;
}

async function issueSession(
  user: { id: string; tenantId: string; roleId: string },
  permissions: string[],
  req: Request,
) {
  const accessToken = signAccessToken({
    sub: user.id,
    tenantId: user.tenantId,
    roleId: user.roleId,
    permissions,
  });

  const rawRefreshToken = generateSecureToken();
  const refreshToken = await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawRefreshToken),
      expiresAt: addDuration(new Date(), env.REFRESH_TOKEN_EXPIRES_IN),
      userAgent: req.headers["user-agent"],
      ip: req.ip,
    },
  });

  return {
    accessToken,
    rawRefreshToken,
    refreshTokenId: refreshToken.id,
    refreshTokenExpiresAt: refreshToken.expiresAt,
  };
}

export async function registerTenant(input: RegisterInput, req: Request) {
  const existingSlug = await prisma.tenant.findUnique({ where: { slug: input.tenantSlug } });
  if (existingSlug) {
    throw AppError.conflict("Ese identificador de tienda ya está en uso");
  }

  await ensurePermissionsSeeded();

  const result = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: { name: input.tenantName, slug: input.tenantSlug, currency: input.currency },
    });

    const roleIdByName = await createDefaultRolesForTenant(tx, tenant.id);

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await tx.user.create({
      data: {
        tenantId: tenant.id,
        email: input.email.toLowerCase(),
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        roleId: roleIdByName["Administrador"],
      },
      include: roleWithPermissionsInclude,
    });

    return { tenant, user };
  });

  const permissions = permissionCodesOf(result.user);
  const session = await issueSession(result.user, permissions, req);

  return {
    tenant: result.tenant,
    user: toPublicUser(result.user, permissions),
    ...session,
  };
}

export async function login(tenantId: string, input: LoginInput, req: Request) {
  const user = await prisma.user.findUnique({
    where: { tenantId_email: { tenantId, email: input.email.toLowerCase() } },
    include: roleWithPermissionsInclude,
  });

  if (!user || !user.isActive) {
    throw AppError.unauthorized("Credenciales inválidas");
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw AppError.tooManyRequests("Cuenta bloqueada temporalmente por intentos fallidos. Probá de nuevo más tarde.");
  }

  const passwordOk = await bcrypt.compare(input.password, user.passwordHash);

  if (!passwordOk) {
    const attempts = user.failedLoginAttempts + 1;
    const lockedUntil = attempts >= MAX_FAILED_ATTEMPTS ? addDuration(new Date(), LOCKOUT_DURATION) : null;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: lockedUntil ? 0 : attempts,
        lockedUntil,
      },
    });
    throw AppError.unauthorized("Credenciales inválidas");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  });

  const permissions = permissionCodesOf(user);
  const session = await issueSession(user, permissions, req);

  return { user: toPublicUser(user, permissions), ...session };
}

export async function refreshSession(rawRefreshToken: string | undefined, req: Request) {
  if (!rawRefreshToken) {
    throw AppError.unauthorized("Sesión expirada, iniciá sesión de nuevo");
  }

  const tokenHash = hashToken(rawRefreshToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: { include: roleWithPermissionsInclude } },
  });

  if (!existing || existing.revokedAt || existing.expiresAt < new Date() || !existing.user.isActive) {
    throw AppError.unauthorized("Sesión expirada, iniciá sesión de nuevo");
  }

  const session = await issueSession(existing.user, permissionCodesOf(existing.user), req);

  await prisma.refreshToken.update({
    where: { id: existing.id },
    data: { revokedAt: new Date(), replacedBy: session.refreshTokenId },
  });

  const permissions = permissionCodesOf(existing.user);
  return { user: toPublicUser(existing.user, permissions), ...session };
}

export async function logout(rawRefreshToken: string | undefined) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function forgotPassword(tenantId: string, input: ForgotPasswordInput) {
  const user = await prisma.user.findUnique({
    where: { tenantId_email: { tenantId, email: input.email.toLowerCase() } },
  });

  // Always respond the same way whether or not the user exists, to avoid account enumeration.
  if (!user || !user.isActive) {
    return { message: "Si el email existe, vas a recibir instrucciones para restablecer tu contraseña." };
  }

  const rawToken = generateSecureToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt: addDuration(new Date(), PASSWORD_RESET_DURATION),
    },
  });

  // TODO: wire up an email provider. In the meantime the token is only exposed
  // outside of production, so QA/dev can complete the flow without email infra.
  return {
    message: "Si el email existe, vas a recibir instrucciones para restablecer tu contraseña.",
    ...(env.NODE_ENV !== "production" ? { devResetToken: rawToken } : {}),
  };
}

export async function resetPassword(input: ResetPasswordInput) {
  const tokenHash = hashToken(input.token);
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
    throw AppError.badRequest("El enlace para restablecer la contraseña es inválido o expiró");
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
    }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    }),
    // Force re-login on every device after a password reset.
    prisma.refreshToken.updateMany({
      where: { userId: resetToken.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return { message: "Contraseña actualizada correctamente" };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { ...roleWithPermissionsInclude, tenant: true },
  });

  if (!user) throw AppError.notFound("Usuario no encontrado");

  return {
    ...toPublicUser(user, permissionCodesOf(user)),
    tenant: {
      id: user.tenant.id,
      name: user.tenant.name,
      slug: user.tenant.slug,
      currency: user.tenant.currency,
      logoUrl: user.tenant.logoUrl,
    },
  };
}
