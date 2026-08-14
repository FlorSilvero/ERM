import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { swaggerSpec } from "./config/swagger";
import { apiRateLimiter } from "./common/middlewares/rateLimit";
import { errorHandler, notFoundHandler } from "./common/middlewares/errorHandler";
import { apiRouter } from "./modules/router";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(
    cors({
      origin: buildCorsOrigin(),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
  app.use(apiRateLimiter);

  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get("/api/docs.json", (_req, res) => res.json(swaggerSpec));

  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

function buildCorsOrigin() {
  if (!env.TENANT_RESOLVE_BY_SUBDOMAIN) {
    return env.FRONTEND_ORIGIN;
  }

  const rootDomain = env.ROOT_DOMAIN;
  const subdomainPattern = new RegExp(`^https?://([a-z0-9-]+\\.)?${rootDomain.replace(/\./g, "\\.")}(:\\d+)?$`);

  return (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    if (!origin || origin === env.FRONTEND_ORIGIN || subdomainPattern.test(origin)) {
      return callback(null, true);
    }
    callback(new Error("Origen no permitido por CORS"));
  };
}
