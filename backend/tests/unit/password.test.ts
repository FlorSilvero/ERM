import bcrypt from "bcrypt";
import { describe, expect, it } from "vitest";

describe("password hashing (bcrypt)", () => {
  it("hashea la contraseña y permite verificarla con compare", async () => {
    const hash = await bcrypt.hash("Sup3rSecret!", 12);
    expect(hash).not.toBe("Sup3rSecret!");
    await expect(bcrypt.compare("Sup3rSecret!", hash)).resolves.toBe(true);
    await expect(bcrypt.compare("wrong-password", hash)).resolves.toBe(false);
  });

  it("nunca produce el mismo hash dos veces para la misma contraseña (salt aleatorio)", async () => {
    const [a, b] = await Promise.all([bcrypt.hash("same-password", 12), bcrypt.hash("same-password", 12)]);
    expect(a).not.toBe(b);
  });
});
