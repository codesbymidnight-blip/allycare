import { Inject, Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import { ERROR_CODES, ROLE_POLICY_METADATA } from "@ap-care/shared";
import { loadEnv } from "../config/env.js";
import { DomainError } from "../errors/domain-error.js";
import type { AuthenticatedRequest } from "./actor.decorator.js";
import { SESSION_VALIDATOR_TOKEN, type SessionValidatorPort } from "./session-validator.port.js";
import { TotpService } from "./totp.service.js";

/**
 * Shared cookie-session authentication guard decoupled via `SESSION_VALIDATOR_TOKEN`
 * so M02–M12 never import directly from M01 (fixes architecture discrepancy D-02).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly env = loadEnv();

  constructor(
    @Inject(SESSION_VALIDATOR_TOKEN) private readonly sessionValidator: SessionValidatorPort,
    @Inject(TotpService) private readonly totpSvc: TotpService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<
      AuthenticatedRequest & { cookies?: Record<string, string | undefined> }
    >();
    const rawToken = req.cookies?.[this.env.SESSION_COOKIE_NAME];
    if (!rawToken || rawToken.length < 20) {
      throw new DomainError({
        code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
        status: 401,
        title: "Authentication Required",
        message: "Please sign in to continue."
      });
    }

    const tokenHash = this.totpSvc.hashToken(rawToken);
    const session = await this.sessionValidator.findActiveSessionByTokenHash(tokenHash);
    if (!session || session.userStatus !== "active" || session.expiresAtUtc.getTime() <= Date.now()) {
      throw new DomainError({
        code: ERROR_CODES.ERR_AUTH_SESSION_REVOKED,
        status: 401,
        title: "Session Invalid",
        message: "Your session has expired or been revoked. Please sign in again."
      });
    }

    await this.sessionValidator.touchSession(session.sessionId);

    req.actor = {
      userId: session.userId,
      role: session.activeRole,
      activeTenantId: session.activeTenantId,
      providerLabId: session.providerLabId,
      mfaVerified: Boolean(session.mfaVerifiedAtUtc)
    };
    req.sessionMeta = {
      sessionId: session.sessionId,
      tokenHash,
      activeMembershipId: session.activeMembershipId,
      mfaRequired: ROLE_POLICY_METADATA[session.activeRole].mfaRequired
    };
    return true;
  }
}
