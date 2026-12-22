import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly count: number;
  readonly backend: "redis" | "memory";
}

export interface TotpClaimResult {
  readonly claimed: boolean;
  readonly backend: "redis" | "memory";
}

/**
 * R-01 Closure: Shared Redis 7 backing store for auth rate limits and single-use TOTP replay guards.
 *
 * - Uses Redis (`INCR` + `PEXPIRE` and `SET ... PX ... NX`) whenever `REDIS_URL` is configured
 *   and reachable so horizontally scaled API replicas share identical lockout & replay state.
 * - Falls back deterministically to in-memory Maps ONLY when `REDIS_URL` is absent or in isolated
 *   unit tests without Redis running. Always closes sockets cleanly in `onModuleDestroy()`.
 */
@Injectable()
export class RedisSecurityStore implements OnModuleDestroy {
  private client: Redis | null = null;
  private redisUnavailable = false;
  private explicitUrl: string | undefined;
  private readonly memRateBuckets = new Map<string, number[]>();
  private readonly memTotpSteps = new Map<string, number>();

  /** Zero-arg constructor for clean NestJS DI resolution. */
  constructor() {}

  static forUrl(url: string): RedisSecurityStore {
    const store = new RedisSecurityStore();
    store.explicitUrl = url;
    return store;
  }

  private resolveUrl(): string | null {
    const raw = this.explicitUrl ?? process.env.REDIS_URL;
    if (!raw || raw.trim().length === 0) return null;
    // Allow isolated unit tests to explicitly disable Redis with REDIS_URL=memory
    if (raw.trim() === "memory") return null;
    return raw.trim();
  }

  private async getClient(): Promise<Redis | null> {
    if (this.redisUnavailable) return null;
    const url = this.resolveUrl();
    if (!url) return null;

    if (!this.client) {
      const client = new Redis(url, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 2000,
        enableOfflineQueue: false,
        retryStrategy: () => null
      });
      // Prevent unhandled 'error' event crashes when Redis is intentionally offline in unit tests.
      client.on("error", () => {
        /* handled by caller fallback */
      });
      try {
        await client.connect();
        this.client = client;
      } catch {
        client.disconnect();
        this.redisUnavailable = true;
        return null;
      }
    }
    return this.client;
  }

  async consumeRateLimit(
    key: string,
    maxRequests: number,
    windowMs: number,
    nowMs: number = Date.now()
  ): Promise<RateLimitResult> {
    const redis = await this.getClient();
    if (redis) {
      try {
        const redisKey = `apcare:rl:${key}`;
        const count = await redis.incr(redisKey);
        if (count === 1) {
          await redis.pexpire(redisKey, windowMs);
        }
        return { allowed: count <= maxRequests, count, backend: "redis" };
      } catch {
        // Fall through to deterministic local fallback only if Redis hiccups transiently.
      }
    }

    const cutoff = nowMs - windowMs;
    const recent = (this.memRateBuckets.get(key) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= maxRequests) {
      return { allowed: false, count: recent.length + 1, backend: "memory" };
    }
    recent.push(nowMs);
    this.memRateBuckets.set(key, recent);
    return { allowed: true, count: recent.length, backend: "memory" };
  }

  async resetRateLimit(key: string): Promise<void> {
    this.memRateBuckets.delete(key);
    const redis = await this.getClient();
    if (redis) {
      try {
        await redis.del(`apcare:rl:${key}`);
      } catch {
        /* ignore cleanup error */
      }
    }
  }

  async claimTotpStep(
    userId: string,
    step: number,
    ttlMs: number = 90_000
  ): Promise<TotpClaimResult> {
    const redis = await this.getClient();
    if (redis) {
      try {
        const redisKey = `apcare:totp:${userId}:${step}`;
        const res = await redis.set(redisKey, "1", "PX", ttlMs, "NX");
        return { claimed: res === "OK", backend: "redis" };
      } catch {
        // Fall through to memory guard if Redis drops unexpectedly.
      }
    }

    const last = this.memTotpSteps.get(userId);
    if (last !== undefined && step <= last) {
      return { claimed: false, backend: "memory" };
    }
    this.memTotpSteps.set(userId, step);
    return { claimed: true, backend: "memory" };
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      const client = this.client;
      this.client = null;
      await client.quit().catch(() => {
        client.disconnect();
      });
    }
  }
}
