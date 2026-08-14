import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { AppError } from "../errors/AppError";
import { asyncHandler } from "../utils/asyncHandler";

/**
 * Extracts a tenant slug from the subdomain, e.g. "negocio1.tuerp.com" -> "negocio1".
 * Returns null for the bare root domain, "www", or when subdomain resolution is disabled
 * (local/dev deployments where every tenant is served from the same host).
 */
function extractSubdomainSlug(hostname: string): string | null {
  if (!env.TENANT_RESOLVE_BY_SUBDOMAIN) return null;

  const rootParts = env.ROOT_DOMAIN.split(".");
  const hostParts = hostname.split(".");
  if (hostParts.length <= rootParts.length) return null;

  const sub = hostParts.slice(0, hostParts.length - rootParts.length).join(".");
  if (!sub || sub === "www" || sub === "api") return null;
  return sub;
}

/**
 * Resolves which store (Tenant) a request belongs to, for endpoints reached before
 * a JWT exists (login, register, forgot-password). Once authenticated, the tenant
 * is taken from the (already-verified) access token instead — see `authenticate`.
 *
 * Resolution order: subdomain (production, wildcard DNS) -> custom domain ->
 * explicit "x-tenant-slug" header / "tenantSlug" body or query field (local dev,
 * or path-based routing like tuerp.com/negocio1 handled by the frontend).
 */
export const resolveTenant = asyncHandler(async (req, _res, next) => {
  const hostname = req.hostname;
  const subdomainSlug = extractSubdomainSlug(hostname);

  const explicitSlug =
    req.header("x-tenant-slug")?.trim() ||
    (typeof req.body?.tenantSlug === "string" ? req.body.tenantSlug.trim() : "") ||
    (typeof req.query.tenantSlug === "string" ? req.query.tenantSlug.trim() : "");

  const slug = subdomainSlug || explicitSlug || undefined;

  if (!slug && !hostname) {
    throw AppError.badRequest("No se pudo determinar la tienda (tenant).");
  }

  const tenant = await prisma.tenant.findFirst({
    where: {
      isActive: true,
      OR: [...(slug ? [{ slug }] : []), { customDomain: hostname }],
    },
  });

  if (!tenant) {
    throw AppError.notFound("Tienda no encontrada o inactiva.");
  }

  req.tenant = tenant;
  next();
});
