import { timingSafeEqual } from "node:crypto";
import { Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import type { FastifyRequest } from "fastify";
import { loadEnv } from "../config/env.js";
import { forbiddenError } from "../errors/domain-error.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Double-submit CSRF cookie + Origin verification guard for cookie-authenticated
 * mutating endpoints (P0 web auth & admin mutation hardening).
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  private readonly env = loadEnv();

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<
      FastifyRequest & { cookies?: Record<string, string | undefined> }
    >();
    const method = req.method.toUpperCase();
    if (!MUTATING_METHODS.has(method)) {
      return true;
    }

    const origin = req.headers.origin;
    if (typeof origin === "string" && origin.length > 0 && origin !== this.env.WEB_ORIGIN) {
      throw forbiddenError(ERROR_CODES.ERR_ACCESS_DENIED, "Cross-origin state-changing request rejected.");
    }

    const csrfCookie = req.cookies?.[this.env.CSRF_COOKIE_NAME];
    const csrfHeader = req.headers["x-csrf-token"];

    if (typeof csrfCookie !== "string" || typeof csrfHeader !== "string" || csrfCookie.length < 16) {
      throw forbiddenError(ERROR_CODES.ERR_ACCESS_DENIED, "Invalid or missing CSRF token.");
    }

    const a = Buffer.from(csrfCookie, "utf8");
    const b = Buffer.from(csrfHeader, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw forbiddenError(ERROR_CODES.ERR_ACCESS_DENIED, "Invalid or missing CSRF token.");
    }
    return true;
  }
}
