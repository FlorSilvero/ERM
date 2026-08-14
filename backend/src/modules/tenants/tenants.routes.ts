import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate";
import { authorize } from "../../common/middlewares/authorize";
import { validate } from "../../common/middlewares/validate";
import { PERMISSIONS } from "../../common/permissions";
import * as controller from "./tenants.controller";
import { updateTenantSchema } from "./tenants.schema";

export const tenantsRouter = Router();
tenantsRouter.use(authenticate);

/**
 * @openapi
 * /settings:
 *   get:
 *     tags: [Settings]
 *     summary: Obtiene la configuración de la empresa (moneda, impuestos, datos fiscales)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   patch:
 *     tags: [Settings]
 *     summary: Actualiza la configuración de la empresa
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Actualizado } }
 */
tenantsRouter
  .route("/")
  .get(authorize(PERMISSIONS.SETTINGS_VIEW), controller.getSettings)
  .patch(authorize(PERMISSIONS.SETTINGS_MANAGE), validate(updateTenantSchema), controller.updateSettings);
