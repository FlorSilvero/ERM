import type { Page } from "@playwright/test";

export const DEMO_TENANT_SLUG = process.env.SEED_TENANT_SLUG ?? "demo";
export const DEMO_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@demo.com";
export const DEMO_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Admin123!";

export async function loginAsAdmin(page: Page) {
  await page.goto("/login");
  await page.fill("#tenantSlug", DEMO_TENANT_SLUG);
  await page.fill("#email", DEMO_ADMIN_EMAIL);
  await page.fill("#password", DEMO_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.waitForURL("/");
  await page.getByText("Dashboard").first().waitFor();
}

export async function login(page: Page, params: { tenantSlug: string; email: string; password: string }) {
  await page.goto("/login");
  await page.fill("#tenantSlug", params.tenantSlug);
  await page.fill("#email", params.email);
  await page.fill("#password", params.password);
  await page.getByRole("button", { name: "Ingresar" }).click();
}

/** Short unique suffix so re-runs against a persistent DB don't collide on unique fields (SKU, email). */
export function uniqueId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
