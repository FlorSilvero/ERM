import { create } from "zustand";

export interface AuthUser {
  id: string;
  tenantId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: { id: string; name: string };
  permissions: string[];
}

export interface AuthTenant {
  id: string;
  name: string;
  slug: string;
  currency?: string;
  logoUrl?: string | null;
}

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  tenant: AuthTenant | null;
  /** Resolved once the initial silent-refresh attempt on app boot has finished. */
  hydrated: boolean;
  setSession: (data: { accessToken: string; user: AuthUser; tenant?: AuthTenant | null }) => void;
  setHydrated: () => void;
  clear: () => void;
  hasPermission: (code: string) => boolean;
}

const LAST_TENANT_SLUG_KEY = "erp:last-tenant-slug";

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  user: null,
  tenant: null,
  hydrated: false,
  setSession: ({ accessToken, user, tenant }) => {
    set((state) => ({
      accessToken,
      user,
      tenant: tenant ?? state.tenant,
    }));
    const slug = tenant?.slug ?? get().tenant?.slug;
    if (slug) localStorage.setItem(LAST_TENANT_SLUG_KEY, slug);
  },
  setHydrated: () => set({ hydrated: true }),
  clear: () => set({ accessToken: null, user: null, tenant: null }),
  hasPermission: (code) => get().user?.permissions.includes(code) ?? false,
}));

export function getLastTenantSlug() {
  return localStorage.getItem(LAST_TENANT_SLUG_KEY) ?? "";
}
