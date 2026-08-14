# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: rbac.spec.ts >> RBAC por permisos >> un Vendedor no ve acciones de gestión de proveedores ni de roles, pero sí puede vender
- Location: tests/e2e/rbac.spec.ts:5:3

# Error details

```
Error: locator.click: Error: strict mode violation: getByText('Admin Demo') resolved to 2 elements:
    1) <p class="truncate font-medium text-foreground">Admin Demo</p> aka getByRole('button', { name: 'AD Admin Demo Administrador' })
    2) <td class="px-4 py-2.5 align-middle font-medium text-foreground">Admin Demo</td> aka getByRole('cell', { name: 'Admin Demo' })

Call log:
  - waiting for getByText('Admin Demo')

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - generic [ref=e3]:
      - complementary [ref=e4]:
        - generic [ref=e11]:
          - paragraph [ref=e12]: Demo Store
          - paragraph [ref=e13]: Panel de administración
        - navigation [ref=e14]:
          - link "Dashboard" [ref=e15] [cursor=pointer]:
            - /url: /
          - link "Inventario" [ref=e21] [cursor=pointer]:
            - /url: /inventory
          - link "Clientes" [ref=e26] [cursor=pointer]:
            - /url: /customers
          - link "Ventas" [ref=e32] [cursor=pointer]:
            - /url: /sales
          - link "Facturación" [ref=e37] [cursor=pointer]:
            - /url: /invoicing
          - link "Usuarios" [ref=e41] [cursor=pointer]:
            - /url: /users
          - link "Configuración" [ref=e54] [cursor=pointer]:
            - /url: /settings
        - button "AD Admin Demo Administrador" [ref=e59]:
          - generic [ref=e60]: AD
          - generic [ref=e61]:
            - paragraph [ref=e62]: Admin Demo
            - paragraph [ref=e63]: Administrador
      - main [ref=e64]:
        - generic [ref=e65]:
          - generic [ref=e66]:
            - heading "Usuarios y roles" [level=1] [ref=e67]
            - paragraph [ref=e68]: Gestioná el equipo y los permisos por rol
          - generic [ref=e69]:
            - tablist [ref=e70]:
              - tab "Equipo" [selected] [ref=e71]
              - tab "Roles y permisos" [ref=e72]
            - tabpanel "Equipo" [ref=e73]:
              - generic [ref=e74]:
                - button "Nuevo usuario" [ref=e76]
                - table [ref=e80]:
                  - rowgroup [ref=e81]:
                    - row [ref=e82]:
                      - columnheader "Nombre" [ref=e83]
                      - columnheader "Email" [ref=e84]
                      - columnheader "Rol" [ref=e85]
                      - columnheader "Estado" [ref=e86]
                      - columnheader "Alta" [ref=e87]
                  - rowgroup [ref=e88]:
                    - row [ref=e89]:
                      - cell "Vendedor msseuxbcql6i" [ref=e90]
                      - cell "vendedor-msseuxbcql6i@example.com" [ref=e91]
                      - cell "Vendedor" [ref=e92]
                      - cell "Activo" [ref=e94]
                      - cell "14 de ago de 2026" [ref=e96]
                    - row [ref=e97]:
                      - cell "Admin Demo" [ref=e98]
                      - cell "admin@demo.com" [ref=e99]
                      - cell "Administrador" [ref=e100]
                      - cell "Activo" [ref=e102]
                      - cell "14 de ago de 2026" [ref=e104]
    - generic [ref=e106]:
      - paragraph [ref=e108]: Usuario creado
      - button [ref=e109]
  - generic [ref=e113]: "0"
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | import { DEMO_TENANT_SLUG, login, loginAsAdmin, uniqueId } from "./helpers";
  3  | 
  4  | test.describe("RBAC por permisos", () => {
  5  |   test("un Vendedor no ve acciones de gestión de proveedores ni de roles, pero sí puede vender", async ({ page }) => {
  6  |     const id = uniqueId();
  7  |     const email = `vendedor-${id}@example.com`;
  8  |     const password = "Password123";
  9  | 
  10 |     // El admin crea un usuario con rol Vendedor.
  11 |     await loginAsAdmin(page);
  12 |     await page.getByRole("link", { name: "Usuarios" }).click();
  13 |     await page.getByRole("button", { name: "Nuevo usuario" }).click();
  14 |     await page.fill("#firstName", "Vendedor");
  15 |     await page.fill("#lastName", id);
  16 |     await page.fill("#email", email);
  17 |     await page.fill("#password", password);
  18 |     await page.getByRole("dialog").getByRole("combobox").click();
  19 |     await page.getByRole("option", { name: "Vendedor" }).click();
  20 |     await page.getByRole("button", { name: "Crear usuario" }).click();
  21 |     await expect(page.getByText(email)).toBeVisible();
  22 | 
> 23 |     await page.getByText("Admin Demo").click();
     |                                        ^ Error: locator.click: Error: strict mode violation: getByText('Admin Demo') resolved to 2 elements:
  24 |     await page.getByText("Cerrar sesión").click();
  25 |     await expect(page).toHaveURL(/\/login/);
  26 | 
  27 |     // Login como el vendedor recién creado.
  28 |     await login(page, { tenantSlug: DEMO_TENANT_SLUG, email, password });
  29 |     await page.waitForURL("/");
  30 | 
  31 |     // El sidebar no debe ofrecer Usuarios (requiere users.view, que Vendedor no tiene).
  32 |     await expect(page.getByRole("link", { name: "Usuarios" })).toHaveCount(0);
  33 | 
  34 |     // Puede ver inventario (permiso de vista) pero no gestionar proveedores.
  35 |     await page.getByRole("link", { name: "Inventario" }).click();
  36 |     await page.getByRole("tab", { name: "Proveedores" }).click();
  37 |     await expect(page.getByRole("button", { name: "Nuevo proveedor" })).toHaveCount(0);
  38 | 
  39 |     // Puede crear pedidos (sales.orders.create sí está en su rol).
  40 |     await page.getByRole("link", { name: "Ventas" }).click();
  41 |     await expect(page.getByRole("button", { name: "Nuevo pedido" })).toBeVisible();
  42 |   });
  43 | 
  44 |   test("navegar directo a una URL sin permiso muestra 'acceso denegado' en vez de romper", async ({ page }) => {
  45 |     const id = uniqueId();
  46 |     const email = `vendedor2-${id}@example.com`;
  47 |     const password = "Password123";
  48 | 
  49 |     await loginAsAdmin(page);
  50 |     await page.getByRole("link", { name: "Usuarios" }).click();
  51 |     await page.getByRole("button", { name: "Nuevo usuario" }).click();
  52 |     await page.fill("#firstName", "Vendedor");
  53 |     await page.fill("#lastName", id);
  54 |     await page.fill("#email", email);
  55 |     await page.fill("#password", password);
  56 |     await page.getByRole("dialog").getByRole("combobox").click();
  57 |     await page.getByRole("option", { name: "Vendedor" }).click();
  58 |     await page.getByRole("button", { name: "Crear usuario" }).click();
  59 |     await expect(page.getByText(email)).toBeVisible();
  60 | 
  61 |     await page.getByText("Admin Demo").click();
  62 |     await page.getByText("Cerrar sesión").click();
  63 | 
  64 |     await login(page, { tenantSlug: DEMO_TENANT_SLUG, email, password });
  65 |     await page.waitForURL("/");
  66 | 
  67 |     await page.goto("/users");
  68 |     await expect(page.getByText(/No tenés permisos/i)).toBeVisible();
  69 |   });
  70 | });
  71 | 
```