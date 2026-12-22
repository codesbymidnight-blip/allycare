import { Inject, Injectable } from "@nestjs/common";
import {
  appointments,
  appointmentSlots,
  auditEvents,
  outboxEvents,
  slotTemplates,
  withTenantTransaction
} from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import type { GeneratedSlotWindow } from "../domain/scheduling.policy.js";

@Injectable()
export class SchedulingRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async createTemplate(
    actor: SessionActor,
    params: {
      readonly programmeVersionId: string;
      readonly partnerLabId: string;
      readonly labLocationId: string;
      readonly dayOfWeekMask: readonly number[];
      readonly startMinuteWat: number;
      readonly endMinuteWat: number;
      readonly slotDurationMinutes: number;
      readonly capacityPerSlot: number;
      readonly blackoutDates: readonly string[];
    }
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [created] = await tx
          .insert(slotTemplates)
          .values({
            id: generateUuidV7(),
            tenantId,
            programmeVersionId: params.programmeVersionId,
            partnerLabId: params.partnerLabId,
            labLocationId: params.labLocationId,
            dayOfWeekMask: [...params.dayOfWeekMask],
            startMinuteWat: params.startMinuteWat,
            endMinuteWat: params.endMinuteWat,
            slotDurationMinutes: params.slotDurationMinutes,
            capacityPerSlot: params.capacityPerSlot,
            blackoutDates: [...params.blackoutDates],
            status: "active"
          })
          .returning();
        return created;
      }
    );
  }

  async findTemplate(actor: SessionActor, templateId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [row] = await tx
          .select()
          .from(slotTemplates)
          .where(and(eq(slotTemplates.id, templateId), eq(slotTemplates.tenantId, tenantId)))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async insertSlots(
    actor: SessionActor,
    tpl: typeof slotTemplates.$inferSelect,
    windows: readonly GeneratedSlotWindow[]
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const created = [];
        for (const w of windows) {
          const [row] = await tx
            .insert(appointmentSlots)
            .values({
              id: generateUuidV7(),
              tenantId,
              programmeVersionId: tpl.programmeVersionId,
              partnerLabId: tpl.partnerLabId,
              labLocationId: tpl.labLocationId,
              templateId: tpl.id,
              slotStartUtc: w.slotStartUtc,
              slotEndUtc: w.slotEndUtc,
              capacity: tpl.capacityPerSlot,
              bookedCount: 0,
              status: "open"
            })
            .onConflictDoNothing()
            .returning();
          if (row) created.push(row);
        }
        return created;
      }
    );
  }

  async listOpenSlots(
    actor: SessionActor,
    params: { readonly labLocationId?: string | undefined; readonly fromUtc?: Date | undefined; readonly toUtc?: Date | undefined }
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const filters = [eq(appointmentSlots.tenantId, tenantId), eq(appointmentSlots.status, "open")];
        if (params.labLocationId) filters.push(eq(appointmentSlots.labLocationId, params.labLocationId));
        if (params.fromUtc) filters.push(gte(appointmentSlots.slotStartUtc, params.fromUtc));
        if (params.toUtc) filters.push(lte(appointmentSlots.slotStartUtc, params.toUtc));

        return tx
          .select()
          .from(appointmentSlots)
          .where(and(...filters))
          .orderBy(asc(appointmentSlots.slotStartUtc))
          .limit(100);
      }
    );
  }

  /**
   * Concurrency-safe booking using pessimistic `SELECT ... FOR UPDATE` row lock
   * plus DB `CHECK (booked_count <= capacity)` invariant (FR-025, NFR-010).
   */
  async bookSlotAtomic(
    actor: SessionActor,
    params: {
      readonly studentId: string;
      readonly slotId: string;
      readonly idempotencyKey?: string | undefined;
    }
  ): Promise<
    | { readonly kind: "ok"; readonly appointment: typeof appointments.$inferSelect }
    | { readonly kind: "not_found" }
    | { readonly kind: "slot_full" }
    | { readonly kind: "duplicate_active" }
  > {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        if (params.idempotencyKey) {
          const [replay] = await tx
            .select()
            .from(appointments)
            .where(and(eq(appointments.tenantId, tenantId), eq(appointments.idempotencyKey, params.idempotencyKey)))
            .limit(1);
          if (replay) return { kind: "ok" as const, appointment: replay };
        }

        // Acquire row-level exclusive lock on the target slot!
        const locked = await tx.execute(sql`
          SELECT id, tenant_id, programme_version_id, partner_lab_id, lab_location_id,
                 slot_start_utc, slot_end_utc, capacity, booked_count, status
          FROM appointment_slots
          WHERE id = ${params.slotId} AND tenant_id = ${tenantId}
          FOR UPDATE
        `);
        const slot = locked.rows[0] as {
          id: string;
          programme_version_id: string;
          partner_lab_id: string;
          lab_location_id: string;
          slot_start_utc: string | Date;
          slot_end_utc: string | Date;
          capacity: number;
          booked_count: number;
          status: string;
        } | undefined;

        if (!slot || slot.status !== "open") return { kind: "not_found" as const };
        if (Number(slot.booked_count) >= Number(slot.capacity)) return { kind: "slot_full" as const };

        // Check one active booking per student + programme version
        const [activeExisting] = await tx
          .select({ id: appointments.id })
          .from(appointments)
          .where(
            and(
              eq(appointments.tenantId, tenantId),
              eq(appointments.studentId, params.studentId),
              eq(appointments.programmeVersionId, slot.programme_version_id),
              sql`${appointments.status} IN ('booked', 'attended')`
            )
          )
          .limit(1);
        if (activeExisting) return { kind: "duplicate_active" as const };

        const apptId = generateUuidV7();
        const corrId = getCorrelationId();
        const [appt] = await tx
          .insert(appointments)
          .values({
            id: apptId,
            tenantId,
            studentId: params.studentId,
            studentUserId: actor.userId,
            programmeVersionId: slot.programme_version_id,
            partnerLabId: slot.partner_lab_id,
            labLocationId: slot.lab_location_id,
            slotId: slot.id,
            status: "booked",
            scheduledStartUtc: new Date(slot.slot_start_utc),
            scheduledEndUtc: new Date(slot.slot_end_utc),
            idempotencyKey: params.idempotencyKey ?? null
          })
          .returning();

        await tx
          .update(appointmentSlots)
          .set({ bookedCount: sql`${appointmentSlots.bookedCount} + 1` })
          .where(eq(appointmentSlots.id, slot.id));

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "APPOINTMENT_BOOKED",
          resourceType: "appointment",
          resourceId: apptId,
          newState: "booked",
          correlationId: corrId,
          metadataJson: { slotId: slot.id }
        });

        await tx.insert(outboxEvents).values({
          id: generateUuidV7(),
          tenantId,
          eventType: "appointment.booked",
          aggregateType: "appointment",
          aggregateId: apptId,
          correlationId: corrId,
          payloadJson: { appointmentId: apptId }
        });

        return { kind: "ok" as const, appointment: appt! };
      }
    );
  }

  /**
   * Deadlock-free atomic reschedule locking old & new slots in ascending UUID order (FR-026).
   */
  async rescheduleAtomic(
    actor: SessionActor,
    params: { readonly appointmentId: string; readonly newSlotId: string; readonly enforceCutoffHours: number | null }
  ): Promise<
    | { readonly kind: "ok"; readonly appointment: typeof appointments.$inferSelect }
    | { readonly kind: "not_found" }
    | { readonly kind: "slot_full" }
    | { readonly kind: "cutoff_passed" }
    | { readonly kind: "invalid_state" }
  > {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [oldAppt] = await tx
          .select()
          .from(appointments)
          .where(and(eq(appointments.id, params.appointmentId), eq(appointments.tenantId, tenantId)))
          .limit(1);
        if (!oldAppt) return { kind: "not_found" as const };
        if (oldAppt.status !== "booked") return { kind: "invalid_state" as const };
        if (oldAppt.slotId === params.newSlotId) return { kind: "ok" as const, appointment: oldAppt };

        if (
          params.enforceCutoffHours !== null &&
          oldAppt.scheduledStartUtc.getTime() - Date.now() < params.enforceCutoffHours * 3_600_000
        ) {
          return { kind: "cutoff_passed" as const };
        }

        // Deterministic ascending UUID lock order prevents A->B / B->A deadlocks!
        const [firstId, secondId] = [oldAppt.slotId, params.newSlotId].sort();
        const locked = await tx.execute(sql`
          SELECT id, programme_version_id, partner_lab_id, lab_location_id,
                 slot_start_utc, slot_end_utc, capacity, booked_count, status
          FROM appointment_slots
          WHERE tenant_id = ${tenantId} AND id IN (${firstId}, ${secondId})
          ORDER BY id ASC
          FOR UPDATE
        `);
        const newSlot = locked.rows.find((r) => r.id === params.newSlotId) as {
          id: string;
          programme_version_id: string;
          partner_lab_id: string;
          lab_location_id: string;
          slot_start_utc: string | Date;
          slot_end_utc: string | Date;
          capacity: number;
          booked_count: number;
          status: string;
        } | undefined;

        if (!newSlot || newSlot.status !== "open") return { kind: "not_found" as const };
        if (Number(newSlot.booked_count) >= Number(newSlot.capacity)) return { kind: "slot_full" as const };

        await tx
          .update(appointments)
          .set({ status: "rescheduled", version: oldAppt.version + 1, updatedAtUtc: new Date() })
          .where(eq(appointments.id, oldAppt.id));

        await tx
          .update(appointmentSlots)
          .set({ bookedCount: sql`GREATEST(0, ${appointmentSlots.bookedCount} - 1)` })
          .where(eq(appointmentSlots.id, oldAppt.slotId));

        await tx
          .update(appointmentSlots)
          .set({ bookedCount: sql`${appointmentSlots.bookedCount} + 1` })
          .where(eq(appointmentSlots.id, newSlot.id));

        const newApptId = generateUuidV7();
        const [created] = await tx
          .insert(appointments)
          .values({
            id: newApptId,
            tenantId,
            studentId: oldAppt.studentId,
            studentUserId: oldAppt.studentUserId,
            programmeVersionId: newSlot.programme_version_id,
            partnerLabId: newSlot.partner_lab_id,
            labLocationId: newSlot.lab_location_id,
            slotId: newSlot.id,
            rescheduledFromId: oldAppt.id,
            status: "booked",
            scheduledStartUtc: new Date(newSlot.slot_start_utc),
            scheduledEndUtc: new Date(newSlot.slot_end_utc)
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "APPOINTMENT_RESCHEDULED",
          resourceType: "appointment",
          resourceId: newApptId,
          priorState: oldAppt.slotId,
          newState: newSlot.id,
          correlationId: getCorrelationId(),
          metadataJson: { rescheduledFromId: oldAppt.id }
        });
        return { kind: "ok" as const, appointment: created! };
      }
    );
  }

  async cancelAtomic(actor: SessionActor, appointmentId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [appt] = await tx
          .select()
          .from(appointments)
          .where(and(eq(appointments.id, appointmentId), eq(appointments.tenantId, tenantId)))
          .limit(1);
        if (!appt) return null;
        if (appt.status !== "booked") return { kind: "invalid_state" as const };

        await tx.execute(sql`SELECT id FROM appointment_slots WHERE id = ${appt.slotId} AND tenant_id = ${tenantId} FOR UPDATE`);
        const [updated] = await tx
          .update(appointments)
          .set({ status: "cancelled", version: appt.version + 1, updatedAtUtc: new Date() })
          .where(eq(appointments.id, appt.id))
          .returning();

        await tx
          .update(appointmentSlots)
          .set({ bookedCount: sql`GREATEST(0, ${appointmentSlots.bookedCount} - 1)` })
          .where(eq(appointmentSlots.id, appt.slotId));

        return { kind: "ok" as const, appointment: updated! };
      }
    );
  }

  async markAttendance(actor: SessionActor, appointmentId: string, outcome: "attended" | "no_show") {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [appt] = await tx
          .select()
          .from(appointments)
          .where(and(eq(appointments.id, appointmentId), eq(appointments.tenantId, tenantId)))
          .limit(1);
        if (!appt) return null;
        if (appt.status !== "booked") return { kind: "invalid_state" as const };

        const [updated] = await tx
          .update(appointments)
          .set({
            status: outcome,
            attendanceMarkedByUserId: actor.userId,
            attendanceMarkedAtUtc: new Date(),
            version: appt.version + 1,
            updatedAtUtc: new Date()
          })
          .where(eq(appointments.id, appt.id))
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: outcome === "attended" ? "APPOINTMENT_ATTENDED" : "APPOINTMENT_NO_SHOW",
          resourceType: "appointment",
          resourceId: appt.id,
          priorState: "booked",
          newState: outcome,
          correlationId: getCorrelationId(),
          metadataJson: {}
        });
        return { kind: "ok" as const, appointment: updated! };
      }
    );
  }

  async findSlotMeta(actor: SessionActor, slotId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [row] = await tx
          .select({ id: appointmentSlots.id, programmeVersionId: appointmentSlots.programmeVersionId })
          .from(appointmentSlots)
          .where(and(eq(appointmentSlots.id, slotId), eq(appointmentSlots.tenantId, tenantId)))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async findAppointmentForOrder(actor: SessionActor, appointmentId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const [row] = await tx
          .select({
            id: appointments.id,
            tenantId: appointments.tenantId,
            studentId: appointments.studentId,
            studentUserId: appointments.studentUserId,
            programmeVersionId: appointments.programmeVersionId,
            partnerLabId: appointments.partnerLabId,
            status: appointments.status
          })
          .from(appointments)
          .where(and(eq(appointments.id, appointmentId), eq(appointments.tenantId, tenantId)))
          .limit(1);
        return row ?? null;
      }
    );
  }
}
