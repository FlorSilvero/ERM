import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";

/**
 * Permission-based authorization (never hardcode role names in route logic).
 * Requires ALL given permission codes to be present on req.auth.permissions,
 * which were computed at login time from the user's Role -> RolePermission set.
 */
export function authorize(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      throw AppError.unauthorized();
    }

    const granted = new Set(req.auth.permissions);
    const missing = requiredPermissions.filter((p) => !granted.has(p));

    if (missing.length > 0) {
      throw AppError.forbidden();
    }

    next();
  };
}
