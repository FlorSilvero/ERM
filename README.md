# ERP SaaS para tiendas

ERP multi-tenant (una sola base de datos y un solo despliegue sirven a muchas tiendas) pensado para vender o alquilar a distintos negocios: inventario, clientes (CRM), ventas, facturación en PDF con numeración correlativa, dashboard con KPIs y reportes exportables, y gestión de usuarios/roles con permisos granulares.

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Node.js + Express + TypeScript |
| Base de datos | PostgreSQL + Prisma ORM |
| Frontend | React + TypeScript + Vite + Tailwind CSS v4 + componentes estilo shadcn/ui |
| Auth | JWT (access token corto + refresh token opaco en cookie httpOnly), bcrypt, RBAC por permisos |
| Docs de API | OpenAPI/Swagger (`/api/docs`) |
| Contenedores | Docker + docker-compose |

## Arquitectura en una página

- **Multi-tenancy**: aislamiento por fila (`tenantId` en cada tabla de negocio). Cada tienda es un `Tenant` con su propio `slug`. El login requiere `tenantSlug + email + password` (el mismo email puede existir en dos tiendas distintas sin conflicto). En producción, el tenant también puede resolverse por subdominio (`negocio1.tuerp.com`) activando `TENANT_RESOLVE_BY_SUBDOMAIN=true`.
- **RBAC por permisos, no por rol hardcodeado**: el backend nunca chequea `if(role === "Admin")`. Cada ruta exige un *permission code* (ej. `inventory.products.manage`); los roles son filas en la base (`Role` + `RolePermission`) sembradas por defecto (Administrador, Vendedor, Almacén, Contador) pero 100% editables o creables desde el panel de Usuarios → Roles y permisos, sin tocar código.
- **Facturación preparada para fiscalización futura**: `Invoice.status` incluye `FISCAL_PENDING` / `FISCAL_ISSUED`, y los campos `externalId` / `providerRef` quedan reservados para la respuesta de un proveedor fiscal (AFIP, SUNAT, DIAN, etc.) sin necesidad de migrar el modelo el día que se integre.
- **Refresh tokens opacos**: no son JWT — son un valor aleatorio del que solo se guarda el hash (SHA-256) en la base, con rotación en cada uso y revocación en logout/cambio de contraseña. El access token nunca se persiste en `localStorage` (se mantiene en memoria del store de React y se recupera al recargar la página vía `POST /auth/refresh`, que usa la cookie httpOnly).

## Estructura del repo

```
erp-saas/
├── docker-compose.yml
├── backend/
│   ├── prisma/schema.prisma      # esquema completo + migraciones
│   ├── prisma/seed.ts            # crea tienda demo + roles + admin
│   └── src/
│       ├── common/                # middlewares, errores, permisos, utils
│       └── modules/               # auth, inventory, customers, sales, invoicing, reports, users, tenants
└── frontend/
    └── src/
        ├── components/ui/         # kit de componentes estilo shadcn/ui
        ├── features/               # una carpeta por módulo (api.ts + páginas + diálogos)
        ├── layouts/                # DashboardLayout con sidebar
        └── routes/                 # router + guards de auth/permisos
```

## Puesta en marcha con Docker (recomendado)

Requisitos: Docker y Docker Compose.

```bash
cp .env.example .env        # ajustá secrets si vas a exponer esto fuera de tu máquina
docker compose up -d --build

# primera vez: aplica migraciones (ya lo hace el propio contenedor al arrancar)
# y siembra una tienda demo + usuario administrador
docker compose exec backend npm run seed
```

- Frontend: http://localhost:5173
- API: http://localhost:4000/api
- Docs Swagger: http://localhost:4000/api/docs

**Credenciales de la tienda demo** (generadas por el seed, configurables en `.env`):

| Campo | Valor |
|---|---|
| Identificador de tienda (`tenantSlug`) | `demo` |
| Email | `admin@demo.com` |
| Contraseña | `Admin123!` |

Para levantar solo la base de datos y el backend (por ejemplo si vas a correr el frontend fuera de Docker): `docker compose up -d db backend`.

## Variables de entorno

- `.env.example` (raíz): variables usadas por `docker-compose.yml` — credenciales de Postgres, secreto JWT, datos del seed.
- `backend/.env.example`: variables del backend para correrlo fuera de Docker (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `TENANT_RESOLVE_BY_SUBDOMAIN`, etc). Copiá a `backend/.env`.
- `frontend/.env.example`: `VITE_API_URL`. Copiá a `frontend/.env.local`.

**Importante para producción**: cambiá `JWT_ACCESS_SECRET`, poné `COOKIE_SECURE=true` detrás de HTTPS, y usá contraseñas fuertes para Postgres. Nunca commitees un `.env` real (ya está en `.gitignore`).

## Desarrollo local sin Docker

### Backend

```bash
cd backend
cp .env.example .env        # apuntá DATABASE_URL a tu Postgres local, o levantá solo el contenedor de db
npm install
npx prisma migrate dev      # crea las tablas
npm run seed                # tienda demo + admin
npm run dev                 # http://localhost:4000
```

Otros comandos útiles: `npm test` (Vitest), `npm run prisma:studio` (explorador visual de la base), `npm run build && npm start` (build de producción).

### Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                 # http://localhost:5173
```

## Módulos incluidos

- **Auth**: registro de tienda (auto-provisioning de roles por defecto + usuario admin), login, refresh, logout, recuperación de contraseña, bloqueo de cuenta tras intentos fallidos, rate limiting en endpoints sensibles.
- **Inventario**: productos (SKU, categoría, proveedor, precio, costo, stock), categorías, proveedores, movimientos de stock (entradas/salidas/ajustes) con historial completo y alertas de stock bajo.
- **Clientes (CRM)**: alta/edición/baja y historial de compras por cliente.
- **Ventas**: pedidos con múltiples productos, cálculo automático de subtotal/descuentos/impuestos, descuento de stock atómico, estados (pendiente → pagado → enviado, o cancelado con reposición de stock).
- **Facturación**: generación de PDF a partir de un pedido pagado/enviado, numeración correlativa por tienda (`Counter` con incremento atómico), anulación.
- **Reportes / Dashboard**: ventas del mes, productos más vendidos, ingresos vs. gastos (gráfico), alertas de stock bajo, exportación de ventas a Excel/CSV.
- **Usuarios y roles**: gestión del equipo, roles del sistema + roles custom con selección de permisos por checkbox.
- **Configuración**: datos de la empresa, moneda, impuesto, prefijos de numeración.

## Seguridad

- Contraseñas con bcrypt (12 rounds), validación de política de contraseña con Zod.
- Rate limiting en login/registro/recuperación de contraseña (`express-rate-limit`).
- Bloqueo temporal de cuenta tras 5 intentos fallidos de login.
- Validación de todos los inputs con Zod (previene inyección y datos malformados; Prisma ya parametriza las queries).
- CORS restringido al origen del frontend (o a subdominios del dominio raíz si `TENANT_RESOLVE_BY_SUBDOMAIN=true`).
- Helmet para cabeceras HTTP seguras.
- RBAC verificado en cada endpoint mediante permission codes, nunca por nombre de rol.

## Testing

```bash
cd backend && npm test
```

Cubre: cálculo de totales de pedidos (subtotal/descuento/impuesto/total, evitando errores de coma flotante), emisión/verificación de JWT, hashing de tokens y contraseñas, validación de esquemas Zod de auth.

## Notas de escalabilidad

- Cada módulo del backend (`src/modules/<nombre>`) sigue el mismo patrón (`*.schema.ts`, `*.service.ts`, `*.controller.ts`, `*.routes.ts`), así que agregar un módulo nuevo es copiar la carpeta y registrarla en `src/modules/router.ts`.
- El catálogo de permisos (`src/common/permissions.ts`) es la única fuente de verdad de qué puede hacer cada rol; agregar un permiso nuevo no rompe tiendas existentes — el `Administrador` de sistema de cada tienda se re-sincroniza automáticamente en cada arranque del servidor.
