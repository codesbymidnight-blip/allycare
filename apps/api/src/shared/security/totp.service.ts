import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31] ?? "";
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31] ?? "";
  }
  return output;
}

function base32Decode(input: string): Buffer {
  const clean = input.replace(/=+$/, "").replace(/\s+/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) throw new Error("Invalid base32 secret character.");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/**
 * Zero-dependency RFC 6238 TOTP MFA service (SHA-1, 6 digits, 30s step).
 * Includes single-use step matching to prevent replay within the skew window (F-08).
 */
export class TotpService {
  generateSecret(): string {
    return base32Encode(randomBytes(20));
  }

  generateCode(secret: string, atMs: number = Date.now(), stepSeconds = 30): string {
    const counter = Math.floor(atMs / 1000 / stepSeconds);
    const counterBuf = Buffer.alloc(8);
    counterBuf.writeBigUInt64BE(BigInt(counter), 0);

    const hmac = createHmac("sha1", base32Decode(secret)).update(counterBuf).digest();
    const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f;
    const code =
      (((hmac[offset] ?? 0) & 0x7f) << 24) |
      (((hmac[offset + 1] ?? 0) & 0xff) << 16) |
      (((hmac[offset + 2] ?? 0) & 0xff) << 8) |
      ((hmac[offset + 3] ?? 0) & 0xff);

    return (code % 1_000_000).toString().padStart(6, "0");
  }

  verifyCodeWithStep(
    secret: string,
    submittedCode: string,
    atMs: number = Date.now(),
    windowSteps = 1,
    stepSeconds = 30
  ): { readonly valid: true; readonly matchedStep: number } | { readonly valid: false } {
    if (!/^\d{6}$/.test(submittedCode)) return { valid: false };
    const submittedBuf = Buffer.from(submittedCode, "utf8");
    const baseStep = Math.floor(atMs / 1000 / stepSeconds);

    for (let offset = -windowSteps; offset <= windowSteps; offset++) {
      const step = baseStep + offset;
      const candidate = this.generateCode(secret, step * stepSeconds * 1000, stepSeconds);
      if (timingSafeEqual(Buffer.from(candidate, "utf8"), submittedBuf)) {
        return { valid: true, matchedStep: step };
      }
    }
    return { valid: false };
  }

  verifyCode(secret: string, submittedCode: string, atMs: number = Date.now(), windowSteps = 1): boolean {
    return this.verifyCodeWithStep(secret, submittedCode, atMs, windowSteps).valid;
  }

  hashToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }

  generateRecoveryCodes(count = 8): readonly { readonly plain: string; readonly hash: string }[] {
    const list: { plain: string; hash: string }[] = [];
    for (let i = 0; i < count; i++) {
      const raw = randomBytes(5).toString("hex").toUpperCase();
      const formatted = `${raw.slice(0, 5)}-${raw.slice(5, 10)}`;
      list.push({ plain: formatted, hash: this.hashToken(formatted) });
    }
    return list;
  }
}
