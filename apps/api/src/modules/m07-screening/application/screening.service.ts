import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import { z } from "zod";
import { DomainError, notFoundAntiEnumError } from "../../../shared/errors/domain-error.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import { ProgrammeFacade } from "../../m03-programme/application/programme.facade.js";
import { OnboardingFacade } from "../../m04-onboarding/application/onboarding.facade.js";
import { SchedulingFacade } from "../../m06-scheduling/application/scheduling.facade.js";
import {
  COC_EVENT_TYPES,
  REJECTION_REASON_CODES,
  SPECIMEN_TYPES,
  canTransitionOrder,
  evaluateSpecimenCollectionDecision,
  generatePseudonymisedSpecimenCode,
  isValidNonPiiSpecimenCode,
  type OrderStatus
} from "../domain/screening.policy.js";
import { ScreeningRepository } from "../infrastructure/screening.repository.js";

const createOrderSchema = z.object({
  appointmentId: z.string().uuid()
});

const checkInSchema = z.object({
  specimenCode: z.string().trim().optional(),
  specimenType: z.enum(SPECIMEN_TYPES).default("urine"),
  splitSample: z.boolean().default(false),
  idVerified: z.literal(true)
});

const collectionSchema = z.object({
  action: z.enum(["collected", "rejected"]),
  sealBarcode: z.string().trim().min(3).max(64).nullable().optional(),
  temperatureOk: z.boolean().nullable().optional(),
  rejectionReasonCode: z.enum(REJECTION_REASON_CODES).nullable().optional(),
  rejectionNote: z.string().trim().max(300).nullable().optional()
});

const custodyEventSchema = z.object({
  eventType: z.enum(COC_EVENT_TYPES),
  sealIntact: z.boolean(),
  courierRef: z.string().trim().max(80).nullable().optional(),
  notes: z.string().trim().max(300).nullable().optional()
});

@Injectable()
export class ScreeningService {
  constructor(
    @Inject(ScreeningRepository) private readonly repo: ScreeningRepository,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine,
    @Inject(ProgrammeFacade) private readonly programmeFacade: ProgrammeFacade,
    @Inject(OnboardingFacade) private readonly onboardingFacade: OnboardingFacade,
    @Inject(SchedulingFacade) private readonly schedulingFacade: SchedulingFacade
  ) {}

  async createOrder(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "screening_order:create");
    const parsed = createOrderSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Order Request",
        message: "A valid appointmentId UUID is required."
      });
    }

    const appt = await this.schedulingFacade.getAppointmentForOrder(actor, parsed.data.appointmentId);
    if (!appt) throw notFoundAntiEnumError();
    this.policy.assertCan(actor, "screening_order:create", { resourceLabId: appt.partnerLabId });

    const authInfo = await this.onboardingFacade.resolveAuthorisationForOrder(
      actor,
      appt.studentId,
      appt.programmeVersionId
    );
    if (!authInfo) {
      throw new DomainError({
        code: ERROR_CODES.ERR_AUTHORISATION_REQUIRED,
        status: 422,
        title: "Authorisation Required",
        message: "Cannot open screening order without recorded student privacy notice authorisation."
      });
    }

    const progCfg = await this.programmeFacade.getVersionClinicalConfig(actor, appt.programmeVersionId);
    return this.repo.createOrder(actor, {
      studentId: appt.studentId,
      studentUserId: authInfo.studentUserId ?? appt.studentUserId,
      programmeVersionId: appt.programmeVersionId,
      authorisationId: authInfo.authorisationId,
      appointmentId: appt.id,
      assignedLabId: appt.partnerLabId,
      confirmatoryLabId: progCfg.confirmatoryLabIds[0] ?? null
    });
  }

  async getOrder(actor: SessionActor, orderId: string) {
    this.policy.assertCan(actor, "screening_order:read");
    if (!z.string().uuid().safeParse(orderId).success) throw notFoundAntiEnumError();

    const found = await this.repo.findOrderById(actor, orderId);
    if (!found) throw notFoundAntiEnumError();

    // Role-shaped DTO: OPS_SUPPORT sees strictly non-clinical stage/reference metadata!
    if (actor.role === "OPS_SUPPORT") {
      return {
        id: found.order.id,
        status: found.order.status,
        programmeVersionId: found.order.programmeVersionId,
        recollectionCount: found.order.recollectionCount,
        recollectionFeeWaived: found.order.recollectionFeeWaived,
        updatedAtUtc: found.order.updatedAtUtc
      };
    }

    if (actor.role === "STUDENT") {
      this.policy.assertCan(actor, "screening_order:read", {
        resourceStudentUserId: found.order.studentUserId ?? ""
      });
      return {
        id: found.order.id,
        status: found.order.status,
        programmeVersionId: found.order.programmeVersionId,
        recollectionFeeWaived: found.order.recollectionFeeWaived,
        updatedAtUtc: found.order.updatedAtUtc
      };
    }

    return {
      order: found.order,
      specimens: found.specimens
    };
  }

  async checkInOrder(actor: SessionActor, orderId: string, input: unknown) {
    this.policy.assertCan(actor, "screening_order:check_in");
    if (!z.string().uuid().safeParse(orderId).success) throw notFoundAntiEnumError();
    const parsed = checkInSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Check-In Request",
        message: "idVerified must be true and specimenType must be valid."
      });
    }

    const found = await this.repo.findOrderById(actor, orderId);
    if (!found) throw notFoundAntiEnumError();
    this.policy.assertCan(actor, "screening_order:check_in", { resourceLabId: found.order.assignedLabId });

    if (!canTransitionOrder(found.order.status as OrderStatus, "checked_in")) {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 409,
        title: "Invalid Check-In Transition",
        message: `Cannot check in order from state '${found.order.status}'.`
      });
    }

    const code = parsed.data.specimenCode ?? generatePseudonymisedSpecimenCode();
    if (!isValidNonPiiSpecimenCode(code)) {
      throw new DomainError({
        code: ERROR_CODES.ERR_SPECIMEN_CODE_INVALID,
        status: 422,
        title: "Invalid Specimen Code",
        message: "Specimen barcode must match pseudonymised non-PII format SP-<alphanumeric>."
      });
    }

    const res = await this.repo.checkInAndAssignSpecimen(actor, {
      orderId,
      specimenCode: code,
      specimenType: parsed.data.specimenType,
      splitSample: parsed.data.splitSample,
      idVerified: parsed.data.idVerified
    });
    if (!res) throw notFoundAntiEnumError();
    return res;
  }

  async recordCollection(actor: SessionActor, specimenId: string, input: unknown) {
    this.policy.assertCan(actor, "specimen:collect");
    if (!z.string().uuid().safeParse(specimenId).success) throw notFoundAntiEnumError();
    const parsed = collectionSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Collection Request",
        message: "Collection payload failed validation."
      });
    }

    const specimen = await this.repo.findSpecimenById(actor, specimenId);
    if (!specimen) throw notFoundAntiEnumError();
    this.policy.assertCan(actor, "specimen:collect", { resourceLabId: specimen.partnerLabId });

    const decision = evaluateSpecimenCollectionDecision({
      action: parsed.data.action,
      rejectionReasonCode: parsed.data.rejectionReasonCode
    });
    if (!decision.ok) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 422,
        title: "Rejection Reason Required",
        message: decision.message
      });
    }

    const res = await this.repo.recordCollectionDecision(actor, {
      specimen,
      nextOrderStatus: decision.nextOrderStatus,
      collectionStatus: decision.collectionStatus,
      sealBarcode: parsed.data.sealBarcode,
      temperatureOk: parsed.data.temperatureOk,
      rejectionReasonCode: parsed.data.rejectionReasonCode,
      rejectionNote: parsed.data.rejectionNote
    });
    if (!res) throw notFoundAntiEnumError();
    return res;
  }

  async appendCustodyEvent(actor: SessionActor, specimenId: string, input: unknown) {
    this.policy.assertCan(actor, "specimen:custody_append");
    if (!z.string().uuid().safeParse(specimenId).success) throw notFoundAntiEnumError();
    const parsed = custodyEventSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Custody Event",
        message: "Chain-of-custody event payload failed validation."
      });
    }

    const specimen = await this.repo.findSpecimenById(actor, specimenId);
    if (!specimen) throw notFoundAntiEnumError();

    // Either assigned primary lab or assigned confirmatory lab may append CoC handoff events.
    const foundOrder = await this.repo.findOrderById(actor, specimen.screeningOrderId);
    if (!foundOrder) throw notFoundAntiEnumError();
    const allowedLabs = [foundOrder.order.assignedLabId, foundOrder.order.confirmatoryLabId].filter(Boolean);
    if (!actor.providerLabId || !allowedLabs.includes(actor.providerLabId)) {
      throw notFoundAntiEnumError();
    }

    return this.repo.appendCustodyEvent(actor, {
      specimen,
      eventType: parsed.data.eventType,
      sealIntact: parsed.data.sealIntact,
      courierRef: parsed.data.courierRef,
      notes: parsed.data.notes
    });
  }

  async listReferrals(actor: SessionActor) {
    this.policy.assertCan(actor, "referral:read");
    return this.repo.listConfirmatoryReferrals(actor);
  }

  async getOrderBundleForResults(actor: SessionActor, orderId: string) {
    return this.repo.findOrderById(actor, orderId);
  }

  async updateOrderStatusForResults(
    actor: SessionActor,
    orderId: string,
    nextStatus: OrderStatus,
    confirmatoryLabId?: string | null
  ) {
    return this.repo.updateOrderStatusInternal(actor, { orderId, nextStatus, confirmatoryLabId });
  }
}
