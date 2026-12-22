import { Inject, Injectable, Optional } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import { DomainError } from "../errors/domain-error.js";
import { RedisSecurityStore } from "./redis-store.service.js";

/**
 * R-01 Closure: Distributed Redis-backed rate limiter for authentication endpoints.
 * Falls back cleanly to deterministic in-memory state when REDIS_URL is unavailable in unit tests.
 */
@Injectable()
export class RateLimitService {
  private readonly fallbackStore: RedisSecurityStore;

  constructor(@Optional() @Inject(RedisSecurityStore) store?: RedisSecurityStore) {
    this.fallbackStore = store ?? RedisSecurityStore.forUrl("memory");
  }

  async consume(
    key: string,
    maxRequests: number,
    windowMs: number,
    nowMs: number = Date.now()
  ): Promise<void> {
    const result = await this.fallbackStore.consumeRateLimit(key, maxRequests, windowMs, nowMs);
    if (!result.allowed) {
      throw new DomainError({
        code: ERROR_CODES.ERR_AUTH_ACCOUNT_LOCKED,
        status: 429,
        title: "Too Many Requests",
        message: "Too many failed attempts. Please wait before trying again.",
        retryable: true
      });
    }
  }

  async reset(key: string): Promise<void> {
    await this.fallbackStore.resetRateLimit(key);
  }
}
