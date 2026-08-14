/**
 * Canonical permission catalog for the whole system. Route handlers authorize
 * against these codes (never against role names), so adding a custom role in
 * the future is a data change (Role + RolePermission rows), not a code change.
 */
export const PERMISSIONS = {
  USERS_VIEW: "users.view",
  USERS_MANAGE: "users.manage", // create/update/deactivate users, assign roles
  ROLES_MANAGE: "roles.manage", // create/update custom roles & their permissions

  INVENTORY_PRODUCTS_VIEW: "inventory.products.view",
  INVENTORY_PRODUCTS_MANAGE: "inventory.products.manage",
  INVENTORY_CATEGORIES_MANAGE: "inventory.categories.manage",
  INVENTORY_SUPPLIERS_MANAGE: "inventory.suppliers.manage",
  INVENTORY_STOCK_ADJUST: "inventory.stock.adjust",

  CUSTOMERS_VIEW: "customers.view",
  CUSTOMERS_MANAGE: "customers.manage",

  SALES_ORDERS_VIEW: "sales.orders.view",
  SALES_ORDERS_CREATE: "sales.orders.create",
  SALES_ORDERS_MANAGE: "sales.orders.manage", // update status, cancel

  INVOICING_VIEW: "invoicing.view",
  INVOICING_CREATE: "invoicing.create",
  INVOICING_CANCEL: "invoicing.cancel",

  REPORTS_VIEW: "reports.view",
  REPORTS_EXPORT: "reports.export",
  REPORTS_MANAGE_EXPENSES: "reports.expenses.manage",

  SETTINGS_VIEW: "settings.view",
  SETTINGS_MANAGE: "settings.manage",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: { code: PermissionCode; module: string; description: string }[] = [
  { code: PERMISSIONS.USERS_VIEW, module: "users", description: "Ver usuarios" },
  { code: PERMISSIONS.USERS_MANAGE, module: "users", description: "Crear, editar y desactivar usuarios" },
  { code: PERMISSIONS.ROLES_MANAGE, module: "users", description: "Crear y editar roles y permisos" },

  { code: PERMISSIONS.INVENTORY_PRODUCTS_VIEW, module: "inventory", description: "Ver productos" },
  { code: PERMISSIONS.INVENTORY_PRODUCTS_MANAGE, module: "inventory", description: "Crear/editar/eliminar productos" },
  { code: PERMISSIONS.INVENTORY_CATEGORIES_MANAGE, module: "inventory", description: "Gestionar categorías" },
  { code: PERMISSIONS.INVENTORY_SUPPLIERS_MANAGE, module: "inventory", description: "Gestionar proveedores" },
  { code: PERMISSIONS.INVENTORY_STOCK_ADJUST, module: "inventory", description: "Registrar entradas/salidas de stock" },

  { code: PERMISSIONS.CUSTOMERS_VIEW, module: "customers", description: "Ver clientes" },
  { code: PERMISSIONS.CUSTOMERS_MANAGE, module: "customers", description: "Crear/editar/eliminar clientes" },

  { code: PERMISSIONS.SALES_ORDERS_VIEW, module: "sales", description: "Ver pedidos" },
  { code: PERMISSIONS.SALES_ORDERS_CREATE, module: "sales", description: "Crear pedidos" },
  { code: PERMISSIONS.SALES_ORDERS_MANAGE, module: "sales", description: "Actualizar estado / cancelar pedidos" },

  { code: PERMISSIONS.INVOICING_VIEW, module: "invoicing", description: "Ver facturas" },
  { code: PERMISSIONS.INVOICING_CREATE, module: "invoicing", description: "Emitir facturas" },
  { code: PERMISSIONS.INVOICING_CANCEL, module: "invoicing", description: "Anular facturas" },

  { code: PERMISSIONS.REPORTS_VIEW, module: "reports", description: "Ver dashboard y reportes" },
  { code: PERMISSIONS.REPORTS_EXPORT, module: "reports", description: "Exportar reportes (Excel/CSV)" },
  { code: PERMISSIONS.REPORTS_MANAGE_EXPENSES, module: "reports", description: "Registrar gastos" },

  { code: PERMISSIONS.SETTINGS_VIEW, module: "settings", description: "Ver configuración de la empresa" },
  { code: PERMISSIONS.SETTINGS_MANAGE, module: "settings", description: "Editar configuración de la empresa" },
];

/** Default roles seeded for every new tenant. isSystem roles can't be deleted, but ARE editable like any other. */
export const DEFAULT_ROLES: { name: string; description: string; permissions: PermissionCode[] }[] = [
  {
    name: "Administrador",
    description: "Acceso total al sistema",
    permissions: ALL_PERMISSIONS.map((p) => p.code),
  },
  {
    name: "Vendedor",
    description: "Ventas, clientes y facturación",
    permissions: [
      PERMISSIONS.INVENTORY_PRODUCTS_VIEW,
      PERMISSIONS.CUSTOMERS_VIEW,
      PERMISSIONS.CUSTOMERS_MANAGE,
      PERMISSIONS.SALES_ORDERS_VIEW,
      PERMISSIONS.SALES_ORDERS_CREATE,
      PERMISSIONS.SALES_ORDERS_MANAGE,
      PERMISSIONS.INVOICING_VIEW,
      PERMISSIONS.INVOICING_CREATE,
      PERMISSIONS.REPORTS_VIEW,
    ],
  },
  {
    name: "Almacén",
    description: "Inventario y stock",
    permissions: [
      PERMISSIONS.INVENTORY_PRODUCTS_VIEW,
      PERMISSIONS.INVENTORY_PRODUCTS_MANAGE,
      PERMISSIONS.INVENTORY_CATEGORIES_MANAGE,
      PERMISSIONS.INVENTORY_SUPPLIERS_MANAGE,
      PERMISSIONS.INVENTORY_STOCK_ADJUST,
      PERMISSIONS.SALES_ORDERS_VIEW,
      PERMISSIONS.REPORTS_VIEW,
    ],
  },
  {
    name: "Contador",
    description: "Facturación y reportes financieros",
    permissions: [
      PERMISSIONS.CUSTOMERS_VIEW,
      PERMISSIONS.SALES_ORDERS_VIEW,
      PERMISSIONS.INVOICING_VIEW,
      PERMISSIONS.INVOICING_CREATE,
      PERMISSIONS.INVOICING_CANCEL,
      PERMISSIONS.REPORTS_VIEW,
      PERMISSIONS.REPORTS_EXPORT,
      PERMISSIONS.REPORTS_MANAGE_EXPENSES,
      PERMISSIONS.SETTINGS_VIEW,
    ],
  },
];
