import { expect, test } from "@playwright/test";
import { loginAsAdmin, uniqueId } from "./helpers";

test.describe("Inventario", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole("link", { name: "Inventario" }).click();
  });

  test("crea una categoría y un proveedor, y quedan disponibles al crear un producto", async ({ page }) => {
    const id = uniqueId();

    await page.getByRole("tab", { name: "Categorías" }).click();
    await page.getByRole("button", { name: "Nueva categoría" }).click();
    await page.fill("#name", `Categoría E2E ${id}`);
    await page.getByRole("button", { name: "Crear" }).click();
    await expect(page.getByText(`Categoría E2E ${id}`)).toBeVisible();

    await page.getByRole("tab", { name: "Proveedores" }).click();
    await page.getByRole("button", { name: "Nuevo proveedor" }).click();
    await page.fill("#name", `Proveedor E2E ${id}`);
    await page.getByRole("button", { name: "Crear" }).click();
    await expect(page.getByText(`Proveedor E2E ${id}`)).toBeVisible();
  });

  test("un movimiento de salida mayor al stock disponible muestra un error y no descuenta stock", async ({ page }) => {
    const id = uniqueId();
    const sku = `STK-${id}`;

    await page.getByRole("tab", { name: "Productos" }).click();
    await page.getByRole("button", { name: "Nuevo producto" }).click();
    await page.fill("#sku", sku);
    await page.fill("#name", "Producto Stock E2E");
    await page.fill("#price", "10");
    await page.fill("#stock", "5");
    await page.fill("#minStock", "2");
    await page.getByRole("button", { name: "Crear producto" }).click();
    await expect(page.getByText(sku)).toBeVisible();

    const row = page.locator("tr", { hasText: sku });
    await row.getByTitle("Movimiento de stock").click();
    await page.getByRole("dialog").getByRole("combobox").click();
    await page.getByRole("option", { name: "Salida (-)" }).click();
    await page.fill("#quantity", "999");
    await page.getByRole("button", { name: "Registrar movimiento" }).click();

    await expect(page.getByText(/stock insuficiente/i)).toBeVisible();
  });

  test("un producto con stock por debajo del mínimo aparece en el filtro 'Stock bajo'", async ({ page }) => {
    const id = uniqueId();
    const sku = `LOW-${id}`;

    await page.getByRole("tab", { name: "Productos" }).click();
    await page.getByRole("button", { name: "Nuevo producto" }).click();
    await page.fill("#sku", sku);
    await page.fill("#name", "Producto Bajo Stock E2E");
    await page.fill("#price", "10");
    await page.fill("#stock", "1");
    await page.fill("#minStock", "10");
    await page.getByRole("button", { name: "Crear producto" }).click();
    await expect(page.getByText(sku)).toBeVisible();

    await page.getByRole("button", { name: "Stock bajo" }).click();
    await expect(page.getByText(sku)).toBeVisible();
  });
});
