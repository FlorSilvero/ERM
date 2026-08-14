import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler";
import * as service from "./customers.service";

export const listCustomers = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize, search } = req.query as unknown as { page: number; pageSize: number; search?: string };
  res.json(await service.listCustomers(req.auth!.tenantId, { page, pageSize, search }));
});

export const getCustomer = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.getCustomer(req.auth!.tenantId, req.params.id));
});

export const createCustomer = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await service.createCustomer(req.auth!.tenantId, req.body));
});

export const updateCustomer = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.updateCustomer(req.auth!.tenantId, req.params.id, req.body));
});

export const deleteCustomer = asyncHandler(async (req: Request, res: Response) => {
  await service.deleteCustomer(req.auth!.tenantId, req.params.id);
  res.status(204).send();
});

export const getCustomerPurchaseHistory = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.getCustomerPurchaseHistory(req.auth!.tenantId, req.params.id));
});
