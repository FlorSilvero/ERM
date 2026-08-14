import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate";
import { authorize } from "../../common/middlewares/authorize";
import { validate } from "../../common/middlewares/validate";
import { PERMISSIONS } from "../../common/permissions";
import * as controller from "./sales.controller";
import { createOrderSchema, idParamSchema, listOrdersSchema, updateOrderStatusSchema } from "./sales.schema";

export const salesRouter = Router();
salesRouter.use(authenticate);

/**
 * @openapi
 * /sales/orders:
 *   get:
 *     tags: [Sales]
 *     summary: Lista pedidos (paginado, filtrable por estado/cliente)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   post:
 *     tags: [Sales]
 *     summary: Crea un pedido con múltiples productos (calcula totales y descuenta stock)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Creado } }
 */
salesRouter
  .route("/orders")
  .get(authorize(PERMISSIONS.SALES_ORDERS_VIEW), validate(listOrdersSchema), controller.listOrders)
  .post(authorize(PERMISSIONS.SALES_ORDERS_CREATE), validate(createOrderSchema), controller.createOrder);

/**
 * @openapi
 * /sales/orders/{id}:
 *   get:
 *     tags: [Sales]
 *     summary: Obtiene un pedido con sus items
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 */
salesRouter.get("/orders/:id", authorize(PERMISSIONS.SALES_ORDERS_VIEW), validate(idParamSchema), controller.getOrder);

/**
 * @openapi
 * /sales/orders/{id}/status:
 *   patch:
 *     tags: [Sales]
 *     summary: Cambia el estado de un pedido (pendiente -> pagado -> enviado, o cancelado). Cancelar repone el stock.
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Actualizado } }
 */
salesRouter.patch(
  "/orders/:id/status",
  authorize(PERMISSIONS.SALES_ORDERS_MANAGE),
  validate(updateOrderStatusSchema),
  controller.updateOrderStatus,
);
