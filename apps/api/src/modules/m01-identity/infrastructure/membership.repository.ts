import { Inject, Injectable } from "@nestjs/common";
import { auditEvents, tenantMemberships, withTenantTransaction } from "@ap-care/db";
import { generateUuidV7, type RoleCode } from "@ap-care/shared";
import { and, eq } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";

/**
 * M01 Membership management repository running strictly as `ally_app_rw`
 * inside `withTenantTransaction` (guarded by RLS + trg_tenant_memberships_guard!).
 */
@Injectable()
export class MembershipRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async listMemberships(actor: SessionActor, filterTenantId?: string | null) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const whereClause = filterTenantId
          ? eq(tenantMemberships.tenantId, filterTenantId)
          : undefined;
        const rows = await tx
          .select({
            id: tenantMemberships.id,
            userId: tenantMemberships.userId,
            tenantId: tenantMemberships.tenantId,
            providerLabId: tenantMemberships.providerLabId,
            roleCode: tenantMemberships.roleCode,
            status: tenantMemberships.status,
            grantedByUserId: tenantMemberships.grantedByUserId,
            createdAtUtc: tenantMemberships.createdAtUtc
          })
          .from(tenantMemberships)
          .where(whereClause)
          .limit(100);
        return rows;
      }
    );
  }

  async grantMembership(
    actor: SessionActor,
    params: {
      readonly targetUserId: string;
      readonly targetTenantId: string | null;
      readonly targetRole: RoleCode;
      readonly providerLabId?: string | null | undefined;
    }
  ) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId ?? params.targetTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const id = generateUuidV7();
        const [created] = await tx
          .insert(tenantMemberships)
          .values({
            id,
            userId: params.targetUserId,
            tenantId: params.targetTenantId,
            providerLabId: params.providerLabId ?? null,
            roleCode: params.targetRole,
            status: "active",
            grantedByUserId: actor.userId
          })
          .returning({
            id: tenantMemberships.id,
            userId: tenantMemberships.userId,
            tenantId: tenantMemberships.tenantId,
            roleCode: tenantMemberships.roleCode,
            status: tenantMemberships.status
          });

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId: params.targetTenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "MEMBERSHIP_GRANTED",
          resourceType: "tenant_membership",
          resourceId: id,
          newState: params.targetRole,
          correlationId: getCorrelationId(),
          metadataJson: { targetUserId: params.targetUserId }
        });

        return created;
      }
    );
  }

  async findMembershipById(actor: SessionActor, membershipId: string) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [row] = await tx
          .select({
            id: tenantMemberships.id,
            userId: tenantMemberships.userId,
            tenantId: tenantMemberships.tenantId,
            roleCode: tenantMemberships.roleCode,
            status: tenantMemberships.status
          })
          .from(tenantMemberships)
          .where(eq(tenantMemberships.id, membershipId))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async updateMembershipRole(
    actor: SessionActor,
    membershipId: string,
    nextRole: RoleCode,
    nextStatus: "active" | "revoked" | "suspended"
  ) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [existing] = await tx
          .select({
            id: tenantMemberships.id,
            userId: tenantMemberships.userId,
            tenantId: tenantMemberships.tenantId,
            roleCode: tenantMemberships.roleCode,
            status: tenantMemberships.status
          })
          .from(tenantMemberships)
          .where(eq(tenantMemberships.id, membershipId))
          .limit(1);

        if (!existing) {
          return null;
        }

        const [updated] = await tx
          .update(tenantMemberships)
          .set({
            roleCode: nextRole,
            status: nextStatus,
            revokedAtUtc: nextStatus === "revoked" ? new Date() : null
          })
          .where(and(eq(tenantMemberships.id, membershipId)))
          .returning({
            id: tenantMemberships.id,
            userId: tenantMemberships.userId,
            tenantId: tenantMemberships.tenantId,
            roleCode: tenantMemberships.roleCode,
            status: tenantMemberships.status
          });

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId: existing.tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "MEMBERSHIP_UPDATED",
          resourceType: "tenant_membership",
          resourceId: membershipId,
          priorState: `${existing.roleCode}:${existing.status}`,
          newState: `${nextRole}:${nextStatus}`,
          correlationId: getCorrelationId(),
          metadataJson: { targetUserId: existing.userId }
        });

        return updated ?? null;
      }
    );
  }
}
