import type { InvoiceStatus } from "@prisma/client";
import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler";
import * as service from "./invoicing.service";

export const listInvoices = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize, status, customerId } = req.query as unknown as {
    page: number;
    pageSize: number;
    status?: InvoiceStatus;
    customerId?: string;
  };
  res.json(await service.listInvoices(req.auth!.tenantId, { page, pageSize, status, customerId }));
});

export const getInvoice = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.getInvoice(req.auth!.tenantId, req.params.id));
});

export const createInvoice = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await service.createInvoice(req.auth!.tenantId, req.body));
});

export const cancelInvoice = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.cancelInvoice(req.auth!.tenantId, req.params.id));
});

export const downloadInvoicePdf = asyncHandler(async (req: Request, res: Response) => {
  const { path, invoiceNumber } = await service.getInvoicePdfPath(req.auth!.tenantId, req.params.id);
  res.download(path, `${invoiceNumber}.pdf`);
});
