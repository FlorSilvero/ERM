import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate";
import { authorize } from "../../common/middlewares/authorize";
import { validate } from "../../common/middlewares/validate";
import { PERMISSIONS } from "../../common/permissions";
import * as controller from "./invoicing.controller";
import { createInvoiceSchema, idParamSchema, listInvoicesSchema } from "./invoicing.schema";

export const invoicingRouter = Router();
invoicingRouter.use(authenticate);

/**
 * @openapi
 * /invoicing/invoices:
 *   get:
 *     tags: [Invoicing]
 *     summary: Lista facturas (paginado, filtrable por estado/cliente)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   post:
 *     tags: [Invoicing]
 *     summary: Genera una factura a partir de un pedido pagado/enviado (numeración correlativa + PDF)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Creada } }
 */
invoicingRouter
  .route("/invoices")
  .get(authorize(PERMISSIONS.INVOICING_VIEW), validate(listInvoicesSchema), controller.listInvoices)
  .post(authorize(PERMISSIONS.INVOICING_CREATE), validate(createInvoiceSchema), controller.createInvoice);

/**
 * @openapi
 * /invoicing/invoices/{id}:
 *   get:
 *     tags: [Invoicing]
 *     summary: Obtiene una factura
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 */
invoicingRouter.get("/invoices/:id", authorize(PERMISSIONS.INVOICING_VIEW), validate(idParamSchema), controller.getInvoice);

/**
 * @openapi
 * /invoicing/invoices/{id}/pdf:
 *   get:
 *     tags: [Invoicing]
 *     summary: Descarga el PDF de la factura
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Archivo PDF } }
 */
invoicingRouter.get(
  "/invoices/:id/pdf",
  authorize(PERMISSIONS.INVOICING_VIEW),
  validate(idParamSchema),
  controller.downloadInvoicePdf,
);

/**
 * @openapi
 * /invoicing/invoices/{id}/cancel:
 *   patch:
 *     tags: [Invoicing]
 *     summary: Anula una factura
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Anulada } }
 */
invoicingRouter.patch(
  "/invoices/:id/cancel",
  authorize(PERMISSIONS.INVOICING_CANCEL),
  validate(idParamSchema),
  controller.cancelInvoice,
);
