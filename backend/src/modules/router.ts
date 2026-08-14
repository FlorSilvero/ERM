import { Router } from "express";
import { authRouter } from "./auth/auth.routes";
import { inventoryRouter } from "./inventory/inventory.routes";
import { customersRouter } from "./customers/customers.routes";
import { salesRouter } from "./sales/sales.routes";
import { invoicingRouter } from "./invoicing/invoicing.routes";
import { reportsRouter } from "./reports/reports.routes";
import { usersRouter } from "./users/users.routes";
import { tenantsRouter } from "./tenants/tenants.routes";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/inventory", inventoryRouter);
apiRouter.use("/customers", customersRouter);
apiRouter.use("/sales", salesRouter);
apiRouter.use("/invoicing", invoicingRouter);
apiRouter.use("/reports", reportsRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/settings", tenantsRouter);
