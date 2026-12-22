import { ERROR_CODES } from "@ap-care/shared";
import { DomainError } from "../errors/domain-error.js";

/**
 * Sliding-window in-memory rate limiter for auth endpoints (Phase 1b baseline).
 * Note: Replace backing store with Redis INCR/EXPIRE before multi-replica prod deployment.
 */
export class RateLimitService {
  private readonly buckets = new Map<string, number[]>();

  consume(key: string, maxRequests: number, windowMs: number, nowMs: number = Date.now()): void {
    const cutoff = nowMs - windowMs;
    const recent = (this.buckets.get(key) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= maxRequests) {
      throw new DomainError({
        code: ERROR_CODES.ERR_AUTH_ACCOUNT_LOCKED,
        status: 429,
        title: "Too Many Requests",
        message: "Too many failed attempts. Please wait before trying again.",
        retryable: true
      });
    }
    recent.push(nowMs);
    this.buckets.set(key, recent);
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}
