import type { OrderStatus } from "@prisma/client";
import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler";
import * as service from "./reports.service";

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.getDashboard(req.auth!.tenantId));
});

export const exportSales = asyncHandler(async (req: Request, res: Response) => {
  const { format, from, to, status } = req.query as unknown as {
    format: "csv" | "xlsx";
    from?: Date;
    to?: Date;
    status?: OrderStatus;
  };
  const { buffer, filename, contentType } = await service.exportSales(req.auth!.tenantId, { from, to, status }, format);
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(buffer);
});

export const createExpense = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await service.createExpense(req.auth!.tenantId, req.body));
});

export const listExpenses = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize } = req.query as unknown as { page: number; pageSize: number };
  res.json(await service.listExpenses(req.auth!.tenantId, page, pageSize));
});
