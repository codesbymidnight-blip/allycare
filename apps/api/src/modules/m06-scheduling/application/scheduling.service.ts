import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import { z } from "zod";
import { DomainError, notFoundAntiEnumError } from "../../../shared/errors/domain-error.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { PolicyEngine } from "../../../shared/security/policy.engine.js";
import { ProgrammeFacade } from "../../m03-programme/application/programme.facade.js";
import { OnboardingFacade } from "../../m04-onboarding/application/onboarding.facade.js";
import { generateSlotWindowsWat } from "../domain/scheduling.policy.js";
import { SchedulingRepository } from "../infrastructure/scheduling.repository.js";

const createTemplateSchema = z.object({
  programmeVersionId: z.string().uuid(),
  partnerLabId: z.string().uuid(),
  labLocationId: z.string().uuid(),
  dayOfWeekMask: z.array(z.number().int().min(0).max(6)).min(1),
  startMinuteWat: z.number().int().min(0).max(1439),
  endMinuteWat: z.number().int().min(1).max(1440),
  slotDurationMinutes: z.number().int().min(10).max(240),
  capacityPerSlot: z.number().int().min(1).max(200),
  blackoutDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).default([])
});

const generateSlotsSchema = z.object({
  templateId: z.string().uuid(),
  fromDateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  toDateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
});

const bookSchema = z.object({
  slotId: z.string().uuid()
});

const rescheduleSchema = z.object({
  newSlotId: z.string().uuid()
});

const attendanceSchema = z.object({
  outcome: z.enum(["attended", "no_show"])
});

@Injectable()
export class SchedulingService {
  constructor(
    @Inject(SchedulingRepository) private readonly repo: SchedulingRepository,
    @Inject(ProgrammeFacade) private readonly programmeFacade: ProgrammeFacade,
    @Inject(OnboardingFacade) private readonly onboardingFacade: OnboardingFacade,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine
  ) {}

  async createTemplate(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "scheduling:template_manage");
    const parsed = createTemplateSchema.safeParse(input);
    if (!parsed.success || parsed.data.endMinuteWat <= parsed.data.startMinuteWat) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Slot Template",
        message: "Slot template payload failed validation."
      });
    }
    this.policy.assertCan(actor, "scheduling:template_manage", { resourceLabId: parsed.data.partnerLabId });
    return this.repo.createTemplate(actor, parsed.data);
  }

  async generateSlots(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "scheduling:template_manage");
    const parsed = generateSlotsSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Slot Generation Request",
        message: "templateId, fromDateIso, and toDateIso are required."
      });
    }
    const tpl = await this.repo.findTemplate(actor, parsed.data.templateId);
    if (!tpl) throw notFoundAntiEnumError();

    const windows = generateSlotWindowsWat({
      fromDateIso: parsed.data.fromDateIso,
      toDateIso: parsed.data.toDateIso,
      dayOfWeekMask: tpl.dayOfWeekMask,
      startMinuteWat: tpl.startMinuteWat,
      endMinuteWat: tpl.endMinuteWat,
      slotDurationMinutes: tpl.slotDurationMinutes,
      blackoutDates: tpl.blackoutDates
    });
    return this.repo.insertSlots(actor, tpl, windows);
  }

  async listOpenSlots(actor: SessionActor, query: { readonly labLocationId?: string | undefined; readonly fromUtc?: string | undefined; readonly toUtc?: string | undefined }) {
    this.policy.assertCan(actor, "scheduling:slot_read");
    return this.repo.listOpenSlots(actor, {
      labLocationId: query.labLocationId,
      fromUtc: query.fromUtc ? new Date(query.fromUtc) : undefined,
      toUtc: query.toUtc ? new Date(query.toUtc) : undefined
    });
  }

  async bookAppointment(actor: SessionActor, input: unknown, idempotencyKey?: string) {
    this.policy.assertCan(actor, "scheduling:book");
    const parsed = bookSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Booking Request",
        message: "slotId must be a valid UUID."
      });
    }

    const slotMeta = await this.repo.findSlotMeta(actor, parsed.data.slotId);
    if (!slotMeta) throw notFoundAntiEnumError();

    await this.programmeFacade.getPublishedVersionForBooking(actor, slotMeta.programmeVersionId);
    const studentId = await this.onboardingFacade.assertStudentBookingReady(actor, slotMeta.programmeVersionId);

    const res = await this.repo.bookSlotAtomic(actor, {
      studentId,
      slotId: parsed.data.slotId,
      idempotencyKey
    });
    if (res.kind === "not_found") throw notFoundAntiEnumError();
    if (res.kind === "slot_full") {
      throw new DomainError({
        code: ERROR_CODES.ERR_SLOT_FULL,
        status: 409,
        title: "Slot Capacity Reached",
        message: "The selected appointment slot is full. Please choose another time.",
        retryable: true
      });
    }
    if (res.kind === "duplicate_active") {
      throw new DomainError({
        code: ERROR_CODES.ERR_ACTIVE_APPOINTMENT_EXISTS,
        status: 409,
        title: "Active Appointment Exists",
        message: "You already hold an active appointment for this programme. Please reschedule instead."
      });
    }
    return res.appointment;
  }

  async reschedule(actor: SessionActor, appointmentId: string, input: unknown) {
    this.policy.assertCan(actor, "scheduling:reschedule");
    if (!z.string().uuid().safeParse(appointmentId).success) throw notFoundAntiEnumError();
    const parsed = rescheduleSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Reschedule Request",
        message: "newSlotId must be a valid UUID."
      });
    }

    const res = await this.repo.rescheduleAtomic(actor, {
      appointmentId,
      newSlotId: parsed.data.newSlotId,
      enforceCutoffHours: actor.role === "STUDENT" ? 24 : null
    });
    if (res.kind === "not_found") throw notFoundAntiEnumError();
    if (res.kind === "slot_full") {
      throw new DomainError({
        code: ERROR_CODES.ERR_SLOT_FULL,
        status: 409,
        title: "Slot Capacity Reached",
        message: "The selected replacement slot is full.",
        retryable: true
      });
    }
    if (res.kind === "cutoff_passed") {
      throw new DomainError({
        code: ERROR_CODES.ERR_APPOINTMENT_CUTOFF_PASSED,
        status: 422,
        title: "Reschedule Window Passed",
        message: "Appointments cannot be self-rescheduled within 24 hours of start time."
      });
    }
    if (res.kind === "invalid_state") {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 409,
        title: "Invalid State Transition",
        message: "Only booked appointments can be rescheduled."
      });
    }
    return res.appointment;
  }

  async cancel(actor: SessionActor, appointmentId: string) {
    this.policy.assertCan(actor, "scheduling:reschedule");
    if (!z.string().uuid().safeParse(appointmentId).success) throw notFoundAntiEnumError();
    const res = await this.repo.cancelAtomic(actor, appointmentId);
    if (!res) throw notFoundAntiEnumError();
    if (res.kind === "invalid_state") {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 409,
        title: "Invalid State Transition",
        message: "Only booked appointments can be cancelled."
      });
    }
    return res.appointment;
  }

  async markAttendance(actor: SessionActor, appointmentId: string, input: unknown) {
    this.policy.assertCan(actor, "scheduling:attendance");
    if (!z.string().uuid().safeParse(appointmentId).success) throw notFoundAntiEnumError();
    const parsed = attendanceSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Attendance Outcome",
        message: "outcome must be attended or no_show."
      });
    }
    const res = await this.repo.markAttendance(actor, appointmentId, parsed.data.outcome);
    if (!res) throw notFoundAntiEnumError();
    if (res.kind === "invalid_state") {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 409,
        title: "Invalid State Transition",
        message: "Attendance can only be marked on booked appointments."
      });
    }
    return res.appointment;
  }
}
