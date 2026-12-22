import type { RoleCode } from "@ap-care/shared";

export const SESSION_VALIDATOR_TOKEN = Symbol("SESSION_VALIDATOR");

export interface ValidatedSessionRecord {
  readonly sessionId: string;
  readonly userId: string;
  readonly userStatus: string;
  readonly activeMembershipId: string | null;
  readonly activeTenantId: string | null;
  readonly activeRole: RoleCode;
  readonly providerLabId: string | null;
  readonly mfaVerifiedAtUtc: Date | null;
  readonly expiresAtUtc: Date;
}

/**
 * Shared security port decoupling `AuthGuard` from `M01` internals (fixes D-02).
 */
export interface SessionValidatorPort {
  findActiveSessionByTokenHash(tokenHash: string): Promise<ValidatedSessionRecord | null>;
  touchSession(sessionId: string): Promise<void>;
}
