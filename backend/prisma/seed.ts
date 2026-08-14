import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";
import { ensurePermissionsSeeded, createDefaultRolesForTenant } from "../src/modules/auth/auth.service";

const prisma = new PrismaClient();

async function main() {
  const tenantName = process.env.SEED_TENANT_NAME ?? "Demo Store";
  const tenantSlug = process.env.SEED_TENANT_SLUG ?? "demo";
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? "admin@demo.com").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin123!";

  console.log("Sembrando catálogo de permisos...");
  await ensurePermissionsSeeded();

  let tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
  if (tenant) {
    console.log(`El tenant "${tenantSlug}" ya existe, se reutiliza.`);
  } else {
    console.log(`Creando tenant demo "${tenantName}" (${tenantSlug})...`);
    tenant = await prisma.tenant.create({
      data: { name: tenantName, slug: tenantSlug, currency: "USD", taxRate: 21 },
    });
  }

  const existingAdminRole = await prisma.role.findUnique({
    where: { tenantId_name: { tenantId: tenant.id, name: "Administrador" } },
  });

  const roleIdByName = existingAdminRole
    ? { Administrador: existingAdminRole.id }
    : await createDefaultRolesForTenant(prisma, tenant.id);

  const existingAdmin = await prisma.user.findUnique({
    where: { tenantId_email: { tenantId: tenant.id, email: adminEmail } },
  });

  if (existingAdmin) {
    console.log(`El usuario admin "${adminEmail}" ya existe, no se recrea.`);
  } else {
    console.log(`Creando usuario administrador "${adminEmail}"...`);
    await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 12),
        firstName: "Admin",
        lastName: "Demo",
        roleId: roleIdByName["Administrador"],
      },
    });
  }

  console.log("\nListo. Credenciales de acceso:");
  console.log(`  tenantSlug: ${tenantSlug}`);
  console.log(`  email:      ${adminEmail}`);
  console.log(`  password:   ${adminPassword}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
