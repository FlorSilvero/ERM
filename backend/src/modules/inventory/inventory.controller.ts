import type { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/asyncHandler";
import * as service from "./inventory.service";

// Products

export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize, search, categoryId, supplierId, lowStock } = req.query as unknown as {
    page: number;
    pageSize: number;
    search?: string;
    categoryId?: string;
    supplierId?: string;
    lowStock?: boolean;
  };
  const result = await service.listProducts(req.auth!.tenantId, { page, pageSize, search, categoryId, supplierId, lowStock });
  res.json(result);
});

export const getProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await service.getProduct(req.auth!.tenantId, req.params.id);
  res.json(product);
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await service.createProduct(req.auth!.tenantId, req.body);
  res.status(201).json(product);
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await service.updateProduct(req.auth!.tenantId, req.params.id, req.body);
  res.json(product);
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  await service.deleteProduct(req.auth!.tenantId, req.params.id);
  res.status(204).send();
});

export const listLowStock = asyncHandler(async (req: Request, res: Response) => {
  const products = await service.listLowStockProducts(req.auth!.tenantId);
  res.json({ items: products });
});

// Stock movements

export const registerStockMovement = asyncHandler(async (req: Request, res: Response) => {
  const result = await service.registerStockMovement(req.auth!.tenantId, req.auth!.userId, req.params.id, req.body);
  res.status(201).json(result);
});

export const listStockMovements = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize, productId } = req.query as unknown as { page: number; pageSize: number; productId?: string };
  const result = await service.listStockMovements(req.auth!.tenantId, { page, pageSize, productId });
  res.json(result);
});

// Categories

export const listCategories = asyncHandler(async (req: Request, res: Response) => {
  res.json({ items: await service.listCategories(req.auth!.tenantId) });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await service.createCategory(req.auth!.tenantId, req.body));
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.updateCategory(req.auth!.tenantId, req.params.id, req.body));
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  await service.deleteCategory(req.auth!.tenantId, req.params.id);
  res.status(204).send();
});

// Suppliers

export const listSuppliers = asyncHandler(async (req: Request, res: Response) => {
  res.json({ items: await service.listSuppliers(req.auth!.tenantId) });
});

export const createSupplier = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await service.createSupplier(req.auth!.tenantId, req.body));
});

export const updateSupplier = asyncHandler(async (req: Request, res: Response) => {
  res.json(await service.updateSupplier(req.auth!.tenantId, req.params.id, req.body));
});

export const deleteSupplier = asyncHandler(async (req: Request, res: Response) => {
  await service.deleteSupplier(req.auth!.tenantId, req.params.id);
  res.status(204).send();
});
