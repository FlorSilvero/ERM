import { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate";
import { authorize } from "../../common/middlewares/authorize";
import { validate } from "../../common/middlewares/validate";
import { PERMISSIONS } from "../../common/permissions";
import * as controller from "./users.controller";
import {
  createRoleSchema,
  createUserSchema,
  idParamSchema,
  listUsersSchema,
  setUserPasswordSchema,
  updateRoleSchema,
  updateUserSchema,
} from "./users.schema";

export const usersRouter = Router();
usersRouter.use(authenticate);

// NOTE: /roles* routes are registered before the generic /:id routes below,
// otherwise Express would match "GET /users/roles" against "GET /users/:id".

/**
 * @openapi
 * /users/roles/permissions-catalog:
 *   get:
 *     tags: [Users]
 *     summary: Catálogo completo de permisos disponibles en el sistema
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 */
usersRouter.get(
  "/roles/permissions-catalog",
  authorize(PERMISSIONS.ROLES_MANAGE),
  controller.listPermissionsCatalog,
);

/**
 * @openapi
 * /users/roles:
 *   get:
 *     tags: [Users]
 *     summary: Lista los roles de la tienda con sus permisos
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   post:
 *     tags: [Users]
 *     summary: Crea un rol custom con un set de permisos
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Creado } }
 */
usersRouter
  .route("/roles")
  .get(authorize(PERMISSIONS.USERS_VIEW), controller.listRoles)
  .post(authorize(PERMISSIONS.ROLES_MANAGE), validate(createRoleSchema), controller.createRole);

/**
 * @openapi
 * /users/roles/{id}:
 *   patch:
 *     tags: [Users]
 *     summary: Actualiza nombre/descripción/permisos de un rol
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Actualizado } }
 *   delete:
 *     tags: [Users]
 *     summary: Elimina un rol custom (sin usuarios asignados)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 204: { description: Sin contenido } }
 */
usersRouter
  .route("/roles/:id")
  .patch(authorize(PERMISSIONS.ROLES_MANAGE), validate(updateRoleSchema), controller.updateRole)
  .delete(authorize(PERMISSIONS.ROLES_MANAGE), validate(idParamSchema), controller.deleteRole);

/**
 * @openapi
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: Lista los usuarios de la tienda
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   post:
 *     tags: [Users]
 *     summary: Crea un nuevo usuario del equipo
 *     security: [{ bearerAuth: [] }]
 *     responses: { 201: { description: Creado } }
 */
usersRouter
  .route("/")
  .get(authorize(PERMISSIONS.USERS_VIEW), validate(listUsersSchema), controller.listUsers)
  .post(authorize(PERMISSIONS.USERS_MANAGE), validate(createUserSchema), controller.createUser);

/**
 * @openapi
 * /users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Obtiene un usuario
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: OK } }
 *   patch:
 *     tags: [Users]
 *     summary: Actualiza datos, rol o estado de un usuario
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Actualizado } }
 */
usersRouter
  .route("/:id")
  .get(authorize(PERMISSIONS.USERS_VIEW), validate(idParamSchema), controller.getUser)
  .patch(authorize(PERMISSIONS.USERS_MANAGE), validate(updateUserSchema), controller.updateUser);

/**
 * @openapi
 * /users/{id}/password:
 *   patch:
 *     tags: [Users]
 *     summary: Restablece la contraseña de un usuario (administrador)
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: Actualizado } }
 */
usersRouter.patch(
  "/:id/password",
  authorize(PERMISSIONS.USERS_MANAGE),
  validate(setUserPasswordSchema),
  controller.setUserPassword,
);
