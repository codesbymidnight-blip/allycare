import { Inject, Injectable } from "@nestjs/common";
import {
  auditEvents,
  outboxEvents,
  resultReleases,
  results,
  resultVersions,
  screeningOrders,
  withTenantTransaction
} from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { and, desc, eq, inArray } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import {
  buildPrivacySafeResultNotificationPayload,
  type ConfirmatoryMethod,
  type CorrectionReasonCode
} from "../domain/results.policy.js";

@Injectable()
export class ResultsRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async createDraftResult(
    actor: SessionActor,
    params: {
      readonly screeningOrderId: string;
      readonly studentUserId: string | null;
      readonly specimenId: string;
      readonly stage: "preliminary" | "confirmatory";
      readonly performingLabId: string;
      readonly confirmatoryLabId: string | null;
      readonly parentResultId: string | null;
      readonly confirmatoryMethod: ConfirmatoryMethod | null;
      readonly outcomeCode: string;
      readonly clinicalSummary: string;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const resultId = generateUuidV7();
    const versionId = generateUuidV7();
    const corrId = getCorrelationId();

    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [resultRow] = await tx
          .insert(results)
          .values({
            id: resultId,
            tenantId,
            screeningOrderId: params.screeningOrderId,
            studentUserId: params.studentUserId,
            specimenId: params.specimenId,
            stage: params.stage,
            performingLabId: params.performingLabId,
            confirmatoryLabId: params.confirmatoryLabId,
            parentResultId: params.parentResultId,
            confirmatoryMethod: params.confirmatoryMethod,
            workflowStatus: "draft",
            currentVersionNumber: 1,
            enteredByUserId: actor.userId
          })
          .returning();

        const [verRow] = await tx
          .insert(resultVersions)
          .values({
            id: versionId,
            tenantId,
            resultId,
            screeningOrderId: params.screeningOrderId,
            versionNumber: 1,
            parentVersionId: null,
            stage: params.stage,
            outcomeCode: params.outcomeCode,
            isAmendment: false,
            clinicalSummary: params.clinicalSummary,
            authorUserId: actor.userId
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "RESULT_DRAFT_RECORDED",
          resourceType: "result",
          resourceId: resultId,
          newState: "draft",
          correlationId: corrId,
          // NEVER log clinical outcomes in audit metadata!
          metadataJson: { stage: params.stage, versionNumber: 1 }
        });

        return { result: resultRow!, version: verRow! };
      }
    );
  }

  async findResultWithLatestVersion(actor: SessionActor, resultId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [resultRow] = await tx
          .select()
          .from(results)
          .where(and(eq(results.id, resultId), eq(results.tenantId, tenantId)))
          .limit(1);
        if (!resultRow) return null;

        const [latestVersion] = await tx
          .select()
          .from(resultVersions)
          .where(and(eq(resultVersions.tenantId, tenantId), eq(resultVersions.resultId, resultId)))
          .orderBy(desc(resultVersions.versionNumber))
          .limit(1);
        if (!latestVersion) return null;

        return { result: resultRow, latestVersion };
      }
    );
  }

  async findPreliminaryResultForOrder(actor: SessionActor, screeningOrderId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [row] = await tx
          .select()
          .from(results)
          .where(
            and(
              eq(results.tenantId, tenantId),
              eq(results.screeningOrderId, screeningOrderId),
              eq(results.stage, "preliminary")
            )
          )
          .limit(1);
        return row ?? null;
      }
    );
  }

  async applyAuthorisation(
    actor: SessionActor,
    params: {
      readonly result: typeof results.$inferSelect;
      readonly latestVersion: typeof resultVersions.$inferSelect;
      readonly nextStatus: "pending_second_auth" | "released";
      readonly setPrimary: boolean;
      readonly setSecondary: boolean;
      readonly releaseToConfirmatory: boolean;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();

    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [updated] = await tx
          .update(results)
          .set({
            workflowStatus: params.nextStatus,
            primaryAuthoriserUserId: params.setPrimary ? actor.userId : params.result.primaryAuthoriserUserId,
            secondaryAuthoriserUserId: params.setSecondary ? actor.userId : params.result.secondaryAuthoriserUserId,
            releasedAtUtc: params.nextStatus === "released" ? new Date() : params.result.releasedAtUtc,
            version: params.result.version + 1,
            updatedAtUtc: new Date()
          })
          .where(eq(results.id, params.result.id))
          .returning();

        if (params.nextStatus === "released") {
          await tx.insert(resultReleases).values({
            id: generateUuidV7(),
            tenantId,
            resultId: params.result.id,
            resultVersionId: params.latestVersion.id,
            screeningOrderId: params.result.screeningOrderId,
            recipientScope: "student",
            releasedByUserId: actor.userId,
            correlationId: corrId
          });

          if (params.releaseToConfirmatory) {
            await tx.insert(resultReleases).values({
              id: generateUuidV7(),
              tenantId,
              resultId: params.result.id,
              resultVersionId: params.latestVersion.id,
              screeningOrderId: params.result.screeningOrderId,
              recipientScope: "confirmatory_lab_referral",
              releasedByUserId: actor.userId,
              correlationId: corrId
            });
          }

          await tx.insert(outboxEvents).values({
            id: generateUuidV7(),
            tenantId,
            eventType: params.releaseToConfirmatory ? "screening.confirmatory_referral_created" : "screening.result_released",
            aggregateType: "screening_order",
            aggregateId: params.result.screeningOrderId,
            correlationId: corrId,
            payloadJson: buildPrivacySafeResultNotificationPayload(params.result.screeningOrderId)
          });
        }

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: params.nextStatus === "released" ? "RESULT_AUTHORISED_AND_RELEASED" : "RESULT_PRIMARY_AUTHORISED",
          resourceType: "result",
          resourceId: params.result.id,
          priorState: params.result.workflowStatus,
          newState: params.nextStatus,
          correlationId: corrId,
          metadataJson: { stage: params.result.stage, versionNumber: params.latestVersion.versionNumber }
        });

        return updated!;
      }
    );
  }

  async createAmendment(
    actor: SessionActor,
    params: {
      readonly result: typeof results.$inferSelect;
      readonly latestVersion: typeof resultVersions.$inferSelect;
      readonly outcomeCode: string;
      readonly clinicalSummary: string;
      readonly correctionReasonCode: CorrectionReasonCode;
      readonly correctionNote: string;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    const newVersionNum = params.latestVersion.versionNumber + 1;
    const newVersionId = generateUuidV7();

    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [verRow] = await tx
          .insert(resultVersions)
          .values({
            id: newVersionId,
            tenantId,
            resultId: params.result.id,
            screeningOrderId: params.result.screeningOrderId,
            versionNumber: newVersionNum,
            parentVersionId: params.latestVersion.id,
            stage: params.result.stage,
            outcomeCode: params.outcomeCode,
            isAmendment: true,
            correctionReasonCode: params.correctionReasonCode,
            correctionNote: params.correctionNote,
            clinicalSummary: params.clinicalSummary,
            authorUserId: actor.userId
          })
          .returning();

        const [updatedResult] = await tx
          .update(results)
          .set({
            currentVersionNumber: newVersionNum,
            version: params.result.version + 1,
            updatedAtUtc: new Date()
          })
          .where(eq(results.id, params.result.id))
          .returning();

        if (params.result.workflowStatus === "released") {
          await tx.insert(resultReleases).values({
            id: generateUuidV7(),
            tenantId,
            resultId: params.result.id,
            resultVersionId: newVersionId,
            screeningOrderId: params.result.screeningOrderId,
            recipientScope: "student",
            releasedByUserId: actor.userId,
            correlationId: corrId
          });
        }

        await tx.insert(outboxEvents).values({
          id: generateUuidV7(),
          tenantId,
          eventType: "screening.result_amended",
          aggregateType: "screening_order",
          aggregateId: params.result.screeningOrderId,
          correlationId: corrId,
          payloadJson: buildPrivacySafeResultNotificationPayload(params.result.screeningOrderId)
        });

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "RESULT_AMENDED",
          resourceType: "result",
          resourceId: params.result.id,
          newState: `v${newVersionNum}`,
          reasonCode: params.correctionReasonCode,
          correlationId: corrId,
          metadataJson: { previousVersionId: params.latestVersion.id, newVersionNumber: newVersionNum }
        });

        return { result: updatedResult!, version: verRow! };
      }
    );
  }

  async listStudentReleasedResults(actor: SessionActor) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const resRows = await tx
          .select({
            id: results.id,
            screeningOrderId: results.screeningOrderId,
            stage: results.stage,
            confirmatoryMethod: results.confirmatoryMethod,
            currentVersionNumber: results.currentVersionNumber,
            releasedAtUtc: results.releasedAtUtc
          })
          .from(results)
          .where(
            and(
              eq(results.tenantId, tenantId),
              eq(results.studentUserId, actor.userId),
              eq(results.workflowStatus, "released")
            )
          )
          .orderBy(desc(results.releasedAtUtc));

        if (resRows.length === 0) return [];

        const versions = await tx
          .select()
          .from(resultVersions)
          .where(
            and(
              eq(resultVersions.tenantId, tenantId),
              inArray(
                resultVersions.resultId,
                resRows.map((r) => r.id)
              )
            )
          )
          .orderBy(desc(resultVersions.versionNumber));

        return resRows.map((r) => {
          const rVersions = versions.filter((v) => v.resultId === r.id);
          const current = rVersions.find((v) => v.versionNumber === r.currentVersionNumber) ?? rVersions[0]!;
          return {
            resultId: r.id,
            screeningOrderId: r.screeningOrderId,
            stage: r.stage,
            confirmatoryMethod: r.confirmatoryMethod,
            currentVersionNumber: r.currentVersionNumber,
            releasedAtUtc: r.releasedAtUtc,
            outcomeCode: current.outcomeCode,
            isAmendment: current.isAmendment,
            clinicalSummary: current.clinicalSummary,
            versionHistory: rVersions.map((v) => ({
              versionNumber: v.versionNumber,
              outcomeCode: v.outcomeCode,
              isAmendment: v.isAmendment,
              correctionReasonCode: v.correctionReasonCode,
              createdAtUtc: v.createdAtUtc
            })),
            supportNotice:
              "AP Care coordinates screening logistics only. For confidential health support, counselling, or to dispute/appeal a result, contact your Campus Health Centre or open a support ticket."
          };
        });
      }
    );
  }

  async getUniversityClinicalView(actor: SessionActor, studentId: string, purpose: string) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const orders = await tx
          .select({ id: screeningOrders.id, status: screeningOrders.status, programmeVersionId: screeningOrders.programmeVersionId })
          .from(screeningOrders)
          .where(and(eq(screeningOrders.tenantId, tenantId), eq(screeningOrders.studentId, studentId)));

        if (orders.length === 0) return null;

        const orderIds = orders.map((o) => o.id);
        const resRows = await tx
          .select()
          .from(results)
          .where(
            and(
              eq(results.tenantId, tenantId),
              inArray(results.screeningOrderId, orderIds),
              eq(results.workflowStatus, "released")
            )
          );

        const versions =
          resRows.length === 0
            ? []
            : await tx
                .select()
                .from(resultVersions)
                .where(
                  and(
                    eq(resultVersions.tenantId, tenantId),
                    inArray(
                      resultVersions.resultId,
                      resRows.map((r) => r.id)
                    )
                  )
                )
                .orderBy(desc(resultVersions.versionNumber));

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "RESULT_VIEWED",
          resourceType: "student",
          resourceId: studentId,
          reasonCode: purpose,
          correlationId: corrId,
          metadataJson: { purpose, orderCount: orders.length }
        });

        return {
          studentId,
          accessPurpose: purpose,
          orders,
          releasedResults: resRows.map((r) => {
            const latest = versions.find((v) => v.resultId === r.id && v.versionNumber === r.currentVersionNumber);
            return {
              resultId: r.id,
              stage: r.stage,
              confirmatoryMethod: r.confirmatoryMethod,
              versionNumber: r.currentVersionNumber,
              outcomeCode: latest?.outcomeCode ?? null,
              isAmendment: latest?.isAmendment ?? false,
              releasedAtUtc: r.releasedAtUtc
            };
          })
        };
      }
    );
  }
}
