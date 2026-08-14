import type { OrderStatus } from "@prisma/client";
import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler";
import * as service from "./sales.service";

export const listOrders = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize, status, customerId } = req.query as unknown as {
    page: number;
    pageSize: number;
    status?: OrderStatus;
    customerId?: string;
  };
  res.json(await service.listOrders(req.auth!.tenantId, { page, pageSize, status, customerId }));
});

export const getOrder = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.getOrder(req.auth!.tenantId, req.params.id));
});

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  const order = await service.createOrder(req.auth!.tenantId, req.auth!.userId, req.body);
  res.status(201).json(order);
});

export const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const order = await service.updateOrderStatus(req.auth!.tenantId, req.params.id, req.auth!.userId, req.body.status);
  res.json(order);
});
