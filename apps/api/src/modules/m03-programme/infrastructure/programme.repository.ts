import { Inject, Injectable } from "@nestjs/common";
import {
  auditEvents,
  outboxEvents,
  programmeLabAssignments,
  programmes,
  programmeVersions,
  withTenantTransaction
} from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { and, desc, eq } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";

@Injectable()
export class ProgrammeRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async listProgrammes(actor: SessionActor) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        return tx.select().from(programmes).orderBy(desc(programmes.createdAtUtc)).limit(100);
      }
    );
  }

  async createProgrammeWithDraftVersion(
    actor: SessionActor,
    params: {
      readonly code: string;
      readonly name: string;
      readonly programmeType: string;
      readonly confirmatoryMethod?: string | null | undefined;
      readonly requiresDualControlMls?: boolean | undefined;
      readonly rescheduleCutoffHours?: number | undefined;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const progId = generateUuidV7();
    const versionId = generateUuidV7();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [prog] = await tx
          .insert(programmes)
          .values({ id: progId, tenantId, code: params.code, name: params.name, programmeType: params.programmeType })
          .returning();

        const [ver] = await tx
          .insert(programmeVersions)
          .values({
            id: versionId,
            tenantId,
            programmeId: progId,
            versionNumber: 1,
            status: "draft",
            confirmatoryMethod: params.confirmatoryMethod ?? (params.programmeType === "drug_screening" ? "gc_ms" : "none_not_required"),
            requiresDualControlMls: params.requiresDualControlMls ?? true,
            rescheduleCutoffHours: params.rescheduleCutoffHours ?? 24
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "PROGRAMME_CREATED",
          resourceType: "programme",
          resourceId: progId,
          newState: "draft",
          correlationId: getCorrelationId(),
          metadataJson: { code: params.code, programmeType: params.programmeType }
        });

        return { programme: prog, initialVersion: ver };
      }
    );
  }

  async createNewVersion(actor: SessionActor, programmeId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [prog] = await tx
          .select()
          .from(programmes)
          .where(and(eq(programmes.id, programmeId), eq(programmes.tenantId, tenantId)))
          .limit(1);
        if (!prog) return null;

        const [latest] = await tx
          .select({ versionNumber: programmeVersions.versionNumber })
          .from(programmeVersions)
          .where(and(eq(programmeVersions.tenantId, tenantId), eq(programmeVersions.programmeId, programmeId)))
          .orderBy(desc(programmeVersions.versionNumber))
          .limit(1);

        const nextVer = (latest?.versionNumber ?? 0) + 1;
        const [created] = await tx
          .insert(programmeVersions)
          .values({
            id: generateUuidV7(),
            tenantId,
            programmeId,
            versionNumber: nextVer,
            status: "draft",
            confirmatoryMethod: prog.programmeType === "drug_screening" ? "gc_ms" : "none_not_required"
          })
          .returning();
        return created;
      }
    );
  }

  async findVersionWithProgrammeAndAssignments(actor: SessionActor, versionId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [ver] = await tx
          .select()
          .from(programmeVersions)
          .where(and(eq(programmeVersions.id, versionId), eq(programmeVersions.tenantId, tenantId)))
          .limit(1);
        if (!ver) return null;

        const [prog] = await tx
          .select()
          .from(programmes)
          .where(and(eq(programmes.id, ver.programmeId), eq(programmes.tenantId, tenantId)))
          .limit(1);
        if (!prog) return null;

        const assignments = await tx
          .select()
          .from(programmeLabAssignments)
          .where(
            and(
              eq(programmeLabAssignments.tenantId, tenantId),
              eq(programmeLabAssignments.programmeVersionId, versionId),
              eq(programmeLabAssignments.status, "active")
            )
          );
        return { version: ver, programme: prog, assignments };
      }
    );
  }

  async updateDraftVersion(
    actor: SessionActor,
    versionId: string,
    patch: {
      readonly confirmatoryMethod?: string | null | undefined;
      readonly requiresDualControlMls?: boolean | undefined;
      readonly rescheduleCutoffHours?: number | undefined;
      readonly rulesJson?: Record<string, unknown> | undefined;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [existing] = await tx
          .select()
          .from(programmeVersions)
          .where(and(eq(programmeVersions.id, versionId), eq(programmeVersions.tenantId, tenantId)))
          .limit(1);
        if (!existing) return null;

        const [updated] = await tx
          .update(programmeVersions)
          .set({
            confirmatoryMethod: patch.confirmatoryMethod !== undefined ? patch.confirmatoryMethod : existing.confirmatoryMethod,
            requiresDualControlMls: patch.requiresDualControlMls ?? existing.requiresDualControlMls,
            rescheduleCutoffHours: patch.rescheduleCutoffHours ?? existing.rescheduleCutoffHours,
            rulesJson: patch.rulesJson ?? existing.rulesJson,
            version: existing.version + 1,
            updatedAtUtc: new Date()
          })
          .where(eq(programmeVersions.id, versionId))
          .returning();
        return updated ?? null;
      }
    );
  }

  async transitionVersion(actor: SessionActor, versionId: string, nextStatus: string, priorStatus: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [updated] = await tx
          .update(programmeVersions)
          .set({
            status: nextStatus,
            publishedAtUtc: nextStatus === "published" ? new Date() : undefined,
            approvedByUserId: nextStatus === "published" ? actor.userId : undefined,
            updatedAtUtc: new Date()
          })
          .where(and(eq(programmeVersions.id, versionId), eq(programmeVersions.tenantId, tenantId)))
          .returning();

        const corrId = getCorrelationId();
        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "PROGRAMME_VERSION_TRANSITIONED",
          resourceType: "programme_version",
          resourceId: versionId,
          priorState: priorStatus,
          newState: nextStatus,
          correlationId: corrId,
          metadataJson: {}
        });

        if (nextStatus === "published") {
          await tx.insert(outboxEvents).values({
            id: generateUuidV7(),
            tenantId,
            eventType: "programme.published",
            aggregateType: "programme_version",
            aggregateId: versionId,
            correlationId: corrId,
            payloadJson: { programmeVersionId: versionId }
          });
        }
        return updated ?? null;
      }
    );
  }

  async assignLab(
    actor: SessionActor,
    versionId: string,
    partnerLabId: string,
    serviceRole: "primary" | "confirmatory"
  ) {
    const tenantId = actor.activeTenantId!;
    const id = generateUuidV7();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [created] = await tx
          .insert(programmeLabAssignments)
          .values({
            id,
            tenantId,
            programmeVersionId: versionId,
            partnerLabId,
            serviceRole,
            status: "active",
            assignedByUserId: actor.userId
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "PROGRAMME_LAB_ASSIGNED",
          resourceType: "programme_lab_assignment",
          resourceId: id,
          newState: serviceRole,
          correlationId: getCorrelationId(),
          metadataJson: { programmeVersionId: versionId, partnerLabId }
        });
        return created;
      }
    );
  }
}
