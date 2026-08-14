import { expect, test } from "@playwright/test";
import { DEMO_TENANT_SLUG, login, loginAsAdmin, uniqueId } from "./helpers";

test.describe("RBAC por permisos", () => {
  test("un Vendedor no ve acciones de gestión de proveedores ni de roles, pero sí puede vender", async ({ page }) => {
    const id = uniqueId();
    const email = `vendedor-${id}@example.com`;
    const password = "Password123";

    // El admin crea un usuario con rol Vendedor.
    await loginAsAdmin(page);
    await page.getByRole("link", { name: "Usuarios" }).click();
    await page.getByRole("button", { name: "Nuevo usuario" }).click();
    await page.fill("#firstName", "Vendedor");
    await page.fill("#lastName", id);
    await page.fill("#email", email);
    await page.fill("#password", password);
    await page.getByRole("dialog").getByRole("combobox").click();
    await page.getByRole("option", { name: "Vendedor" }).click();
    await page.getByRole("button", { name: "Crear usuario" }).click();
    await expect(page.getByText(email)).toBeVisible();

    await page.getByText("Admin Demo").click();
    await page.getByText("Cerrar sesión").click();
    await expect(page).toHaveURL(/\/login/);

    // Login como el vendedor recién creado.
    await login(page, { tenantSlug: DEMO_TENANT_SLUG, email, password });
    await page.waitForURL("/");

    // El sidebar no debe ofrecer Usuarios (requiere users.view, que Vendedor no tiene).
    await expect(page.getByRole("link", { name: "Usuarios" })).toHaveCount(0);

    // Puede ver inventario (permiso de vista) pero no gestionar proveedores.
    await page.getByRole("link", { name: "Inventario" }).click();
    await page.getByRole("tab", { name: "Proveedores" }).click();
    await expect(page.getByRole("button", { name: "Nuevo proveedor" })).toHaveCount(0);

    // Puede crear pedidos (sales.orders.create sí está en su rol).
    await page.getByRole("link", { name: "Ventas" }).click();
    await expect(page.getByRole("button", { name: "Nuevo pedido" })).toBeVisible();
  });

  test("navegar directo a una URL sin permiso muestra 'acceso denegado' en vez de romper", async ({ page }) => {
    const id = uniqueId();
    const email = `vendedor2-${id}@example.com`;
    const password = "Password123";

    await loginAsAdmin(page);
    await page.getByRole("link", { name: "Usuarios" }).click();
    await page.getByRole("button", { name: "Nuevo usuario" }).click();
    await page.fill("#firstName", "Vendedor");
    await page.fill("#lastName", id);
    await page.fill("#email", email);
    await page.fill("#password", password);
    await page.getByRole("dialog").getByRole("combobox").click();
    await page.getByRole("option", { name: "Vendedor" }).click();
    await page.getByRole("button", { name: "Crear usuario" }).click();
    await expect(page.getByText(email)).toBeVisible();

    await page.getByText("Admin Demo").click();
    await page.getByText("Cerrar sesión").click();

    await login(page, { tenantSlug: DEMO_TENANT_SLUG, email, password });
    await page.waitForURL("/");

    await page.goto("/users");
    await expect(page.getByText(/No tenés permisos/i)).toBeVisible();
  });
});
