import type { Tenant } from "@prisma/client";

export interface AuthContext {
  userId: string;
  tenantId: string;
  roleId: string;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      tenant?: Tenant;
      auth?: AuthContext;
    }
  }
}

export {};
