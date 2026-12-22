import { Inject, Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import { loadEnv } from "../../../shared/config/env.js";
import { DomainError } from "../../../shared/errors/domain-error.js";
import type { AuthenticatedRequest } from "../../../shared/security/actor.decorator.js";
import { TotpService } from "../../../shared/security/totp.service.js";
import { isMfaRequiredForRole } from "../domain/session.policy.js";
import { AuthRepository } from "../infrastructure/auth.repository.js";

/**
 * Verifies HttpOnly DB-backed session cookie via narrow `ally_auth_svc` role
 * and attaches `SessionActor` for downstream `PolicyEngine` checks.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly env = loadEnv();

  constructor(
    @Inject(AuthRepository) private readonly authRepo: AuthRepository,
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
    const session = await this.authRepo.findActiveSessionByTokenHash(tokenHash);
    if (!session || session.userStatus !== "active" || session.expiresAtUtc.getTime() <= Date.now()) {
      throw new DomainError({
        code: ERROR_CODES.ERR_AUTH_SESSION_REVOKED,
        status: 401,
        title: "Session Invalid",
        message: "Your session has expired or been revoked. Please sign in again."
      });
    }

    await this.authRepo.touchSession(session.sessionId);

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
      mfaRequired: isMfaRequiredForRole(session.activeRole)
    };
    return true;
  }
}
