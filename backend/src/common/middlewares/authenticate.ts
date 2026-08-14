import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { verifyAccessToken } from "../utils/tokens";

/** Verifies the access token and attaches { userId, tenantId, roleId, permissions } to req.auth. */
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw AppError.unauthorized("Falta el token de acceso");
  }

  const token = header.slice("Bearer ".length);

  try {
    const payload = verifyAccessToken(token);
    req.auth = {
      userId: payload.sub,
      tenantId: payload.tenantId,
      roleId: payload.roleId,
      permissions: payload.permissions,
    };
    next();
  } catch {
    throw AppError.unauthorized("Token inválido o expirado");
  }
}
