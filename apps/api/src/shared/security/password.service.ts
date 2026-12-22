import { hash, verify } from "@node-rs/argon2";

/**
 * Argon2id password hashing using prebuilt N-API binary (@node-rs/argon2).
 * OWASP recommended memory-hard parameters (m=19456 KiB, t=2, p=1).
 */
export class PasswordService {
  private readonly options = {
    algorithm: 2 as const, // Argon2id
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1
  };

  async hashPassword(plaintext: string): Promise<string> {
    if (plaintext.length < 12) {
      throw new Error("Password must be at least 12 characters.");
    }
    return hash(plaintext, this.options);
  }

  async verifyPassword(passwordHash: string, plaintext: string): Promise<boolean> {
    try {
      return await verify(passwordHash, plaintext);
    } catch {
      return false;
    }
  }
}
