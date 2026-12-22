import { Inject, Injectable } from "@nestjs/common";
import {
  auditEvents,
  authSessions,
  tenantMemberships,
  tenants,
  users,
  withAuthServiceTransaction
} from "@ap-care/db";
import { generateUuidV7, type RoleCode } from "@ap-care/shared";
import { and, eq, isNull } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";

export interface AuthUserRecord {
  readonly id: string;
  readonly emailNormalized: string;
  readonly passwordHash: string;
  readonly displayName: string;
  readonly status: string;
  readonly mfaEnabled: boolean;
  readonly mfaSecretRef: string | null;
  readonly failedLoginAttempts: number;
  readonly lockedUntilUtc: Date | null;
}

export interface AuthMembershipRecord {
  readonly id: string;
  readonly userId: string;
  readonly tenantId: string | null;
  readonly providerLabId: string | null;
  readonly roleCode: RoleCode;
  readonly status: string;
}

export interface ActiveSessionRecord {
  readonly sessionId: string;
  readonly userId: string;
  readonly emailNormalized: string;
  readonly displayName: string;
  readonly userStatus: string;
  readonly activeMembershipId: string | null;
  readonly activeTenantId: string | null;
  readonly activeRole: RoleCode;
  readonly providerLabId: string | null;
  readonly tokenHash: string;
  readonly mfaVerifiedAtUtc: Date | null;
  readonly expiresAtUtc: Date;
  readonly revokedAtUtc: Date | null;
}

/**
 * M01 Authentication & Session repository running strictly under narrow
 * `ally_auth_svc` DB role (zero access to tenant config, org units, or outbox).
 */
@Injectable()
export class AuthRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get authConn() {
    return this.dbService.getAuthConnection();
  }

  async findUserByEmail(emailNormalized: string): Promise<AuthUserRecord | null> {
    return withAuthServiceTransaction(this.authConn, {}, async (tx) => {
      const [row] = await tx
        .select({
          id: users.id,
          emailNormalized: users.emailNormalized,
          passwordHash: users.passwordHash,
          displayName: users.displayName,
          status: users.status,
          mfaEnabled: users.mfaEnabled,
          mfaSecretRef: users.mfaSecretRef,
          failedLoginAttempts: users.failedLoginAttempts,
          lockedUntilUtc: users.lockedUntilUtc
        })
        .from(users)
        .where(eq(users.emailNormalized, emailNormalized))
        .limit(1);
      return row ?? null;
    });
  }

  async findUserById(userId: string): Promise<AuthUserRecord | null> {
    return withAuthServiceTransaction(this.authConn, { userId }, async (tx) => {
      const [row] = await tx
        .select({
          id: users.id,
          emailNormalized: users.emailNormalized,
          passwordHash: users.passwordHash,
          displayName: users.displayName,
          status: users.status,
          mfaEnabled: users.mfaEnabled,
          mfaSecretRef: users.mfaSecretRef,
          failedLoginAttempts: users.failedLoginAttempts,
          lockedUntilUtc: users.lockedUntilUtc
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      return row ?? null;
    });
  }

  async recordFailedLogin(userId: string, nextAttempts: number, lockedUntilUtc: Date | null): Promise<void> {
    await withAuthServiceTransaction(this.authConn, { userId }, async (tx) => {
      await tx
        .update(users)
        .set({
          failedLoginAttempts: nextAttempts,
          lockedUntilUtc,
          updatedAtUtc: new Date()
        })
        .where(eq(users.id, userId));
    });
  }

  async clearFailedLogins(userId: string): Promise<void> {
    await withAuthServiceTransaction(this.authConn, { userId }, async (tx) => {
      await tx
        .update(users)
        .set({
          failedLoginAttempts: 0,
          lockedUntilUtc: null,
          updatedAtUtc: new Date()
        })
        .where(eq(users.id, userId));
    });
  }

  async listActiveMembershipsForUser(userId: string): Promise<readonly AuthMembershipRecord[]> {
    return withAuthServiceTransaction(this.authConn, { userId }, async (tx) => {
      const rows = await tx
        .select({
          id: tenantMemberships.id,
          userId: tenantMemberships.userId,
          tenantId: tenantMemberships.tenantId,
          providerLabId: tenantMemberships.providerLabId,
          roleCode: tenantMemberships.roleCode,
          status: tenantMemberships.status
        })
        .from(tenantMemberships)
        .where(and(eq(tenantMemberships.userId, userId), eq(tenantMemberships.status, "active")));
      return rows.map((r) => ({ ...r, roleCode: r.roleCode as RoleCode }));
    });
  }

  async findTenantStatus(tenantId: string): Promise<string | null> {
    return withAuthServiceTransaction(this.authConn, { tenantId }, async (tx) => {
      const [row] = await tx
        .select({ status: tenants.status })
        .from(tenants)
        .where(eq(tenants.id, tenantId))
        .limit(1);
      return row?.status ?? null;
    });
  }

  async createSession(params: {
    readonly userId: string;
    readonly activeMembershipId: string;
    readonly activeTenantId: string | null;
    readonly activeRole: RoleCode;
    readonly tokenHash: string;
    readonly expiresAtUtc: Date;
    readonly mfaVerifiedAtUtc: Date | null;
  }): Promise<string> {
    const sessionId = generateUuidV7();
    await withAuthServiceTransaction(
      this.authConn,
      { userId: params.userId, tenantId: params.activeTenantId, role: params.activeRole },
      async (tx) => {
        await tx.insert(authSessions).values({
          id: sessionId,
          userId: params.userId,
          activeMembershipId: params.activeMembershipId,
          activeTenantId: params.activeTenantId,
          activeRole: params.activeRole,
          tokenHash: params.tokenHash,
          mfaVerifiedAtUtc: params.mfaVerifiedAtUtc,
          expiresAtUtc: params.expiresAtUtc
        });
      }
    );
    return sessionId;
  }

  async findActiveSessionByTokenHash(tokenHash: string): Promise<ActiveSessionRecord | null> {
    return withAuthServiceTransaction(this.authConn, {}, async (tx) => {
      const [session] = await tx
        .select({
          sessionId: authSessions.id,
          userId: authSessions.userId,
          activeMembershipId: authSessions.activeMembershipId,
          activeTenantId: authSessions.activeTenantId,
          activeRole: authSessions.activeRole,
          tokenHash: authSessions.tokenHash,
          mfaVerifiedAtUtc: authSessions.mfaVerifiedAtUtc,
          expiresAtUtc: authSessions.expiresAtUtc,
          revokedAtUtc: authSessions.revokedAtUtc
        })
        .from(authSessions)
        .where(and(eq(authSessions.tokenHash, tokenHash), isNull(authSessions.revokedAtUtc)))
        .limit(1);

      if (!session) return null;

      const [user] = await tx
        .select({
          emailNormalized: users.emailNormalized,
          displayName: users.displayName,
          status: users.status
        })
        .from(users)
        .where(eq(users.id, session.userId))
        .limit(1);

      if (!user) return null;

      let providerLabId: string | null = null;
      if (session.activeMembershipId) {
        const [mem] = await tx
          .select({ providerLabId: tenantMemberships.providerLabId, status: tenantMemberships.status })
          .from(tenantMemberships)
          .where(eq(tenantMemberships.id, session.activeMembershipId))
          .limit(1);
        if (!mem || mem.status !== "active") {
          return null;
        }
        providerLabId = mem.providerLabId;
      }

      return {
        ...session,
        activeRole: session.activeRole as RoleCode,
        emailNormalized: user.emailNormalized,
        displayName: user.displayName,
        userStatus: user.status,
        providerLabId
      };
    });
  }

  async touchSession(sessionId: string): Promise<void> {
    await withAuthServiceTransaction(this.authConn, {}, async (tx) => {
      await tx
        .update(authSessions)
        .set({ lastSeenAtUtc: new Date() })
        .where(eq(authSessions.id, sessionId));
    });
  }

  async stampMfaAndRotateToken(params: {
    readonly sessionId: string;
    readonly newTokenHash: string;
    readonly newExpiresAtUtc: Date;
    readonly userId: string;
  }): Promise<void> {
    await withAuthServiceTransaction(this.authConn, { userId: params.userId }, async (tx) => {
      await tx
        .update(authSessions)
        .set({
          tokenHash: params.newTokenHash,
          mfaVerifiedAtUtc: new Date(),
          expiresAtUtc: params.newExpiresAtUtc,
          lastSeenAtUtc: new Date()
        })
        .where(and(eq(authSessions.id, params.sessionId), isNull(authSessions.revokedAtUtc)));
    });
  }

  async switchSessionContext(params: {
    readonly sessionId: string;
    readonly userId: string;
    readonly membershipId: string;
    readonly tenantId: string | null;
    readonly role: RoleCode;
    readonly newTokenHash: string;
    readonly newExpiresAtUtc: Date;
  }): Promise<void> {
    await withAuthServiceTransaction(
      this.authConn,
      { userId: params.userId, tenantId: params.tenantId, role: params.role },
      async (tx) => {
        await tx
          .update(authSessions)
          .set({
            activeMembershipId: params.membershipId,
            activeTenantId: params.tenantId,
            activeRole: params.role,
            tokenHash: params.newTokenHash,
            expiresAtUtc: params.newExpiresAtUtc,
            lastSeenAtUtc: new Date()
          })
          .where(and(eq(authSessions.id, params.sessionId), isNull(authSessions.revokedAtUtc)));
      }
    );
  }

  async revokeSession(sessionId: string, reason: string): Promise<void> {
    await withAuthServiceTransaction(this.authConn, {}, async (tx) => {
      await tx
        .update(authSessions)
        .set({
          revokedAtUtc: new Date(),
          revokeReason: reason
        })
        .where(and(eq(authSessions.id, sessionId), isNull(authSessions.revokedAtUtc)));
    });
  }

  async appendAuthAuditEvent(params: {
    readonly tenantId: string | null;
    readonly actorUserId: string | null;
    readonly actorRole: RoleCode;
    readonly action: string;
    readonly resourceType: string;
    readonly resourceId?: string | null;
    readonly reasonCode?: string | null;
  }): Promise<void> {
    await withAuthServiceTransaction(
      this.authConn,
      { tenantId: params.tenantId, userId: params.actorUserId, role: params.actorRole },
      async (tx) => {
        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId: params.tenantId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          action: params.action,
          resourceType: params.resourceType,
          resourceId: params.resourceId ?? null,
          reasonCode: params.reasonCode ?? null,
          correlationId: getCorrelationId(),
          metadataJson: {}
        });
      }
    );
  }
}
