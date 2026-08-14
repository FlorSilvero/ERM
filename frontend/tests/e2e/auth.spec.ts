import { expect, test } from "@playwright/test";
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD, DEMO_TENANT_SLUG, login, loginAsAdmin } from "./helpers";

test.describe("Autenticación", () => {
  test("muestra errores de validación con el formulario vacío", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.getByText(/ingresá el identificador/i)).toBeVisible();
  });

  test("rechaza credenciales inválidas con un toast de error", async ({ page }) => {
    await login(page, { tenantSlug: DEMO_TENANT_SLUG, email: DEMO_ADMIN_EMAIL, password: "password-incorrecta" });
    await expect(page.getByText(/no se pudo iniciar sesión/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("rechaza un tenantSlug inexistente", async ({ page }) => {
    await login(page, { tenantSlug: "tienda-que-no-existe", email: DEMO_ADMIN_EMAIL, password: DEMO_ADMIN_PASSWORD });
    await expect(page.getByText(/no se pudo iniciar sesión/i)).toBeVisible();
  });

  test("hace login y muestra el dashboard con el nombre de la tienda en el sidebar", async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("Demo Store")).toBeVisible();
  });

  test("mantiene la sesión al recargar la página (refresh token en cookie httpOnly)", async ({ page }) => {
    await loginAsAdmin(page);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page).not.toHaveURL(/\/login/);
  });

  test("logout redirige al login y protege las rutas de nuevo", async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByText("Admin Demo").click();
    await page.getByText("Cerrar sesión").click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
  });
});
