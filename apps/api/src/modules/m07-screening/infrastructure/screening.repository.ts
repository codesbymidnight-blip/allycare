import { Inject, Injectable } from "@nestjs/common";
import {
  auditEvents,
  chainOfCustodyEvents,
  outboxEvents,
  screeningOrders,
  specimens,
  withTenantTransaction
} from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { and, desc, eq } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import type { CocEventType, OrderStatus, RejectionReasonCode, SpecimenType } from "../domain/screening.policy.js";

@Injectable()
export class ScreeningRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async createOrder(
    actor: SessionActor,
    params: {
      readonly studentId: string;
      readonly studentUserId: string | null;
      readonly programmeVersionId: string;
      readonly authorisationId: string;
      readonly appointmentId: string | null;
      readonly assignedLabId: string;
      readonly confirmatoryLabId: string | null;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const id = generateUuidV7();
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [created] = await tx
          .insert(screeningOrders)
          .values({
            id,
            tenantId,
            studentId: params.studentId,
            studentUserId: params.studentUserId,
            programmeVersionId: params.programmeVersionId,
            authorisationId: params.authorisationId,
            appointmentId: params.appointmentId,
            assignedLabId: params.assignedLabId,
            confirmatoryLabId: params.confirmatoryLabId,
            status: "created",
            recollectionCount: 0,
            recollectionFeeWaived: true,
            isSynthetic: true
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "SCREENING_ORDER_CREATED",
          resourceType: "screening_order",
          resourceId: id,
          newState: "created",
          correlationId: corrId,
          metadataJson: { assignedLabId: params.assignedLabId }
        });
        return created!;
      }
    );
  }

  async findOrderById(actor: SessionActor, orderId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [order] = await tx
          .select()
          .from(screeningOrders)
          .where(and(eq(screeningOrders.id, orderId), eq(screeningOrders.tenantId, tenantId)))
          .limit(1);
        if (!order) return null;

        const specRows =
          actor.role === "STUDENT" || actor.role === "OPS_SUPPORT"
            ? []
            : await tx
                .select({
                  id: specimens.id,
                  specimenCode: specimens.specimenCode,
                  specimenType: specimens.specimenType,
                  collectionStatus: specimens.collectionStatus,
                  rejectionReasonCode: specimens.rejectionReasonCode,
                  splitSample: specimens.splitSample,
                  collectedAtUtc: specimens.collectedAtUtc
                })
                .from(specimens)
                .where(and(eq(specimens.tenantId, tenantId), eq(specimens.screeningOrderId, orderId)))
                .orderBy(desc(specimens.createdAtUtc));

        return { order, specimens: specRows };
      }
    );
  }

  async findSpecimenById(actor: SessionActor, specimenId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [row] = await tx
          .select()
          .from(specimens)
          .where(and(eq(specimens.id, specimenId), eq(specimens.tenantId, tenantId)))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async checkInAndAssignSpecimen(
    actor: SessionActor,
    params: {
      readonly orderId: string;
      readonly specimenCode: string;
      readonly specimenType: SpecimenType;
      readonly splitSample: boolean;
      readonly idVerified: boolean;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [order] = await tx
          .select()
          .from(screeningOrders)
          .where(and(eq(screeningOrders.id, params.orderId), eq(screeningOrders.tenantId, tenantId)))
          .limit(1);
        if (!order) return null;

        const specimenId = generateUuidV7();
        const [specimen] = await tx
          .insert(specimens)
          .values({
            id: specimenId,
            tenantId,
            screeningOrderId: order.id,
            partnerLabId: actor.providerLabId!,
            specimenCode: params.specimenCode,
            specimenType: params.specimenType,
            splitSample: params.splitSample,
            collectionStatus: "assigned"
          })
          .returning();

        const [updatedOrder] = await tx
          .update(screeningOrders)
          .set({ status: "checked_in", version: order.version + 1, updatedAtUtc: new Date() })
          .where(eq(screeningOrders.id, order.id))
          .returning();

        await tx.insert(chainOfCustodyEvents).values({
          id: generateUuidV7(),
          tenantId,
          screeningOrderId: order.id,
          specimenId,
          partnerLabId: actor.providerLabId!,
          eventType: "check_in_assigned",
          actorUserId: actor.userId,
          sealIntact: true,
          notes: params.idVerified ? "Identity verified at check-in; pseudonymised code issued." : null,
          correlationId: corrId
        });

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "ORDER_CHECKED_IN",
          resourceType: "screening_order",
          resourceId: order.id,
          priorState: order.status,
          newState: "checked_in",
          correlationId: corrId,
          metadataJson: { specimenCode: params.specimenCode }
        });

        return { order: updatedOrder!, specimen: specimen! };
      }
    );
  }

  async recordCollectionDecision(
    actor: SessionActor,
    params: {
      readonly specimen: typeof specimens.$inferSelect;
      readonly nextOrderStatus: OrderStatus;
      readonly collectionStatus: "collected" | "rejected";
      readonly sealBarcode?: string | null | undefined;
      readonly temperatureOk?: boolean | null | undefined;
      readonly rejectionReasonCode?: RejectionReasonCode | null | undefined;
      readonly rejectionNote?: string | null | undefined;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [order] = await tx
          .select()
          .from(screeningOrders)
          .where(and(eq(screeningOrders.id, params.specimen.screeningOrderId), eq(screeningOrders.tenantId, tenantId)))
          .limit(1);
        if (!order) return null;

        const [updatedSpec] = await tx
          .update(specimens)
          .set({
            collectionStatus: params.collectionStatus,
            sealBarcode: params.sealBarcode ?? params.specimen.sealBarcode,
            temperatureOk: params.temperatureOk ?? params.specimen.temperatureOk,
            rejectionReasonCode: params.collectionStatus === "rejected" ? (params.rejectionReasonCode ?? null) : null,
            rejectionNote: params.collectionStatus === "rejected" ? (params.rejectionNote ?? null) : null,
            collectedByUserId: actor.userId,
            collectedAtUtc: new Date(),
            version: params.specimen.version + 1,
            updatedAtUtc: new Date()
          })
          .where(eq(specimens.id, params.specimen.id))
          .returning();

        const [updatedOrder] = await tx
          .update(screeningOrders)
          .set({
            status: params.nextOrderStatus,
            recollectionCount:
              params.collectionStatus === "rejected" ? order.recollectionCount + 1 : order.recollectionCount,
            recollectionFeeWaived: true,
            version: order.version + 1,
            updatedAtUtc: new Date()
          })
          .where(eq(screeningOrders.id, order.id))
          .returning();

        await tx.insert(chainOfCustodyEvents).values({
          id: generateUuidV7(),
          tenantId,
          screeningOrderId: order.id,
          specimenId: params.specimen.id,
          partnerLabId: actor.providerLabId!,
          eventType: params.collectionStatus === "rejected" ? "rejected" : "collected",
          actorUserId: actor.userId,
          sealIntact: params.rejectionReasonCode === "seal_compromised" ? false : true,
          notes:
            params.collectionStatus === "rejected"
              ? `Specimen rejected (${params.rejectionReasonCode}); recollection queued with fee waived.`
              : "Specimen collected.",
          correlationId: corrId
        });

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: params.collectionStatus === "rejected" ? "SPECIMEN_REJECTED" : "SPECIMEN_COLLECTED",
          resourceType: "specimen",
          resourceId: params.specimen.id,
          priorState: params.specimen.collectionStatus,
          newState: params.collectionStatus,
          reasonCode: params.rejectionReasonCode ?? null,
          correlationId: corrId,
          metadataJson: { specimenCode: params.specimen.specimenCode }
        });

        if (params.collectionStatus === "rejected") {
          await tx.insert(outboxEvents).values({
            id: generateUuidV7(),
            tenantId,
            eventType: "specimen.recollection_required",
            aggregateType: "screening_order",
            aggregateId: order.id,
            correlationId: corrId,
            payloadJson: { screeningOrderId: order.id, actionRequired: "rebooking" }
          });
        }

        return { order: updatedOrder!, specimen: updatedSpec! };
      }
    );
  }

  async appendCustodyEvent(
    actor: SessionActor,
    params: {
      readonly specimen: typeof specimens.$inferSelect;
      readonly eventType: CocEventType;
      readonly sealIntact: boolean;
      readonly courierRef?: string | null | undefined;
      readonly notes?: string | null | undefined;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [event] = await tx
          .insert(chainOfCustodyEvents)
          .values({
            id: generateUuidV7(),
            tenantId,
            screeningOrderId: params.specimen.screeningOrderId,
            specimenId: params.specimen.id,
            partnerLabId: actor.providerLabId!,
            eventType: params.eventType,
            actorUserId: actor.userId,
            sealIntact: params.sealIntact,
            courierRef: params.courierRef ?? null,
            notes: params.notes ?? null,
            correlationId: corrId
          })
          .returning();

        if (params.eventType === "dispatched_confirmatory" || params.eventType === "received_confirmatory") {
          await tx
            .update(specimens)
            .set({ collectionStatus: params.eventType, updatedAtUtc: new Date() })
            .where(eq(specimens.id, params.specimen.id));
        }

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "COC_EVENT_APPENDED",
          resourceType: "specimen",
          resourceId: params.specimen.id,
          newState: params.eventType,
          correlationId: corrId,
          metadataJson: { specimenCode: params.specimen.specimenCode, sealIntact: params.sealIntact }
        });

        return event!;
      }
    );
  }

  async listConfirmatoryReferrals(actor: SessionActor) {
    const tenantId = actor.activeTenantId!;
    const labId = actor.providerLabId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId },
      async (tx) => {
        const rows = await tx
          .select({
            orderId: screeningOrders.id,
            programmeVersionId: screeningOrders.programmeVersionId,
            status: screeningOrders.status,
            assignedLabId: screeningOrders.assignedLabId,
            confirmatoryLabId: screeningOrders.confirmatoryLabId,
            updatedAtUtc: screeningOrders.updatedAtUtc,
            specimenId: specimens.id,
            specimenCode: specimens.specimenCode,
            specimenType: specimens.specimenType,
            collectionStatus: specimens.collectionStatus
          })
          .from(screeningOrders)
          .innerJoin(
            specimens,
            and(
              eq(specimens.tenantId, screeningOrders.tenantId),
              eq(specimens.screeningOrderId, screeningOrders.id)
            )
          )
          .where(
            and(
              eq(screeningOrders.tenantId, tenantId),
              eq(screeningOrders.confirmatoryLabId, labId),
              eq(screeningOrders.status, "confirmatory_required")
            )
          )
          .orderBy(desc(screeningOrders.updatedAtUtc))
          .limit(100);
        return rows;
      }
    );
  }

  async updateOrderStatusInternal(
    actor: SessionActor,
    params: {
      readonly orderId: string;
      readonly nextStatus: OrderStatus;
      readonly confirmatoryLabId?: string | null | undefined;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: "SYSTEM_WORKER" },
      async (tx) => {
        const [existing] = await tx
          .select()
          .from(screeningOrders)
          .where(and(eq(screeningOrders.id, params.orderId), eq(screeningOrders.tenantId, tenantId)))
          .limit(1);
        if (!existing) return null;
        const [updated] = await tx
          .update(screeningOrders)
          .set({
            status: params.nextStatus,
            confirmatoryLabId: params.confirmatoryLabId ?? existing.confirmatoryLabId,
            version: existing.version + 1,
            updatedAtUtc: new Date()
          })
          .where(eq(screeningOrders.id, params.orderId))
          .returning();
        return updated ?? null;
      }
    );
  }
}
