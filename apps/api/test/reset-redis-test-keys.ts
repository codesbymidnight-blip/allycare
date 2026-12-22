import { Redis } from "ioredis";

/**
 * Test-only helper: clears AP Care auth rate-limit & TOTP replay keys from Redis
 * in `beforeAll` so each integration suite runs deterministically against live Redis
 * without cross-file contamination. Production security code is never weakened.
 */
export async function resetTestRedisSecurityKeys(): Promise<void> {
  const url = process.env.REDIS_URL;
  if (!url || url === "memory") return;
  const redis = new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    enableOfflineQueue: false
  });
  redis.on("error", () => undefined);
  try {
    await redis.connect();
    const keys = await redis.keys("apcare:*");
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } finally {
    await redis.quit().catch(() => redis.disconnect());
  }
}
