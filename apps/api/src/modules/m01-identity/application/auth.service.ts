import { randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES, ROLE_POLICY_METADATA, type RoleCode } from "@ap-care/shared";
import { z } from "zod";
import { loadEnv } from "../../../shared/config/env.js";
import {
  DomainError,
  forbiddenError,
  notFoundAntiEnumError
} from "../../../shared/errors/domain-error.js";
import { PasswordService } from "../../../shared/security/password.service.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import { RateLimitService } from "../../../shared/security/rate-limit.service.js";
import { TotpService } from "../../../shared/security/totp.service.js";
import { canSwitchContext, computeSessionExpiry, isMfaRequiredForRole } from "../domain/session.policy.js";
import { AuthRepository } from "../infrastructure/auth.repository.js";
import { MembershipRepository } from "../infrastructure/membership.repository.js";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60_000;

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
});

const mfaVerifySchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Verification code must be 6 digits.")
});

const contextSwitchSchema = z.object({
  membershipId: z.string().uuid()
});

const grantMembershipSchema = z.object({
  targetUserId: z.string().uuid(),
  targetTenantId: z.string().uuid().nullable(),
  targetRole: z.enum([
    "STUDENT",
    "LAB_RECEPTION",
    "LAB_SCIENTIST_MLS",
    "LAB_DIRECTOR_AUTH",
    "UNI_PROG_ADMIN",
    "UNI_FINANCE_OBSERVER",
    "UNI_CLINICAL_AUTH_VIEWER",
    "OPS_SUPPORT",
    "OPS_ONBOARDING",
    "OPS_FINANCE",
    "OPS_SUPER_ADMIN",
    "QA_AUDITOR",
    "SYSTEM_WORKER"
  ]),
  providerLabId: z.string().uuid().nullable().optional()
});

const updateMembershipSchema = z.object({
  roleCode: grantMembershipSchema.shape.targetRole,
  status: z.enum(["active", "revoked", "suspended"]).default("active")
});

export interface IssuedSessionCookies {
  readonly rawSessionToken: string;
  readonly rawCsrfToken: string;
  readonly expiresAtUtc: Date;
}

@Injectable()
export class AuthService {
  private readonly env = loadEnv();
  // Single-use TOTP replay guard (userId -> last matched 30s counter step).
  private readonly lastUsedTotpStep = new Map<string, number>();

  constructor(
    @Inject(AuthRepository) private readonly authRepo: AuthRepository,
    @Inject(MembershipRepository) private readonly membershipRepo: MembershipRepository,
    @Inject(PasswordService) private readonly passwordSvc: PasswordService,
    @Inject(TotpService) private readonly totpSvc: TotpService,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine,
    @Inject(RateLimitService) private readonly rateLimiter: RateLimitService
  ) {}

  private extractTotpSecret(mfaSecretRef: string | null): string | null {
    if (!mfaSecretRef) return null;
    if (mfaSecretRef.startsWith("synthetic:")) {
      if (this.env.APP_ENV === "production") return null;
      return mfaSecretRef.slice("synthetic:".length);
    }
    return mfaSecretRef;
  }

  private invalidCredentialsError(): DomainError {
    return new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Failed",
      message: "Email or password was not recognised."
    });
  }

  async login(input: unknown, clientKey: string): Promise<{
    readonly cookies: IssuedSessionCookies;
    readonly user: {
      readonly id: string;
      readonly displayName: string;
      readonly activeRole: RoleCode;
      readonly activeTenantId: string | null;
      readonly mfaRequired: boolean;
      readonly mfaVerified: boolean;
    };
  }> {
    this.rateLimiter.consume(`login:${clientKey}`, 20, 60_000);
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      throw this.invalidCredentialsError();
    }

    const emailNormalized = parsed.data.email.toLowerCase();
    const user = await this.authRepo.findUserByEmail(emailNormalized);

    if (!user) {
      // Constant-time burn avoids email enumeration timing oracle.
      await this.passwordSvc.burnDummyVerify(parsed.data.password);
      throw this.invalidCredentialsError();
    }

    if (user.lockedUntilUtc && user.lockedUntilUtc.getTime() > Date.now()) {
      throw new DomainError({
        code: ERROR_CODES.ERR_AUTH_ACCOUNT_LOCKED,
        status: 429,
        title: "Account Temporarily Locked",
        message: "Too many failed attempts. Please wait before trying again.",
        retryable: true
      });
    }

    if (user.status !== "active") {
      await this.passwordSvc.burnDummyVerify(parsed.data.password);
      throw this.invalidCredentialsError();
    }

    const ok = await this.passwordSvc.verifyPassword(user.passwordHash, parsed.data.password);
    if (!ok) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const lockedUntil = nextAttempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS) : null;
      await this.authRepo.recordFailedLogin(user.id, nextAttempts, lockedUntil);
      await this.authRepo.appendAuthAuditEvent({
        tenantId: null,
        actorUserId: user.id,
        actorRole: "SYSTEM_WORKER",
        action: lockedUntil ? "AUTH_ACCOUNT_LOCKED" : "AUTH_LOGIN_FAILED",
        resourceType: "user",
        resourceId: user.id
      });
      throw this.invalidCredentialsError();
    }

    if (user.failedLoginAttempts > 0 || user.lockedUntilUtc) {
      await this.authRepo.clearFailedLogins(user.id);
    }

    const memberships = await this.authRepo.listActiveMembershipsForUser(user.id);
    const primary = memberships[0];
    if (!primary) {
      throw this.invalidCredentialsError();
    }

    if (primary.tenantId) {
      const tenantStatus = await this.authRepo.findTenantStatus(primary.tenantId);
      if (tenantStatus === "suspended" || tenantStatus === "archived") {
        throw forbiddenError(ERROR_CODES.ERR_TENANT_SUSPENDED, "Institution tenant is currently suspended.");
      }
    }

    const mfaRequired = isMfaRequiredForRole(primary.roleCode);
    const rawSessionToken = randomBytes(32).toString("base64url");
    const rawCsrfToken = randomBytes(24).toString("base64url");
    const expiresAtUtc = computeSessionExpiry(primary.roleCode);

    const sessionId = await this.authRepo.createSession({
      userId: user.id,
      activeMembershipId: primary.id,
      activeTenantId: primary.tenantId,
      activeRole: primary.roleCode,
      tokenHash: this.totpSvc.hashToken(rawSessionToken),
      expiresAtUtc,
      mfaVerifiedAtUtc: null
    });

    await this.authRepo.appendAuthAuditEvent({
      tenantId: primary.tenantId,
      actorUserId: user.id,
      actorRole: primary.roleCode,
      action: "AUTH_LOGIN_SUCCEEDED",
      resourceType: "auth_session",
      resourceId: sessionId
    });

    return {
      cookies: { rawSessionToken, rawCsrfToken, expiresAtUtc },
      user: {
        id: user.id,
        displayName: user.displayName,
        activeRole: primary.roleCode,
        activeTenantId: primary.tenantId,
        mfaRequired,
        mfaVerified: false
      }
    };
  }

  async verifyMfa(actor: SessionActor, sessionId: string, input: unknown): Promise<{
    readonly cookies: IssuedSessionCookies;
    readonly mfaVerified: true;
  }> {
    this.rateLimiter.consume(`mfa:${actor.userId}`, 10, 60_000);
    const parsed = mfaVerifySchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_MFA_INVALID_CODE,
        status: 400,
        title: "Invalid Verification Code",
        message: "Verification code must be exactly 6 digits."
      });
    }

    const user = await this.authRepo.findUserById(actor.userId);
    const secret = this.extractTotpSecret(user?.mfaSecretRef ?? null);
    if (!user || !user.mfaEnabled || !secret) {
      throw forbiddenError(ERROR_CODES.ERR_MFA_REQUIRED, "MFA enrollment is required for this account.");
    }

    const check = this.totpSvc.verifyCodeWithStep(secret, parsed.data.code);
    if (!check.valid) {
      await this.authRepo.appendAuthAuditEvent({
        tenantId: actor.activeTenantId,
        actorUserId: actor.userId,
        actorRole: actor.role,
        action: "AUTH_MFA_FAILED",
        resourceType: "auth_session",
        resourceId: sessionId
      });
      throw new DomainError({
        code: ERROR_CODES.ERR_MFA_INVALID_CODE,
        status: 403,
        title: "Invalid Verification Code",
        message: "Verification code was invalid or expired."
      });
    }

    const prevStep = this.lastUsedTotpStep.get(actor.userId);
    if (prevStep !== undefined && check.matchedStep <= prevStep) {
      throw new DomainError({
        code: ERROR_CODES.ERR_MFA_INVALID_CODE,
        status: 403,
        title: "Code Already Used",
        message: "This verification code was already used. Please wait for the next code."
      });
    }
    this.lastUsedTotpStep.set(actor.userId, check.matchedStep);

    // Rotate session token & CSRF token after privilege elevation (MFA step-up).
    const rawSessionToken = randomBytes(32).toString("base64url");
    const rawCsrfToken = randomBytes(24).toString("base64url");
    const expiresAtUtc = computeSessionExpiry(actor.role);

    await this.authRepo.stampMfaAndRotateToken({
      sessionId,
      newTokenHash: this.totpSvc.hashToken(rawSessionToken),
      newExpiresAtUtc: expiresAtUtc,
      userId: actor.userId
    });

    await this.authRepo.appendAuthAuditEvent({
      tenantId: actor.activeTenantId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: "AUTH_MFA_VERIFIED",
      resourceType: "auth_session",
      resourceId: sessionId
    });

    return {
      cookies: { rawSessionToken, rawCsrfToken, expiresAtUtc },
      mfaVerified: true
    };
  }

  async logout(sessionId: string | undefined, actor: SessionActor | undefined): Promise<void> {
    if (!sessionId) return;
    await this.authRepo.revokeSession(sessionId, "user_logout");
    if (actor) {
      await this.authRepo.appendAuthAuditEvent({
        tenantId: actor.activeTenantId,
        actorUserId: actor.userId,
        actorRole: actor.role,
        action: "AUTH_LOGOUT",
        resourceType: "auth_session",
        resourceId: sessionId
      });
    }
  }

  async switchContext(actor: SessionActor, sessionId: string, input: unknown): Promise<{
    readonly cookies: IssuedSessionCookies;
    readonly activeMembershipId: string;
    readonly activeTenantId: string | null;
    readonly activeRole: RoleCode;
  }> {
    const parsed = contextSwitchSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Membership ID",
        message: "membershipId must be a valid UUID."
      });
    }

    const memberships = await this.authRepo.listActiveMembershipsForUser(actor.userId);
    const target = memberships.find((m) => m.id === parsed.data.membershipId);
    if (!target) {
      throw notFoundAntiEnumError();
    }

    const decision = canSwitchContext(target.status, target.roleCode, actor.mfaVerified);
    if (!decision.allowed) {
      if (decision.reason === "mfa_required") {
        throw forbiddenError(ERROR_CODES.ERR_MFA_REQUIRED, "Multi-factor verification is required for this workspace.");
      }
      throw forbiddenError(ERROR_CODES.ERR_ACCESS_DENIED, "Selected membership is not active.");
    }

    const rawSessionToken = randomBytes(32).toString("base64url");
    const rawCsrfToken = randomBytes(24).toString("base64url");
    const expiresAtUtc = computeSessionExpiry(target.roleCode);

    await this.authRepo.switchSessionContext({
      sessionId,
      userId: actor.userId,
      membershipId: target.id,
      tenantId: target.tenantId,
      role: target.roleCode,
      newTokenHash: this.totpSvc.hashToken(rawSessionToken),
      newExpiresAtUtc: expiresAtUtc
    });

    await this.authRepo.appendAuthAuditEvent({
      tenantId: target.tenantId,
      actorUserId: actor.userId,
      actorRole: target.roleCode,
      action: "AUTH_CONTEXT_SWITCHED",
      resourceType: "auth_session",
      resourceId: sessionId
    });

    return {
      cookies: { rawSessionToken, rawCsrfToken, expiresAtUtc },
      activeMembershipId: target.id,
      activeTenantId: target.tenantId,
      activeRole: target.roleCode
    };
  }

  async getMe(actor: SessionActor) {
    const user = await this.authRepo.findUserById(actor.userId);
    const memberships = await this.authRepo.listActiveMembershipsForUser(actor.userId);
    return {
      id: actor.userId,
      displayName: user?.displayName ?? "",
      activeRole: actor.role,
      activeTenantId: actor.activeTenantId,
      workspace: ROLE_POLICY_METADATA[actor.role].workspace,
      mfaRequired: isMfaRequiredForRole(actor.role),
      mfaVerified: actor.mfaVerified,
      memberships: memberships.map((m) => ({
        id: m.id,
        tenantId: m.tenantId,
        roleCode: m.roleCode
      }))
    };
  }

  async listMemberships(actor: SessionActor) {
    this.policy.assertCan(actor, "membership:read");
    const filterTenant = actor.role === "UNI_PROG_ADMIN" ? actor.activeTenantId : null;
    return this.membershipRepo.listMemberships(actor, filterTenant);
  }

  async grantMembership(actor: SessionActor, input: unknown) {
    // Authenticate & authorize BEFORE validating payload fields (F-07c).
    this.policy.assertCan(actor, "membership:manage");
    const parsed = grantMembershipSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Membership Request",
        message: "Membership payload failed validation."
      });
    }

    this.policy.assertCan(actor, "membership:manage", {
      targetUserId: parsed.data.targetUserId,
      targetTenantId: parsed.data.targetTenantId,
      targetRole: parsed.data.targetRole
    });

    return this.membershipRepo.grantMembership(actor, parsed.data);
  }

  async updateMembershipRole(actor: SessionActor, membershipId: string, input: unknown) {
    this.policy.assertCan(actor, "membership:manage");
    if (!z.string().uuid().safeParse(membershipId).success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Membership ID",
        message: "membershipId must be a valid UUID."
      });
    }
    const parsed = updateMembershipSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Membership Update",
        message: "Membership update payload failed validation."
      });
    }

    const existing = await this.membershipRepo.findMembershipById(actor, membershipId);
    if (!existing) {
      throw notFoundAntiEnumError();
    }
    this.policy.assertCan(actor, "membership:manage", {
      targetUserId: existing.userId,
      targetTenantId: existing.tenantId,
      targetRole: parsed.data.roleCode
    });

    const updated = await this.membershipRepo.updateMembershipRole(
      actor,
      membershipId,
      parsed.data.roleCode,
      parsed.data.status
    );
    if (!updated) {
      throw notFoundAntiEnumError();
    }
    return updated;
  }
}
