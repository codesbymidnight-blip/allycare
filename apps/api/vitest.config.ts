import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Integration suites share a live PostgreSQL 16 + Redis 7 stack (including R-01 rate limits & TOTP replay keys).
    // Running files sequentially prevents cross-suite Redis rate-limit/TOTP collisions without weakening production guards.
    fileParallelism: false,
    testTimeout: 30_000
  }
});
