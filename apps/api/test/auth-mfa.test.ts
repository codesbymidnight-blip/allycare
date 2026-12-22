import { describe, expect, it } from "vitest";
import { PasswordService } from "../src/shared/security/password.service.js";
import { TotpService } from "../src/shared/security/totp.service.js";

describe("PasswordService (Argon2id) & TotpService (RFC 6238)", () => {
  it("hashes and verifies strong passwords using Argon2id", async () => {
    const svc = new PasswordService();
    const hash = await svc.hashPassword("SyntheticPassphrase!2026");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await svc.verifyPassword(hash, "SyntheticPassphrase!2026")).toBe(true);
    expect(await svc.verifyPassword(hash, "WrongPassphrase!2026")).toBe(false);
    await expect(svc.hashPassword("short")).rejects.toThrow();
  });

  it("generates and verifies 6-digit TOTP codes and hashed recovery codes", () => {
    const totp = new TotpService();
    const secret = totp.generateSecret();
    const now = Date.UTC(2026, 11, 22, 0, 0, 0);
    const code = totp.generateCode(secret, now);

    expect(code).toMatch(/^\d{6}$/);
    expect(totp.verifyCode(secret, code, now)).toBe(true);
    expect(totp.verifyCode(secret, code, now + 25_000)).toBe(true);
    expect(totp.verifyCode(secret, "000000", now)).toBe(code === "000000");

    const recovery = totp.generateRecoveryCodes(8);
    expect(recovery).toHaveLength(8);
    expect(recovery[0]?.plain).toMatch(/^[0-9A-F]{5}-[0-9A-F]{5}$/);
    expect(recovery[0]?.hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
