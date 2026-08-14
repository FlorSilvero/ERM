import { Router } from "express";
import { authRateLimiter } from "../../common/middlewares/rateLimit";
import { resolveTenant } from "../../common/middlewares/tenantResolver";
import { authenticate } from "../../common/middlewares/authenticate";
import { validate } from "../../common/middlewares/validate";
import * as controller from "./auth.controller";
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from "./auth.schema";

export const authRouter = Router();

/**
 * @openapi
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Registra una nueva tienda (tenant) y su usuario administrador
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tenantName, tenantSlug, firstName, lastName, email, password]
 *             properties:
 *               tenantName: { type: string }
 *               tenantSlug: { type: string }
 *               currency: { type: string }
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       201: { description: Tienda y usuario creados }
 */
authRouter.post("/register", authRateLimiter, validate(registerSchema), controller.register);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Inicia sesión (requiere identificar el tenant por subdominio o tenantSlug)
 *     responses:
 *       200: { description: Login exitoso }
 */
authRouter.post("/login", authRateLimiter, resolveTenant, validate(loginSchema), controller.login);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Renueva el access token usando el refresh token (cookie httpOnly)
 *     responses:
 *       200: { description: Token renovado }
 */
authRouter.post("/refresh", controller.refresh);

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Revoca el refresh token actual y cierra la sesión
 *     responses:
 *       204: { description: Sesión cerrada }
 */
authRouter.post("/logout", controller.logout);

/**
 * @openapi
 * /auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Solicita un enlace de recuperación de contraseña
 *     responses:
 *       200: { description: Solicitud procesada }
 */
authRouter.post(
  "/forgot-password",
  authRateLimiter,
  resolveTenant,
  validate(forgotPasswordSchema),
  controller.forgotPassword,
);

/**
 * @openapi
 * /auth/reset-password:
 *   post:
 *     tags: [Auth]
 *     summary: Restablece la contraseña usando el token recibido por email
 *     responses:
 *       200: { description: Contraseña actualizada }
 */
authRouter.post("/reset-password", authRateLimiter, validate(resetPasswordSchema), controller.resetPassword);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Devuelve el usuario autenticado, su rol, permisos y tienda
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Usuario actual }
 */
authRouter.get("/me", authenticate, controller.me);
