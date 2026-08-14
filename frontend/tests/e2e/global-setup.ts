import { execSync } from "node:child_process";
import path from "node:path";

const BACKEND_HEALTH_URL = "http://localhost:4000/health";
const BACKEND_DIR = path.resolve(import.meta.dirname, "../../../backend");

async function waitForBackend(retries = 10, delayMs = 1500) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(BACKEND_HEALTH_URL);
      if (res.ok) return;
    } catch {
      // backend not reachable yet, retry
    }
    await new Promise((r) => setTimeout(r, delayMs));
  }
  throw new Error(
    `El backend no respondió en ${BACKEND_HEALTH_URL} tras ${retries} intentos.\n` +
      "Los tests E2E necesitan la API + base de datos corriendo. Levantalas con:\n" +
      "  docker compose up -d db backend\n" +
      "(desde la raíz del repo) antes de correr `npm run test:e2e`.",
  );
}

export default async function globalSetup() {
  await waitForBackend();

  // Idempotent: only creates the demo tenant/admin/roles if they don't exist yet,
  // so it's safe to run before every E2E suite without resetting real data.
  execSync("npm run seed", { cwd: BACKEND_DIR, stdio: "inherit" });
}
