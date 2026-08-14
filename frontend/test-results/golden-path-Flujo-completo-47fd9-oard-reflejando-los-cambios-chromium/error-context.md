# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: golden-path.spec.ts >> Flujo completo de venta (golden path) >> producto → cliente → pedido → pago → factura, con el dashboard reflejando los cambios
- Location: tests/e2e/golden-path.spec.ts:5:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/^Ver factura INV-\d{6}$/)
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByText(/^Ver factura INV-\d{6}$/)

```

```yaml
- dialog "Pedido ORD-000001":
  - heading "Pedido ORD-000001" [level=2]
  - text: Pagado
  - paragraph: Cliente
  - paragraph: Golden E2Emsseufe5i7qj
  - paragraph: Fecha
  - paragraph: 14 de ago de 2026, 12:51 a. m.
  - paragraph: Vendedor
  - paragraph: Admin Demo
  - table:
    - rowgroup:
      - row "Producto Cant. Precio Total":
        - columnheader "Producto"
        - columnheader "Cant."
        - columnheader "Precio"
        - columnheader "Total"
    - rowgroup:
      - row "Producto E2E 3 US$ 50,00 US$ 181,50":
        - cell "Producto E2E"
        - cell "3"
        - cell "US$ 50,00"
        - cell "US$ 181,50"
  - text: Subtotal US$ 150,00 Impuestos US$ 31,50 Total US$ 181,50
  - button "Marcar como enviado"
  - button "Cancelar pedido"
  - button "Ver factura INV-000001"
  - button "Cerrar"
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { loginAsAdmin, uniqueId } from "./helpers";
  3  | 
  4  | test.describe("Flujo completo de venta (golden path)", () => {
  5  |   test("producto → cliente → pedido → pago → factura, con el dashboard reflejando los cambios", async ({ page }) => {
  6  |     const id = uniqueId();
  7  |     const sku = `E2E-${id}`;
  8  |     const customerLastName = `E2E${id}`;
  9  | 
  10 |     await loginAsAdmin(page);
  11 | 
  12 |     // --- Producto ---
  13 |     await page.getByRole("link", { name: "Inventario" }).click();
  14 |     await page.getByRole("button", { name: "Nuevo producto" }).click();
  15 |     await page.fill("#sku", sku);
  16 |     await page.fill("#name", "Producto E2E");
  17 |     await page.fill("#price", "50");
  18 |     await page.fill("#cost", "20");
  19 |     await page.fill("#stock", "100");
  20 |     await page.fill("#minStock", "5");
  21 |     await page.getByRole("button", { name: "Crear producto" }).click();
  22 |     await expect(page.getByText(sku)).toBeVisible();
  23 | 
  24 |     // --- Cliente ---
  25 |     await page.getByRole("link", { name: "Clientes" }).click();
  26 |     await page.getByRole("button", { name: "Nuevo cliente" }).click();
  27 |     await page.fill("#firstName", "Golden");
  28 |     await page.fill("#lastName", customerLastName);
  29 |     await page.fill("#email", `golden-${id}@example.com`);
  30 |     await page.getByRole("button", { name: "Crear cliente" }).click();
  31 |     await expect(page.getByText(`Golden ${customerLastName}`)).toBeVisible();
  32 | 
  33 |     // --- Pedido ---
  34 |     await page.getByRole("link", { name: "Ventas" }).click();
  35 |     await page.getByRole("button", { name: "Nuevo pedido" }).click();
  36 | 
  37 |     const dialog = page.getByRole("dialog");
  38 |     await dialog.getByRole("combobox").nth(0).click();
  39 |     await page.getByRole("option", { name: new RegExp(`Golden ${customerLastName}`) }).click();
  40 | 
  41 |     await dialog.getByRole("combobox").nth(1).click();
  42 |     await page.getByRole("option", { name: new RegExp("Producto E2E") }).click();
  43 |     await dialog.locator('input[type="number"]').first().fill("3");
  44 | 
  45 |     await page.getByRole("button", { name: "Crear pedido" }).click();
  46 |     await expect(page.getByText(/^ORD-\d{6}$/).first()).toBeVisible();
  47 | 
  48 |     // Stock was decremented atomically (100 -> 97) — open the product again to check.
  49 |     await page.getByRole("link", { name: "Inventario" }).click();
  50 |     await page.getByPlaceholder("Buscar por nombre o SKU...").fill(sku);
  51 |     await expect(page.getByText("97 unit")).toBeVisible();
  52 | 
  53 |     // --- Marcar como pagado + facturar ---
  54 |     await page.getByRole("link", { name: "Ventas" }).click();
  55 |     await page.getByText(/^ORD-\d{6}$/).first().click();
  56 | 
  57 |     await expect(page.getByText("Pendiente")).toBeVisible();
  58 |     await page.getByRole("button", { name: "Marcar como pagado" }).click();
  59 |     // Regression check: the dialog must refetch and show the NEW status live,
  60 |     // not a stale snapshot from when it was opened.
  61 |     await expect(page.getByRole("button", { name: "Marcar como enviado" })).toBeVisible();
  62 |     await expect(page.getByRole("button", { name: "Generar factura" })).toBeVisible();
  63 | 
  64 |     await page.getByRole("button", { name: "Generar factura" }).click();
> 65 |     await expect(page.getByText(/^Ver factura INV-\d{6}$/)).toBeVisible();
     |                                                             ^ Error: expect(locator).toBeVisible() failed
  66 | 
  67 |     await page.keyboard.press("Escape");
  68 | 
  69 |     // --- Facturación ---
  70 |     await page.getByRole("link", { name: "Facturación" }).click();
  71 |     await expect(page.getByText(/^INV-\d{6}$/).first()).toBeVisible();
  72 | 
  73 |     // --- Dashboard debe reflejar la venta recién hecha, sin datos en caché obsoletos ---
  74 |     await page.getByRole("link", { name: "Dashboard" }).click();
  75 |     await expect(page.getByText("Producto E2E")).toBeVisible();
  76 |     const ordersCard = page.locator("text=Pedidos del mes").locator("..");
  77 |     await expect(ordersCard).not.toContainText("0");
  78 |   });
  79 | });
  80 | 
```