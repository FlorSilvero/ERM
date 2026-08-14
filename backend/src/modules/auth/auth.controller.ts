import type { Request, Response } from "express";
import { env } from "../../config/env";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { AppError } from "../../common/errors/AppError";
import * as authService from "./auth.service";
import { REFRESH_COOKIE_NAME, REFRESH_COOKIE_PATH } from "./auth.service";

function setRefreshCookie(res: Response, rawRefreshToken: string, expiresAt: Date) {
  res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    domain: env.COOKIE_DOMAIN,
    path: REFRESH_COOKIE_PATH,
    expires: expiresAt,
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    domain: env.COOKIE_DOMAIN,
    path: REFRESH_COOKIE_PATH,
  });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerTenant(req.body, req);
  setRefreshCookie(res, result.rawRefreshToken, result.refreshTokenExpiresAt);
  res.status(201).json({
    accessToken: result.accessToken,
    user: result.user,
    tenant: { id: result.tenant.id, name: result.tenant.name, slug: result.tenant.slug },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  if (!req.tenant) throw AppError.badRequest("No se pudo determinar la tienda (tenant).");
  const result = await authService.login(req.tenant.id, req.body, req);
  setRefreshCookie(res, result.rawRefreshToken, result.refreshTokenExpiresAt);
  res.json({
    accessToken: result.accessToken,
    user: result.user,
    tenant: { id: req.tenant.id, name: req.tenant.name, slug: req.tenant.slug },
  });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const result = await authService.refreshSession(rawRefreshToken, req);
  setRefreshCookie(res, result.rawRefreshToken, result.refreshTokenExpiresAt);
  res.json({ accessToken: result.accessToken, user: result.user });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await authService.logout(rawRefreshToken);
  clearRefreshCookie(res);
  res.status(204).send();
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  if (!req.tenant) throw AppError.badRequest("No se pudo determinar la tienda (tenant).");
  const result = await authService.forgotPassword(req.tenant.id, req.body);
  res.json(result);
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.resetPassword(req.body);
  res.json(result);
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.getMe(req.auth!.userId);
  res.json(result);
});
