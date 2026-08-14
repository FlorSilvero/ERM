import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate";
import { authorize } from "../../common/middlewares/authorize";
import { validate } from "../../common/middlewares/validate";
import { PERMISSIONS } from "../../common/permissions";
import * as controller from "./inventory.controller";
import {
  categorySchema,
  createProductSchema,
  idParamSchema,
  listProductsSchema,
  listStockMovementsSchema,
  stockMovementSchema,
  supplierSchema,
  updateCategorySchema,
  updateProductSchema,
  updateSupplierSchema,
} from "./inventory.schema";

export const inventoryRouter = Router();
inventoryRouter.use(authenticate);

/**
 * @openapi
 * /inventory/products:
 *   get:
 *     tags: [Inventory]
 *     summary: Lista productos (paginado, con búsqueda y filtros)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   post:
 *     tags: [Inventory]
 *     summary: Crea un producto
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Creado } }
 */
inventoryRouter
  .route("/products")
  .get(authorize(PERMISSIONS.INVENTORY_PRODUCTS_VIEW), validate(listProductsSchema), controller.listProducts)
  .post(authorize(PERMISSIONS.INVENTORY_PRODUCTS_MANAGE), validate(createProductSchema), controller.createProduct);

/**
 * @openapi
 * /inventory/products/low-stock:
 *   get:
 *     tags: [Inventory]
 *     summary: Lista productos por debajo de su stock mínimo (para alertas)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 */
inventoryRouter.get(
  "/products/low-stock",
  authorize(PERMISSIONS.INVENTORY_PRODUCTS_VIEW),
  controller.listLowStock,
);

/**
 * @openapi
 * /inventory/products/{id}:
 *   get:
 *     tags: [Inventory]
 *     summary: Obtiene un producto
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   patch:
 *     tags: [Inventory]
 *     summary: Actualiza un producto
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Actualizado } }
 *   delete:
 *     tags: [Inventory]
 *     summary: Desactiva un producto (soft delete)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 204: { description: Sin contenido } }
 */
inventoryRouter
  .route("/products/:id")
  .get(authorize(PERMISSIONS.INVENTORY_PRODUCTS_VIEW), validate(idParamSchema), controller.getProduct)
  .patch(authorize(PERMISSIONS.INVENTORY_PRODUCTS_MANAGE), validate(updateProductSchema), controller.updateProduct)
  .delete(authorize(PERMISSIONS.INVENTORY_PRODUCTS_MANAGE), validate(idParamSchema), controller.deleteProduct);

/**
 * @openapi
 * /inventory/products/{id}/stock-movements:
 *   post:
 *     tags: [Inventory]
 *     summary: Registra una entrada, salida o ajuste de stock para un producto
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Movimiento registrado } }
 */
inventoryRouter.post(
  "/products/:id/stock-movements",
  authorize(PERMISSIONS.INVENTORY_STOCK_ADJUST),
  validate(stockMovementSchema),
  controller.registerStockMovement,
);

/**
 * @openapi
 * /inventory/stock-movements:
 *   get:
 *     tags: [Inventory]
 *     summary: Historial de movimientos de stock (paginado, filtrable por producto)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 */
inventoryRouter.get(
  "/stock-movements",
  authorize(PERMISSIONS.INVENTORY_PRODUCTS_VIEW),
  validate(listStockMovementsSchema),
  controller.listStockMovements,
);

/**
 * @openapi
 * /inventory/categories:
 *   get:
 *     tags: [Inventory]
 *     summary: Lista categorías
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   post:
 *     tags: [Inventory]
 *     summary: Crea una categoría
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Creada } }
 */
inventoryRouter
  .route("/categories")
  .get(authorize(PERMISSIONS.INVENTORY_PRODUCTS_VIEW), controller.listCategories)
  .post(authorize(PERMISSIONS.INVENTORY_CATEGORIES_MANAGE), validate(categorySchema), controller.createCategory);

inventoryRouter
  .route("/categories/:id")
  .patch(authorize(PERMISSIONS.INVENTORY_CATEGORIES_MANAGE), validate(updateCategorySchema), controller.updateCategory)
  .delete(authorize(PERMISSIONS.INVENTORY_CATEGORIES_MANAGE), validate(idParamSchema), controller.deleteCategory);

/**
 * @openapi
 * /inventory/suppliers:
 *   get:
 *     tags: [Inventory]
 *     summary: Lista proveedores
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   post:
 *     tags: [Inventory]
 *     summary: Crea un proveedor
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Creado } }
 */
inventoryRouter
  .route("/suppliers")
  .get(authorize(PERMISSIONS.INVENTORY_PRODUCTS_VIEW), controller.listSuppliers)
  .post(authorize(PERMISSIONS.INVENTORY_SUPPLIERS_MANAGE), validate(supplierSchema), controller.createSupplier);

inventoryRouter
  .route("/suppliers/:id")
  .patch(authorize(PERMISSIONS.INVENTORY_SUPPLIERS_MANAGE), validate(updateSupplierSchema), controller.updateSupplier)
  .delete(authorize(PERMISSIONS.INVENTORY_SUPPLIERS_MANAGE), validate(idParamSchema), controller.deleteSupplier);
