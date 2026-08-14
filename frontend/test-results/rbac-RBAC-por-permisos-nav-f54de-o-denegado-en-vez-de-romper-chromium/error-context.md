# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: rbac.spec.ts >> RBAC por permisos >> navegar directo a una URL sin permiso muestra 'acceso denegado' en vez de romper
- Location: tests/e2e/rbac.spec.ts:44:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForURL: Test timeout of 30000ms exceeded.
=========================== logs ===========================
waiting for navigation to "/" until "load"
============================================================
```

# Page snapshot

```yaml
- generic [ref=e4]:
  - generic [ref=e5]:
    - heading "Ingresar a tu tienda" [level=3] [ref=e11]
    - paragraph [ref=e12]: Accedé al panel de administración de tu negocio
  - generic [ref=e13]:
    - generic [ref=e14]:
      - generic [ref=e15]:
        - generic [ref=e16]: Identificador de la tienda
        - textbox "Identificador de la tienda" [ref=e17]:
          - /placeholder: mi-tienda
          - text: demo
      - generic [ref=e18]:
        - generic [ref=e19]: Email
        - textbox "Email" [ref=e20]:
          - /placeholder: vos@tutienda.com
          - text: admin@demo.com
      - generic [ref=e21]:
        - generic [ref=e22]:
          - generic [ref=e23]: Contraseña
          - link "¿Olvidaste tu contraseña?" [ref=e24] [cursor=pointer]:
            - /url: /forgot-password
        - textbox "Contraseña" [ref=e25]:
          - /placeholder: ••••••••
          - text: Admin123!
      - button "Ingresar" [ref=e26]
    - paragraph [ref=e27]:
      - text: ¿Todavía no tenés una tienda?
      - link "Creá una cuenta" [ref=e28] [cursor=pointer]:
        - /url: /register
```

# Test source

```ts
  1  | import type { Page } from "@playwright/test";
  2  | 
  3  | export const DEMO_TENANT_SLUG = process.env.SEED_TENANT_SLUG ?? "demo";
  4  | export const DEMO_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@demo.com";
  5  | export const DEMO_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Admin123!";
  6  | 
  7  | export async function loginAsAdmin(page: Page) {
  8  |   await page.goto("/login");
  9  |   await page.fill("#tenantSlug", DEMO_TENANT_SLUG);
  10 |   await page.fill("#email", DEMO_ADMIN_EMAIL);
  11 |   await page.fill("#password", DEMO_ADMIN_PASSWORD);
  12 |   await page.getByRole("button", { name: "Ingresar" }).click();
> 13 |   await page.waitForURL("/");
     |              ^ Error: page.waitForURL: Test timeout of 30000ms exceeded.
  14 |   await page.getByText("Dashboard").first().waitFor();
  15 | }
  16 | 
  17 | export async function login(page: Page, params: { tenantSlug: string; email: string; password: string }) {
  18 |   await page.goto("/login");
  19 |   await page.fill("#tenantSlug", params.tenantSlug);
  20 |   await page.fill("#email", params.email);
  21 |   await page.fill("#password", params.password);
  22 |   await page.getByRole("button", { name: "Ingresar" }).click();
  23 | }
  24 | 
  25 | /** Short unique suffix so re-runs against a persistent DB don't collide on unique fields (SKU, email). */
  26 | export function uniqueId() {
  27 |   return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  28 | }
  29 | 
```