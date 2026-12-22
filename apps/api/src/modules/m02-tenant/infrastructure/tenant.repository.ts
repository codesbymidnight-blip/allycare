import { Inject, Injectable } from "@nestjs/common";
import {
  auditEvents,
  institutionOrgUnits,
  outboxEvents,
  tenantConfigs,
  tenants,
  withTenantTransaction
} from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { and, desc, eq, sql } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";

/**
 * M02 Tenant & Institution repository running strictly as `ally_app_rw`
 * inside transaction-scoped `withTenantTransaction`.
 */
@Injectable()
export class TenantRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async listTenants(actor: SessionActor) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        return tx
          .select({
            id: tenants.id,
            code: tenants.code,
            displayName: tenants.displayName,
            institutionType: tenants.institutionType,
            status: tenants.status,
            displayTimezone: tenants.displayTimezone,
            isSynthetic: tenants.isSynthetic,
            version: tenants.version,
            createdAtUtc: tenants.createdAtUtc
          })
          .from(tenants)
          .orderBy(desc(tenants.createdAtUtc))
          .limit(100);
      }
    );
  }

  async createTenant(
    actor: SessionActor,
    params: {
      readonly code: string;
      readonly displayName: string;
      readonly institutionType: string;
      readonly isSynthetic?: boolean;
    }
  ) {
    const tenantId = generateUuidV7();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [created] = await tx
          .insert(tenants)
          .values({
            id: tenantId,
            code: params.code,
            displayName: params.displayName,
            institutionType: params.institutionType,
            status: "onboarding",
            isSynthetic: params.isSynthetic ?? true
          })
          .returning({
            id: tenants.id,
            code: tenants.code,
            displayName: tenants.displayName,
            institutionType: tenants.institutionType,
            status: tenants.status,
            version: tenants.version
          });

        await tx.insert(tenantConfigs).values({
          id: generateUuidV7(),
          tenantId,
          versionNumber: 1,
          suppressionFloorK: 5,
          allowComplementarySuppression: true,
          status: "active",
          createdByUserId: actor.userId
        });

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "TENANT_CREATED",
          resourceType: "tenant",
          resourceId: tenantId,
          newState: "onboarding",
          correlationId: getCorrelationId(),
          metadataJson: { code: params.code }
        });

        await tx.insert(outboxEvents).values({
          id: generateUuidV7(),
          tenantId,
          eventType: "tenant.created",
          aggregateType: "tenant",
          aggregateId: tenantId,
          correlationId: getCorrelationId(),
          payloadJson: { tenantId }
        });

        return created;
      }
    );
  }

  async listOrgUnits(actor: SessionActor) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        return tx
          .select({
            id: institutionOrgUnits.id,
            tenantId: institutionOrgUnits.tenantId,
            parentUnitId: institutionOrgUnits.parentUnitId,
            unitType: institutionOrgUnits.unitType,
            code: institutionOrgUnits.code,
            name: institutionOrgUnits.name,
            status: institutionOrgUnits.status,
            version: institutionOrgUnits.version
          })
          .from(institutionOrgUnits)
          .orderBy(institutionOrgUnits.code)
          .limit(100);
      }
    );
  }

  async createOrgUnit(
    actor: SessionActor,
    params: {
      readonly unitType: string;
      readonly code: string;
      readonly name: string;
      readonly parentUnitId?: string | null | undefined;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const unitId = generateUuidV7();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [created] = await tx
          .insert(institutionOrgUnits)
          .values({
            id: unitId,
            tenantId,
            parentUnitId: params.parentUnitId ?? null,
            unitType: params.unitType,
            code: params.code,
            name: params.name,
            status: "active"
          })
          .returning({
            id: institutionOrgUnits.id,
            tenantId: institutionOrgUnits.tenantId,
            parentUnitId: institutionOrgUnits.parentUnitId,
            unitType: institutionOrgUnits.unitType,
            code: institutionOrgUnits.code,
            name: institutionOrgUnits.name,
            status: institutionOrgUnits.status,
            version: institutionOrgUnits.version
          });

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "ORG_UNIT_CREATED",
          resourceType: "institution_org_unit",
          resourceId: unitId,
          newState: "active",
          correlationId: getCorrelationId(),
          metadataJson: { code: params.code, unitType: params.unitType }
        });

        return created;
      }
    );
  }

  async updateOrgUnit(
    actor: SessionActor,
    id: string,
    params: {
      readonly name?: string | undefined;
      readonly status?: "active" | "archived" | undefined;
      readonly expectedVersion: number;
    }
  ): Promise<{ readonly kind: "ok"; readonly row: typeof institutionOrgUnits.$inferSelect } | { readonly kind: "not_found" } | { readonly kind: "conflict" }> {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [existing] = await tx
          .select()
          .from(institutionOrgUnits)
          .where(and(eq(institutionOrgUnits.id, id), eq(institutionOrgUnits.tenantId, tenantId)))
          .limit(1);

        if (!existing) {
          return { kind: "not_found" as const };
        }
        if (existing.version !== params.expectedVersion) {
          return { kind: "conflict" as const };
        }

        const [updated] = await tx
          .update(institutionOrgUnits)
          .set({
            name: params.name ?? existing.name,
            status: params.status ?? existing.status,
            version: sql`${institutionOrgUnits.version} + 1`,
            updatedAtUtc: new Date()
          })
          .where(
            and(
              eq(institutionOrgUnits.id, id),
              eq(institutionOrgUnits.tenantId, tenantId),
              eq(institutionOrgUnits.version, params.expectedVersion)
            )
          )
          .returning();

        if (!updated) {
          return { kind: "conflict" as const };
        }

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "ORG_UNIT_UPDATED",
          resourceType: "institution_org_unit",
          resourceId: id,
          priorState: existing.status,
          newState: updated.status,
          correlationId: getCorrelationId(),
          metadataJson: { version: updated.version }
        });

        return { kind: "ok" as const, row: updated };
      }
    );
  }

  async getActiveConfig(actor: SessionActor) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [row] = await tx
          .select()
          .from(tenantConfigs)
          .where(and(eq(tenantConfigs.tenantId, tenantId), eq(tenantConfigs.status, "active")))
          .orderBy(desc(tenantConfigs.versionNumber))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async createConfigVersion(
    actor: SessionActor,
    params: {
      readonly suppressionFloorK: number;
      readonly allowComplementarySuppression: boolean;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [latest] = await tx
          .select({ versionNumber: tenantConfigs.versionNumber })
          .from(tenantConfigs)
          .where(eq(tenantConfigs.tenantId, tenantId))
          .orderBy(desc(tenantConfigs.versionNumber))
          .limit(1);

        const nextVersion = (latest?.versionNumber ?? 0) + 1;
        await tx
          .update(tenantConfigs)
          .set({ status: "superseded" })
          .where(and(eq(tenantConfigs.tenantId, tenantId), eq(tenantConfigs.status, "active")));

        const configId = generateUuidV7();
        const [created] = await tx
          .insert(tenantConfigs)
          .values({
            id: configId,
            tenantId,
            versionNumber: nextVersion,
            suppressionFloorK: params.suppressionFloorK,
            allowComplementarySuppression: params.allowComplementarySuppression,
            status: "active",
            createdByUserId: actor.userId
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "TENANT_CONFIG_UPDATED",
          resourceType: "tenant_config",
          resourceId: configId,
          newState: `v${nextVersion}`,
          correlationId: getCorrelationId(),
          metadataJson: { suppressionFloorK: params.suppressionFloorK }
        });

        return created;
      }
    );
  }
}
