# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: inventory.spec.ts >> Inventario >> crea una categoría y un proveedor, y quedan disponibles al crear un producto
- Location: tests/e2e/inventory.spec.ts:10:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Proveedor E2E msseuojztj4d')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByText('Proveedor E2E msseuojztj4d')

```

```yaml
- dialog "Nuevo proveedor":
  - heading "Nuevo proveedor" [level=2]
  - text: Nombre
  - textbox "Nombre": Proveedor E2E msseuojztj4d
  - text: Persona de contacto
  - textbox "Persona de contacto"
  - text: Email
  - textbox "Email"
  - text: Teléfono
  - textbox "Teléfono"
  - button "Cancelar"
  - button "Crear"
  - button "Cerrar"
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { loginAsAdmin, uniqueId } from "./helpers";
  3  | 
  4  | test.describe("Inventario", () => {
  5  |   test.beforeEach(async ({ page }) => {
  6  |     await loginAsAdmin(page);
  7  |     await page.getByRole("link", { name: "Inventario" }).click();
  8  |   });
  9  | 
  10 |   test("crea una categoría y un proveedor, y quedan disponibles al crear un producto", async ({ page }) => {
  11 |     const id = uniqueId();
  12 | 
  13 |     await page.getByRole("tab", { name: "Categorías" }).click();
  14 |     await page.getByRole("button", { name: "Nueva categoría" }).click();
  15 |     await page.fill("#name", `Categoría E2E ${id}`);
  16 |     await page.getByRole("button", { name: "Crear" }).click();
  17 |     await expect(page.getByText(`Categoría E2E ${id}`)).toBeVisible();
  18 | 
  19 |     await page.getByRole("tab", { name: "Proveedores" }).click();
  20 |     await page.getByRole("button", { name: "Nuevo proveedor" }).click();
  21 |     await page.fill("#name", `Proveedor E2E ${id}`);
  22 |     await page.getByRole("button", { name: "Crear" }).click();
> 23 |     await expect(page.getByText(`Proveedor E2E ${id}`)).toBeVisible();
     |                                                         ^ Error: expect(locator).toBeVisible() failed
  24 |   });
  25 | 
  26 |   test("un movimiento de salida mayor al stock disponible muestra un error y no descuenta stock", async ({ page }) => {
  27 |     const id = uniqueId();
  28 |     const sku = `STK-${id}`;
  29 | 
  30 |     await page.getByRole("tab", { name: "Productos" }).click();
  31 |     await page.getByRole("button", { name: "Nuevo producto" }).click();
  32 |     await page.fill("#sku", sku);
  33 |     await page.fill("#name", "Producto Stock E2E");
  34 |     await page.fill("#price", "10");
  35 |     await page.fill("#stock", "5");
  36 |     await page.fill("#minStock", "2");
  37 |     await page.getByRole("button", { name: "Crear producto" }).click();
  38 |     await expect(page.getByText(sku)).toBeVisible();
  39 | 
  40 |     const row = page.locator("tr", { hasText: sku });
  41 |     await row.getByTitle("Movimiento de stock").click();
  42 |     await page.getByRole("dialog").getByRole("combobox").click();
  43 |     await page.getByRole("option", { name: "Salida (-)" }).click();
  44 |     await page.fill("#quantity", "999");
  45 |     await page.getByRole("button", { name: "Registrar movimiento" }).click();
  46 | 
  47 |     await expect(page.getByText(/stock insuficiente/i)).toBeVisible();
  48 |   });
  49 | 
  50 |   test("un producto con stock por debajo del mínimo aparece en el filtro 'Stock bajo'", async ({ page }) => {
  51 |     const id = uniqueId();
  52 |     const sku = `LOW-${id}`;
  53 | 
  54 |     await page.getByRole("tab", { name: "Productos" }).click();
  55 |     await page.getByRole("button", { name: "Nuevo producto" }).click();
  56 |     await page.fill("#sku", sku);
  57 |     await page.fill("#name", "Producto Bajo Stock E2E");
  58 |     await page.fill("#price", "10");
  59 |     await page.fill("#stock", "1");
  60 |     await page.fill("#minStock", "10");
  61 |     await page.getByRole("button", { name: "Crear producto" }).click();
  62 |     await expect(page.getByText(sku)).toBeVisible();
  63 | 
  64 |     await page.getByRole("button", { name: "Stock bajo" }).click();
  65 |     await expect(page.getByText(sku)).toBeVisible();
  66 |   });
  67 | });
  68 | 
```