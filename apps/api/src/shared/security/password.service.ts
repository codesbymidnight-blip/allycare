import { hash, verify } from "@node-rs/argon2";

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;

/**
 * Precomputed valid Argon2id hash used for constant-time verification when an
 * email is unknown (prevents login timing oracle / user enumeration).
 */
const DUMMY_PASSWORD_PLACEHOLDER = "ApCare-Timing-Dummy-Never-Matches-Real-Account-2026!";

/**
 * Argon2id password hashing using prebuilt N-API binary (@node-rs/argon2).
 * OWASP recommended memory-hard parameters (m=19456 KiB, t=2, p=1).
 * Bounded at MAX_PASSWORD_LENGTH=128 to prevent memory/CPU DoS (F-08).
 */
export class PasswordService {
  private readonly options = {
    algorithm: 2 as const, // Argon2id
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1
  };
  private dummyHashPromise: Promise<string> | null = null;

  async hashPassword(plaintext: string): Promise<string> {
    if (plaintext.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if (plaintext.length > MAX_PASSWORD_LENGTH) {
      throw new Error(`Password must not exceed ${MAX_PASSWORD_LENGTH} characters.`);
    }
    return hash(plaintext, this.options);
  }

  async verifyPassword(passwordHash: string, plaintext: string): Promise<boolean> {
    if (plaintext.length === 0 || plaintext.length > MAX_PASSWORD_LENGTH) {
      return false;
    }
    try {
      return await verify(passwordHash, plaintext);
    } catch {
      return false;
    }
  }

  async burnDummyVerify(plaintext: string): Promise<void> {
    if (!this.dummyHashPromise) {
      this.dummyHashPromise = hash(DUMMY_PASSWORD_PLACEHOLDER, this.options);
    }
    const dummyHash = await this.dummyHashPromise;
    await this.verifyPassword(dummyHash, plaintext.slice(0, MAX_PASSWORD_LENGTH));
  }
}
