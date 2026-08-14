import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler";
import * as service from "./tenants.service";

export const getSettings = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.getTenantSettings(req.auth!.tenantId));
});

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.updateTenantSettings(req.auth!.tenantId, req.body));
});
