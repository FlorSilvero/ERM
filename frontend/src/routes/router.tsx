import { createBrowserRouter } from "react-router-dom";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { LoginPage } from "@/features/auth/LoginPage";
import { RegisterPage } from "@/features/auth/RegisterPage";
import { ForgotPasswordPage } from "@/features/auth/ForgotPasswordPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { InventoryPage } from "@/features/inventory/InventoryPage";
import { CustomersPage } from "@/features/customers/CustomersPage";
import { OrdersPage } from "@/features/sales/OrdersPage";
import { InvoicesPage } from "@/features/invoicing/InvoicesPage";
import { UsersPage } from "@/features/users/UsersPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { PERMISSIONS } from "@/lib/permissions";
import { RequireAuth, RequireGuest, RequirePermission } from "./guards";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: (
      <RequireGuest>
        <LoginPage />
      </RequireGuest>
    ),
  },
  {
    path: "/register",
    element: (
      <RequireGuest>
        <RegisterPage />
      </RequireGuest>
    ),
  },
  {
    path: "/forgot-password",
    element: (
      <RequireGuest>
        <ForgotPasswordPage />
      </RequireGuest>
    ),
  },
  {
    path: "/",
    element: (
      <RequireAuth>
        <DashboardLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: "inventory",
        element: (
          <RequirePermission permission={PERMISSIONS.INVENTORY_PRODUCTS_VIEW}>
            <InventoryPage />
          </RequirePermission>
        ),
      },
      {
        path: "customers",
        element: (
          <RequirePermission permission={PERMISSIONS.CUSTOMERS_VIEW}>
            <CustomersPage />
          </RequirePermission>
        ),
      },
      {
        path: "sales",
        element: (
          <RequirePermission permission={PERMISSIONS.SALES_ORDERS_VIEW}>
            <OrdersPage />
          </RequirePermission>
        ),
      },
      {
        path: "invoicing",
        element: (
          <RequirePermission permission={PERMISSIONS.INVOICING_VIEW}>
            <InvoicesPage />
          </RequirePermission>
        ),
      },
      {
        path: "users",
        element: (
          <RequirePermission permission={PERMISSIONS.USERS_VIEW}>
            <UsersPage />
          </RequirePermission>
        ),
      },
      {
        path: "settings",
        element: (
          <RequirePermission permission={PERMISSIONS.SETTINGS_VIEW}>
            <SettingsPage />
          </RequirePermission>
        ),
      },
    ],
  },
]);
