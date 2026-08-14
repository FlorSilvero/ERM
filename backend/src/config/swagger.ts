import swaggerJsdoc from "swagger-jsdoc";
import { env } from "./env";

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "ERP SaaS API",
      version: "1.0.0",
      description:
        "API REST del ERP multi-tenant para tiendas. Cada tienda (tenant) se identifica por subdominio o por el header/campo `tenantSlug` en las rutas públicas de auth. Las rutas protegidas usan el tenant embebido en el access token.",
    },
    servers: [{ url: `${env.APP_BASE_URL}/api` }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis:
    env.NODE_ENV === "production" ? ["./dist/modules/**/*.routes.js"] : ["./src/modules/**/*.routes.ts"],
});
