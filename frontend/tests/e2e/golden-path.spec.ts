import { expect, test } from "@playwright/test";
import { loginAsAdmin, uniqueId } from "./helpers";

test.describe("Flujo completo de venta (golden path)", () => {
  test("producto → cliente → pedido → pago → factura, con el dashboard reflejando los cambios", async ({ page }) => {
    const id = uniqueId();
    const sku = `E2E-${id}`;
    const customerLastName = `E2E${id}`;

    await loginAsAdmin(page);

    // --- Producto ---
    await page.getByRole("link", { name: "Inventario" }).click();
    await page.getByRole("button", { name: "Nuevo producto" }).click();
    await page.fill("#sku", sku);
    await page.fill("#name", "Producto E2E");
    await page.fill("#price", "50");
    await page.fill("#cost", "20");
    await page.fill("#stock", "100");
    await page.fill("#minStock", "5");
    await page.getByRole("button", { name: "Crear producto" }).click();
    await expect(page.getByText(sku)).toBeVisible();

    // --- Cliente ---
    await page.getByRole("link", { name: "Clientes" }).click();
    await page.getByRole("button", { name: "Nuevo cliente" }).click();
    await page.fill("#firstName", "Golden");
    await page.fill("#lastName", customerLastName);
    await page.fill("#email", `golden-${id}@example.com`);
    await page.getByRole("button", { name: "Crear cliente" }).click();
    await expect(page.getByText(`Golden ${customerLastName}`)).toBeVisible();

    // --- Pedido ---
    await page.getByRole("link", { name: "Ventas" }).click();
    await page.getByRole("button", { name: "Nuevo pedido" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox").nth(0).click();
    await page.getByRole("option", { name: new RegExp(`Golden ${customerLastName}`) }).click();

    await dialog.getByRole("combobox").nth(1).click();
    await page.getByRole("option", { name: new RegExp("Producto E2E") }).click();
    await dialog.locator('input[type="number"]').first().fill("3");

    await page.getByRole("button", { name: "Crear pedido" }).click();
    await expect(page.getByText(/^ORD-\d{6}$/).first()).toBeVisible();

    // Stock was decremented atomically (100 -> 97) — open the product again to check.
    await page.getByRole("link", { name: "Inventario" }).click();
    await page.getByPlaceholder("Buscar por nombre o SKU...").fill(sku);
    await expect(page.getByText("97 unit")).toBeVisible();

    // --- Marcar como pagado + facturar ---
    await page.getByRole("link", { name: "Ventas" }).click();
    await page.getByText(/^ORD-\d{6}$/).first().click();

    await expect(page.getByText("Pendiente")).toBeVisible();
    await page.getByRole("button", { name: "Marcar como pagado" }).click();
    // Regression check: the dialog must refetch and show the NEW status live,
    // not a stale snapshot from when it was opened.
    await expect(page.getByRole("button", { name: "Marcar como enviado" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Generar factura" })).toBeVisible();

    await page.getByRole("button", { name: "Generar factura" }).click();
    await expect(page.getByText(/^Ver factura INV-\d{6}$/)).toBeVisible();

    await page.keyboard.press("Escape");

    // --- Facturación ---
    await page.getByRole("link", { name: "Facturación" }).click();
    await expect(page.getByText(/^INV-\d{6}$/).first()).toBeVisible();

    // --- Dashboard debe reflejar la venta recién hecha, sin datos en caché obsoletos ---
    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page.getByText("Producto E2E")).toBeVisible();
    const ordersCard = page.locator("text=Pedidos del mes").locator("..");
    await expect(ordersCard).not.toContainText("0");
  });
});
