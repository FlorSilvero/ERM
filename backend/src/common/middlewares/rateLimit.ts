import rateLimit from "express-rate-limit";

/** Strict limiter for brute-force-prone endpoints: login, register, password reset. */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "TOO_MANY_REQUESTS", message: "Demasiados intentos. Probá de nuevo en unos minutos." } },
});

/** General API limiter as a baseline safety net. */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "TOO_MANY_REQUESTS", message: "Demasiadas solicitudes." } },
});
