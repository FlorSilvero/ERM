export const PERMISSIONS = {
  USERS_VIEW: "users.view",
  USERS_MANAGE: "users.manage",
  ROLES_MANAGE: "roles.manage",

  INVENTORY_PRODUCTS_VIEW: "inventory.products.view",
  INVENTORY_PRODUCTS_MANAGE: "inventory.products.manage",
  INVENTORY_CATEGORIES_MANAGE: "inventory.categories.manage",
  INVENTORY_SUPPLIERS_MANAGE: "inventory.suppliers.manage",
  INVENTORY_STOCK_ADJUST: "inventory.stock.adjust",

  CUSTOMERS_VIEW: "customers.view",
  CUSTOMERS_MANAGE: "customers.manage",

  SALES_ORDERS_VIEW: "sales.orders.view",
  SALES_ORDERS_CREATE: "sales.orders.create",
  SALES_ORDERS_MANAGE: "sales.orders.manage",

  INVOICING_VIEW: "invoicing.view",
  INVOICING_CREATE: "invoicing.create",
  INVOICING_CANCEL: "invoicing.cancel",

  REPORTS_VIEW: "reports.view",
  REPORTS_EXPORT: "reports.export",
  REPORTS_MANAGE_EXPENSES: "reports.expenses.manage",

  SETTINGS_VIEW: "settings.view",
  SETTINGS_MANAGE: "settings.manage",
} as const;
