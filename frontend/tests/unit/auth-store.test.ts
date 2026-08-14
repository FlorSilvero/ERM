import { beforeEach, describe, expect, it } from "vitest";
import { getLastTenantSlug, useAuthStore } from "@/store/auth.store";

const user = {
  id: "u1",
  tenantId: "t1",
  email: "a@a.com",
  firstName: "Ana",
  lastName: "Perez",
  role: { id: "r1", name: "Administrador" },
  permissions: ["inventory.products.view", "sales.orders.create"],
};

const tenant = { id: "t1", name: "Mi Tienda", slug: "mi-tienda", currency: "USD" };

describe("auth.store", () => {
  beforeEach(() => {
    useAuthStore.setState({ accessToken: null, user: null, tenant: null, hydrated: false });
    localStorage.clear();
  });

  it("arranca sin sesión", () => {
    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.user).toBeNull();
  });

  it("setSession guarda el token, el usuario y el tenant", () => {
    useAuthStore.getState().setSession({ accessToken: "abc123", user, tenant });
    const state = useAuthStore.getState();
    expect(state.accessToken).toBe("abc123");
    expect(state.user?.email).toBe("a@a.com");
    expect(state.tenant?.slug).toBe("mi-tienda");
  });

  it("setSession persiste el último tenantSlug usado en localStorage", () => {
    useAuthStore.getState().setSession({ accessToken: "abc123", user, tenant });
    expect(getLastTenantSlug()).toBe("mi-tienda");
  });

  it("setSession sin tenant nuevo conserva el tenant ya guardado", () => {
    useAuthStore.getState().setSession({ accessToken: "abc123", user, tenant });
    useAuthStore.getState().setSession({ accessToken: "def456", user });
    expect(useAuthStore.getState().tenant?.slug).toBe("mi-tienda");
  });

  it("hasPermission refleja los permisos del usuario logueado", () => {
    useAuthStore.getState().setSession({ accessToken: "abc123", user, tenant });
    expect(useAuthStore.getState().hasPermission("inventory.products.view")).toBe(true);
    expect(useAuthStore.getState().hasPermission("users.manage")).toBe(false);
  });

  it("hasPermission es false sin sesión iniciada", () => {
    expect(useAuthStore.getState().hasPermission("inventory.products.view")).toBe(false);
  });

  it("clear elimina el token, el usuario y el tenant", () => {
    useAuthStore.getState().setSession({ accessToken: "abc123", user, tenant });
    useAuthStore.getState().clear();
    const state = useAuthStore.getState();
    expect(state.accessToken).toBeNull();
    expect(state.user).toBeNull();
    expect(state.tenant).toBeNull();
  });
});
