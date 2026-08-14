import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate";
import { authorize } from "../../common/middlewares/authorize";
import { validate } from "../../common/middlewares/validate";
import { PERMISSIONS } from "../../common/permissions";
import * as controller from "./customers.controller";
import { createCustomerSchema, idParamSchema, listCustomersSchema, updateCustomerSchema } from "./customers.schema";

export const customersRouter = Router();
customersRouter.use(authenticate);

/**
 * @openapi
 * /customers:
 *   get:
 *     tags: [Customers]
 *     summary: Lista clientes (paginado, con búsqueda)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   post:
 *     tags: [Customers]
 *     summary: Crea un cliente
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Creado } }
 */
customersRouter
  .route("/")
  .get(authorize(PERMISSIONS.CUSTOMERS_VIEW), validate(listCustomersSchema), controller.listCustomers)
  .post(authorize(PERMISSIONS.CUSTOMERS_MANAGE), validate(createCustomerSchema), controller.createCustomer);

/**
 * @openapi
 * /customers/{id}:
 *   get:
 *     tags: [Customers]
 *     summary: Obtiene un cliente
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   patch:
 *     tags: [Customers]
 *     summary: Actualiza un cliente
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Actualizado } }
 *   delete:
 *     tags: [Customers]
 *     summary: Desactiva un cliente
 *     security: [{ bearerAuth: [] }]
 *     responses: { 204: { description: Sin contenido } }
 */
customersRouter
  .route("/:id")
  .get(authorize(PERMISSIONS.CUSTOMERS_VIEW), validate(idParamSchema), controller.getCustomer)
  .patch(authorize(PERMISSIONS.CUSTOMERS_MANAGE), validate(updateCustomerSchema), controller.updateCustomer)
  .delete(authorize(PERMISSIONS.CUSTOMERS_MANAGE), validate(idParamSchema), controller.deleteCustomer);

/**
 * @openapi
 * /customers/{id}/orders:
 *   get:
 *     tags: [Customers]
 *     summary: Historial de compras del cliente (pedidos, total gastado)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 */
customersRouter.get(
  "/:id/orders",
  authorize(PERMISSIONS.CUSTOMERS_VIEW),
  validate(idParamSchema),
  controller.getCustomerPurchaseHistory,
);
