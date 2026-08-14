import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate";
import { authorize } from "../../common/middlewares/authorize";
import { validate } from "../../common/middlewares/validate";
import { PERMISSIONS } from "../../common/permissions";
import * as controller from "./reports.controller";
import { createExpenseSchema, exportSalesSchema, listExpensesSchema } from "./reports.schema";

export const reportsRouter = Router();
reportsRouter.use(authenticate);

/**
 * @openapi
 * /reports/dashboard:
 *   get:
 *     tags: [Reports]
 *     summary: KPIs del panel principal (ventas del mes, productos más vendidos, ingresos vs gastos, alertas de stock)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 */
reportsRouter.get("/dashboard", authorize(PERMISSIONS.REPORTS_VIEW), controller.getDashboard);

/**
 * @openapi
 * /reports/export/sales:
 *   get:
 *     tags: [Reports]
 *     summary: Exporta el reporte de ventas a Excel o CSV
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Archivo generado } }
 */
reportsRouter.get(
  "/export/sales",
  authorize(PERMISSIONS.REPORTS_EXPORT),
  validate(exportSalesSchema),
  controller.exportSales,
);

/**
 * @openapi
 * /reports/expenses:
 *   get:
 *     tags: [Reports]
 *     summary: Lista gastos (para el KPI ingresos vs gastos)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   post:
 *     tags: [Reports]
 *     summary: Registra un gasto
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Creado } }
 */
reportsRouter
  .route("/expenses")
  .get(authorize(PERMISSIONS.REPORTS_VIEW), validate(listExpensesSchema), controller.listExpenses)
  .post(authorize(PERMISSIONS.REPORTS_MANAGE_EXPENSES), validate(createExpenseSchema), controller.createExpense);
