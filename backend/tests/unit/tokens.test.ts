import { describe, expect, it } from "vitest";
import {
  addDuration,
  generateSecureToken,
  hashToken,
  signAccessToken,
  verifyAccessToken,
} from "../../src/common/utils/tokens";

describe("tokens", () => {
  it("firma y verifica un access token, preservando el payload", () => {
    const payload = { sub: "user-1", tenantId: "tenant-1", roleId: "role-1", permissions: ["sales.orders.view"] };
    const token = signAccessToken(payload);
    const decoded = verifyAccessToken(token);

    expect(decoded.sub).toBe(payload.sub);
    expect(decoded.tenantId).toBe(payload.tenantId);
    expect(decoded.permissions).toEqual(payload.permissions);
  });

  it("rechaza tokens manipulados", () => {
    const token = signAccessToken({ sub: "user-1", tenantId: "t1", roleId: "r1", permissions: [] });
    const tampered = token.slice(0, -2) + "xx";
    expect(() => verifyAccessToken(tampered)).toThrow();
  });

  it("genera tokens opacos únicos de longitud fija", () => {
    const a = generateSecureToken();
    const b = generateSecureToken();
    expect(a).not.toBe(b);
    expect(a).toHaveLength(80); // 40 bytes en hex
  });

  it("hashea de forma determinística (mismo input -> mismo hash)", () => {
    const raw = generateSecureToken();
    expect(hashToken(raw)).toBe(hashToken(raw));
    expect(hashToken(raw)).not.toBe(raw);
  });

  it("hashToken produce salidas distintas para inputs distintos", () => {
    expect(hashToken("a")).not.toBe(hashToken("b"));
  });

  it("addDuration suma minutos, horas y días correctamente", () => {
    const base = new Date("2026-01-01T00:00:00.000Z");
    expect(addDuration(base, "15m").toISOString()).toBe("2026-01-01T00:15:00.000Z");
    expect(addDuration(base, "1h").toISOString()).toBe("2026-01-01T01:00:00.000Z");
    expect(addDuration(base, "1d").toISOString()).toBe("2026-01-02T00:00:00.000Z");
  });

  it("addDuration rechaza formatos inválidos", () => {
    expect(() => addDuration(new Date(), "abc")).toThrow();
  });
});
