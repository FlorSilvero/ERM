import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler";
import * as service from "./users.service";

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize, search } = req.query as unknown as { page: number; pageSize: number; search?: string };
  res.json(await service.listUsers(req.auth!.tenantId, { page, pageSize, search }));
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.getUser(req.auth!.tenantId, req.params.id));
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await service.createUser(req.auth!.tenantId, req.body));
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.updateUser(req.auth!.tenantId, req.params.id, req.auth!.userId, req.body));
});

export const setUserPassword = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.setUserPassword(req.auth!.tenantId, req.params.id, req.body.password));
});

export const listPermissionsCatalog = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ items: await service.listPermissionsCatalog() });
});

export const listRoles = asyncHandler(async (req: Request, res: Response) => {
  res.json({ items: await service.listRoles(req.auth!.tenantId) });
});

export const createRole = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await service.createRole(req.auth!.tenantId, req.body));
});

export const updateRole = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.updateRole(req.auth!.tenantId, req.params.id, req.body));
});

export const deleteRole = asyncHandler(async (req: Request, res: Response) => {
  await service.deleteRole(req.auth!.tenantId, req.params.id);
  res.status(204).send();
});
