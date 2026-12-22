import { Inject, Injectable } from "@nestjs/common";
import {
  auditEvents,
  importBatches,
  privacyNotices,
  studentAuthorisations,
  students,
  withTenantTransaction
} from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { and, desc, eq, isNull } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import type { RosterParseError } from "../domain/csv-roster.policy.js";

@Injectable()
export class OnboardingRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async recordImportBatch(
    actor: SessionActor,
    params: {
      readonly programmeVersionId: string;
      readonly mode: "dry_run" | "commit";
      readonly totalRows: number;
      readonly validRows: number;
      readonly errorRows: number;
      readonly errors: readonly RosterParseError[];
      readonly status: "completed" | "rejected";
      readonly commitStudents?: readonly {
        readonly institutionalRef: string;
        readonly displayName: string;
        readonly secondaryVerifierHash: string;
        readonly email: string | null;
        readonly phoneE164: string | null;
        readonly orgUnitId?: string | null | undefined;
      }[];
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const batchId = generateUuidV7();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [batch] = await tx
          .insert(importBatches)
          .values({
            id: batchId,
            tenantId,
            programmeVersionId: params.programmeVersionId,
            uploadedByUserId: actor.userId,
            mode: params.mode,
            totalRows: params.totalRows,
            validRows: params.validRows,
            errorRows: params.errorRows,
            errorSummaryJson: [...params.errors],
            status: params.status
          })
          .returning();

        let insertedCount = 0;
        if (params.mode === "commit" && params.status === "completed" && params.commitStudents) {
          for (const row of params.commitStudents) {
            await tx
              .insert(students)
              .values({
                id: generateUuidV7(),
                tenantId,
                importBatchId: batchId,
                orgUnitId: row.orgUnitId ?? null,
                institutionalRef: row.institutionalRef,
                secondaryVerifierHash: row.secondaryVerifierHash,
                displayName: row.displayName,
                emailNormalized: row.email,
                phoneE164: row.phoneE164,
                eligibilityStatus: "eligible",
                isSynthetic: true
              })
              .onConflictDoNothing();
            insertedCount++;
          }
        }

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: params.mode === "dry_run" ? "ROSTER_IMPORT_DRY_RUN" : "ROSTER_IMPORT_COMMITTED",
          resourceType: "import_batch",
          resourceId: batchId,
          newState: params.status,
          correlationId: getCorrelationId(),
          metadataJson: { totalRows: params.totalRows, validRows: params.validRows, errorRows: params.errorRows, insertedCount }
        });

        return { batch, insertedCount };
      }
    );
  }

  async getImportBatch(actor: SessionActor, batchId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [row] = await tx
          .select()
          .from(importBatches)
          .where(and(eq(importBatches.id, batchId), eq(importBatches.tenantId, tenantId)))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async listCohortStudents(actor: SessionActor) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      (tx) =>
        tx
          .select({
            id: students.id,
            institutionalRef: students.institutionalRef,
            displayName: students.displayName,
            eligibilityStatus: students.eligibilityStatus,
            linked: students.userId,
            version: students.version
          })
          .from(students)
          .where(eq(students.tenantId, tenantId))
          .orderBy(students.institutionalRef)
          .limit(100)
    );
  }

  async claimStudentRecord(actor: SessionActor, institutionalRef: string, secondaryVerifierHash: string) {
    const tenantId = actor.activeTenantId!;
    // P2-RLS-1: Unclaimed roster rows are hidden from STUDENT via RLS.
    // Run the exact `(tenant_id, institutional_ref, secondary_verifier_hash, user_id IS NULL)`
    // match + atomic claim under narrow internal SYSTEM_WORKER role so students can never
    // enumerate unclaimed roster rows directly via SQL.
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: "SYSTEM_WORKER" },
      async (tx) => {
        const [candidate] = await tx
          .select({
            id: students.id,
            userId: students.userId,
            secondaryVerifierHash: students.secondaryVerifierHash,
            eligibilityStatus: students.eligibilityStatus
          })
          .from(students)
          .where(and(eq(students.tenantId, tenantId), eq(students.institutionalRef, institutionalRef), isNull(students.userId)))
          .limit(1);

        if (!candidate || candidate.secondaryVerifierHash !== secondaryVerifierHash) {
          return null;
        }

        const [linked] = await tx
          .update(students)
          .set({ userId: actor.userId, version: 2, updatedAtUtc: new Date() })
          .where(and(eq(students.id, candidate.id), eq(students.tenantId, tenantId), isNull(students.userId)))
          .returning({
            id: students.id,
            institutionalRef: students.institutionalRef,
            eligibilityStatus: students.eligibilityStatus
          });

        if (!linked) return null;

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "STUDENT_RECORD_CLAIMED",
          resourceType: "student",
          resourceId: linked.id,
          correlationId: getCorrelationId(),
          metadataJson: {}
        });
        return linked;
      }
    );
  }

  async overrideEligibility(
    actor: SessionActor,
    studentId: string,
    newStatus: string,
    reason: string
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [existing] = await tx
          .select()
          .from(students)
          .where(and(eq(students.id, studentId), eq(students.tenantId, tenantId)))
          .limit(1);
        if (!existing) return null;

        const [updated] = await tx
          .update(students)
          .set({
            eligibilityStatus: newStatus,
            eligibilityReason: reason,
            version: existing.version + 1,
            updatedAtUtc: new Date()
          })
          .where(eq(students.id, studentId))
          .returning({
            id: students.id,
            eligibilityStatus: students.eligibilityStatus,
            version: students.version
          });

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "STUDENT_ELIGIBILITY_OVERRIDDEN",
          resourceType: "student",
          resourceId: studentId,
          priorState: existing.eligibilityStatus,
          newState: newStatus,
          reasonCode: "manual_override",
          correlationId: getCorrelationId(),
          metadataJson: {}
        });
        return updated ?? null;
      }
    );
  }

  async createActivePrivacyNotice(
    actor: SessionActor,
    params: { readonly programmeVersionId: string; readonly title: string; readonly bodyMarkdown: string }
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [latest] = await tx
          .select({ versionNumber: privacyNotices.versionNumber })
          .from(privacyNotices)
          .where(and(eq(privacyNotices.tenantId, tenantId), eq(privacyNotices.programmeVersionId, params.programmeVersionId)))
          .orderBy(desc(privacyNotices.versionNumber))
          .limit(1);

        const nextVer = (latest?.versionNumber ?? 0) + 1;
        await tx
          .update(privacyNotices)
          .set({ status: "superseded" })
          .where(
            and(
              eq(privacyNotices.tenantId, tenantId),
              eq(privacyNotices.programmeVersionId, params.programmeVersionId),
              eq(privacyNotices.status, "active")
            )
          );

        const [created] = await tx
          .insert(privacyNotices)
          .values({
            id: generateUuidV7(),
            tenantId,
            programmeVersionId: params.programmeVersionId,
            versionNumber: nextVer,
            title: params.title,
            bodyMarkdown: params.bodyMarkdown,
            status: "active",
            publishedAtUtc: new Date(),
            createdByUserId: actor.userId
          })
          .returning();
        return created;
      }
    );
  }

  async findActivePrivacyNotice(actor: SessionActor, programmeVersionId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [row] = await tx
          .select()
          .from(privacyNotices)
          .where(
            and(
              eq(privacyNotices.tenantId, tenantId),
              eq(privacyNotices.programmeVersionId, programmeVersionId),
              eq(privacyNotices.status, "active")
            )
          )
          .orderBy(desc(privacyNotices.versionNumber))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async recordAuthorisation(
    actor: SessionActor,
    params: { readonly privacyNoticeId: string; readonly lawfulBasis: "consent" | "institutional_policy_ack" }
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [student] = await tx
          .select({ id: students.id })
          .from(students)
          .where(and(eq(students.tenantId, tenantId), eq(students.userId, actor.userId)))
          .limit(1);
        if (!student) return { kind: "student_not_linked" as const };

        const [notice] = await tx
          .select({ id: privacyNotices.id, status: privacyNotices.status })
          .from(privacyNotices)
          .where(and(eq(privacyNotices.tenantId, tenantId), eq(privacyNotices.id, params.privacyNoticeId)))
          .limit(1);
        if (!notice || notice.status !== "active") return { kind: "notice_not_found" as const };

        const id = generateUuidV7();
        const corrId = getCorrelationId();
        const [created] = await tx
          .insert(studentAuthorisations)
          .values({
            id,
            tenantId,
            studentId: student.id,
            privacyNoticeId: notice.id,
            actorUserId: actor.userId,
            lawfulBasis: params.lawfulBasis,
            captureMethod: "portal_checkbox",
            correlationId: corrId
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "STUDENT_AUTHORISATION_RECORDED",
          resourceType: "student_authorisation",
          resourceId: id,
          newState: params.lawfulBasis,
          correlationId: corrId,
          metadataJson: { privacyNoticeId: notice.id }
        });
        return { kind: "ok" as const, row: created };
      }
    );
  }

  async updateAccommodationNote(actor: SessionActor, note: string | null) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [updated] = await tx
          .update(students)
          .set({ accommodationNote: note, updatedAtUtc: new Date() })
          .where(and(eq(students.tenantId, tenantId), eq(students.userId, actor.userId)))
          .returning({ id: students.id, accommodationNote: students.accommodationNote });
        return updated ?? null;
      }
    );
  }

  async getStudentBookingReadiness(actor: SessionActor, programmeVersionId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [student] = await tx
          .select({ id: students.id, eligibilityStatus: students.eligibilityStatus })
          .from(students)
          .where(and(eq(students.tenantId, tenantId), eq(students.userId, actor.userId)))
          .limit(1);
        if (!student) return null;

        const [activeNotice] = await tx
          .select({ id: privacyNotices.id })
          .from(privacyNotices)
          .where(
            and(
              eq(privacyNotices.tenantId, tenantId),
              eq(privacyNotices.programmeVersionId, programmeVersionId),
              eq(privacyNotices.status, "active")
            )
          )
          .orderBy(desc(privacyNotices.versionNumber))
          .limit(1);

        let hasAuthorisation = false;
        if (activeNotice) {
          const [authRow] = await tx
            .select({ id: studentAuthorisations.id })
            .from(studentAuthorisations)
            .where(
              and(
                eq(studentAuthorisations.tenantId, tenantId),
                eq(studentAuthorisations.studentId, student.id),
                eq(studentAuthorisations.privacyNoticeId, activeNotice.id)
              )
            )
            .limit(1);
          hasAuthorisation = Boolean(authRow);
        }

        return {
          studentId: student.id,
          eligibilityStatus: student.eligibilityStatus,
          hasActiveNoticeAuthorisation: hasAuthorisation
        };
      }
    );
  }

  async getLatestAuthorisationForOrder(
    actor: SessionActor,
    studentId: string,
    programmeVersionId: string
  ): Promise<{ readonly authorisationId: string; readonly studentUserId: string | null } | null> {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: "SYSTEM_WORKER" },
      async (tx) => {
        const [student] = await tx
          .select({ id: students.id, userId: students.userId })
          .from(students)
          .where(and(eq(students.tenantId, tenantId), eq(students.id, studentId)))
          .limit(1);
        if (!student) return null;

        const [authRow] = await tx
          .select({ id: studentAuthorisations.id })
          .from(studentAuthorisations)
          .innerJoin(
            privacyNotices,
            and(
              eq(privacyNotices.tenantId, studentAuthorisations.tenantId),
              eq(privacyNotices.id, studentAuthorisations.privacyNoticeId)
            )
          )
          .where(
            and(
              eq(studentAuthorisations.tenantId, tenantId),
              eq(studentAuthorisations.studentId, studentId),
              eq(privacyNotices.programmeVersionId, programmeVersionId)
            )
          )
          .orderBy(desc(studentAuthorisations.recordedAtUtc))
          .limit(1);
        if (!authRow) return null;
        return { authorisationId: authRow.id, studentUserId: student.userId };
      }
    );
  }
}
