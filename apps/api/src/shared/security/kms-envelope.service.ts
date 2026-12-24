import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { loadEnv } from "../config/env.js";

const ENVELOPE_PREFIX = "enc:v1:";
const SYNTHETIC_PREFIX = "synthetic:";

interface KmsConfigOverride {
  readonly primaryKey: string;
  readonly keyId: string;
  readonly prevKey?: string | undefined;
  readonly appEnv?: string | undefined;
}

function deriveAesKey(rawKey: string): Buffer {
  return createHash("sha256").update(rawKey, "utf8").digest();
}

/**
 * R-02 Closure: AES-256-GCM envelope encryption for stored TOTP secrets.
 * Format: `enc:v1:<keyId>:<ivB64>:<tagB64>:<cipherB64>` with `<keyId>` bound as GCM AAD.
 *
 * - Supports zero-downtime key rotation via `MFA_ENCRYPTION_KEY_PREV`.
 * - Strictly refuses plaintext `synthetic:` markers whenever `APP_ENV === "production"`.
 * - Zero-arg constructor for clean NestJS DI; use `KmsEnvelopeService.withKeys(...)` in tests.
 */
@Injectable()
export class KmsEnvelopeService {
  private override: KmsConfigOverride | null = null;

  constructor() {}

  static withKeys(
    primaryKey: string,
    keyId = "k1",
    prevKey?: string,
    appEnv?: string
  ): KmsEnvelopeService {
    const svc = new KmsEnvelopeService();
    svc.override = { primaryKey, keyId, prevKey, appEnv };
    return svc;
  }

  private getConfig(): {
    primaryKey: string;
    keyId: string;
    prevKey?: string | undefined;
    appEnv: string;
  } {
    if (this.override) {
      return {
        primaryKey: this.override.primaryKey,
        keyId: this.override.keyId,
        prevKey: this.override.prevKey,
        appEnv: this.override.appEnv ?? process.env.APP_ENV ?? "test"
      };
    }
    const env = loadEnv();
    return {
      primaryKey: env.MFA_ENCRYPTION_KEY,
      keyId: env.MFA_ENCRYPTION_KEY_ID,
      prevKey: env.MFA_ENCRYPTION_KEY_PREV,
      appEnv: env.APP_ENV
    };
  }

  encryptSecret(plaintext: string): string {
    const cfg = this.getConfig();
    const key = deriveAesKey(cfg.primaryKey);
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from(cfg.keyId, "utf8"));
    const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${ENVELOPE_PREFIX}${cfg.keyId}:${iv.toString("base64url")}:${tag.toString("base64url")}:${ciphertext.toString("base64url")}`;
  }

  private tryDecryptWithKey(
    rawKey: string,
    keyId: string,
    ivB64: string,
    tagB64: string,
    cipherB64: string
  ): string | null {
    try {
      const iv = Buffer.from(ivB64, "base64url");
      const tag = Buffer.from(tagB64, "base64url");
      const ciphertext = Buffer.from(cipherB64, "base64url");
      if (iv.length !== 12 || tag.length !== 16) return null;
      const decipher = createDecipheriv("aes-256-gcm", deriveAesKey(rawKey), iv);
      decipher.setAAD(Buffer.from(keyId, "utf8"));
      decipher.setAuthTag(tag);
      const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return plain.toString("utf8");
    } catch {
      return null;
    }
  }

  decryptSecret(ref: string | null | undefined): string | null {
    if (!ref) return null;
    const cfg = this.getConfig();

    if (ref.startsWith(ENVELOPE_PREFIX)) {
      const parts = ref.slice(ENVELOPE_PREFIX.length).split(":");
      if (parts.length !== 4) return null;
      const [keyId, ivB64, tagB64, cipherB64] = parts;
      if (!keyId || !ivB64 || !tagB64 || !cipherB64) return null;

      const primaryAttempt = this.tryDecryptWithKey(cfg.primaryKey, keyId, ivB64, tagB64, cipherB64);
      if (primaryAttempt !== null) return primaryAttempt;

      if (cfg.prevKey) {
        return this.tryDecryptWithKey(cfg.prevKey, keyId, ivB64, tagB64, cipherB64);
      }
      return null;
    }

    if (ref.startsWith(SYNTHETIC_PREFIX)) {
      if (cfg.appEnv === "production") return null;
      return ref.slice(SYNTHETIC_PREFIX.length);
    }

    // Reject unencrypted raw secrets in production.
    if (cfg.appEnv === "production") return null;
    return ref;
  }
}
