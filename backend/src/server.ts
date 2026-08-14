import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { ensurePermissionsSeeded } from "./modules/auth/auth.service";

async function main() {
  await ensurePermissionsSeeded();

  const app = createApp();

  const server = app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`API escuchando en http://localhost:${env.PORT} (${env.NODE_ENV})`);
    // eslint-disable-next-line no-console
    console.log(`Docs Swagger en http://localhost:${env.PORT}/api/docs`);
  });

  const shutdown = async (signal: string) => {
    // eslint-disable-next-line no-console
    console.log(`Recibido ${signal}, cerrando servidor...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Error fatal al iniciar el servidor:", err);
  process.exit(1);
});
