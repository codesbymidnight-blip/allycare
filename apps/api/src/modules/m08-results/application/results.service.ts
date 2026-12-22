import { Inject, Injectable } from "@nestjs/common";
import { CLINICAL_ACCESS_PURPOSES, ERROR_CODES, type ClinicalAccessPurpose } from "@ap-care/shared";
import { z } from "zod";
import { DomainError, forbiddenError, notFoundAntiEnumError } from "../../../shared/errors/domain-error.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import { ProgrammeFacade } from "../../m03-programme/application/programme.facade.js";
import { ProviderFacade } from "../../m05-provider/application/provider.facade.js";
import { ScreeningFacade } from "../../m07-screening/application/screening.facade.js";
import {
  buildStigmaFreeClinicalSummary,
  CONFIRMATORY_METHODS,
  CORRECTION_REASON_CODES,
  evaluateAuthorisationStep,
  validateOutcomeForStage
} from "../domain/results.policy.js";
import { ResultsRepository } from "../infrastructure/results.repository.js";

const draftPreliminarySchema = z.object({
  specimenId: z.string().uuid(),
  outcomeCode: z.string().trim().min(1).max(64)
});

const draftConfirmatorySchema = z.object({
  specimenId: z.string().uuid(),
  confirmatoryMethod: z.enum(CONFIRMATORY_METHODS),
  outcomeCode: z.string().trim().min(1).max(64)
});

const amendmentSchema = z.object({
  outcomeCode: z.string().trim().min(1).max(64),
  correctionReasonCode: z.enum(CORRECTION_REASON_CODES),
  correctionNote: z.string().trim().min(5).max(500)
});

@Injectable()
export class ResultsService {
  constructor(
    @Inject(ResultsRepository) private readonly repo: ResultsRepository,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine,
    @Inject(ProgrammeFacade) private readonly programmeFacade: ProgrammeFacade,
    @Inject(ProviderFacade) private readonly providerFacade: ProviderFacade,
    @Inject(ScreeningFacade) private readonly screeningFacade: ScreeningFacade
  ) {}

  async draftPreliminary(actor: SessionActor, orderId: string, input: unknown) {
    this.policy.assertCan(actor, "result:draft");
    if (!z.string().uuid().safeParse(orderId).success) throw notFoundAntiEnumError();
    const parsed = draftPreliminarySchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Draft Result",
        message: "specimenId and outcomeCode are required."
      });
    }

    const bundle = await this.screeningFacade.getOrderBundleForResults(actor, orderId);
    if (!bundle) throw notFoundAntiEnumError();
    this.policy.assertCan(actor, "result:draft", { resourceLabId: bundle.order.assignedLabId });

    const outcomeCheck = validateOutcomeForStage("preliminary", parsed.data.outcomeCode);
    if (!outcomeCheck.ok) {
      throw new DomainError({
        code:
          outcomeCheck.reason === "forbidden_preliminary_label"
            ? ERROR_CODES.ERR_PRELIMINARY_LABEL_FORBIDDEN
            : ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 422,
        title: "Preliminary Result Label Rejected",
        message: outcomeCheck.message
      });
    }

    return this.repo.createDraftResult(actor, {
      screeningOrderId: orderId,
      studentUserId: bundle.order.studentUserId,
      specimenId: parsed.data.specimenId,
      stage: "preliminary",
      performingLabId: bundle.order.assignedLabId,
      confirmatoryLabId: bundle.order.confirmatoryLabId,
      parentResultId: null,
      confirmatoryMethod: null,
      outcomeCode: outcomeCheck.outcome,
      clinicalSummary: buildStigmaFreeClinicalSummary(outcomeCheck.outcome)
    });
  }

  async draftConfirmatory(actor: SessionActor, orderId: string, input: unknown) {
    this.policy.assertCan(actor, "result:draft");
    if (!z.string().uuid().safeParse(orderId).success) throw notFoundAntiEnumError();
    const parsed = draftConfirmatorySchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Confirmatory Draft",
        message: "specimenId, confirmatoryMethod (gc_ms/lc_ms_ms), and outcomeCode are required."
      });
    }

    const bundle = await this.screeningFacade.getOrderBundleForResults(actor, orderId);
    if (!bundle || !bundle.order.confirmatoryLabId) throw notFoundAntiEnumError();
    this.policy.assertCan(actor, "result:draft", { resourceLabId: bundle.order.confirmatoryLabId });

    const outcomeCheck = validateOutcomeForStage("confirmatory", parsed.data.outcomeCode);
    if (!outcomeCheck.ok) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 422,
        title: "Invalid Confirmatory Outcome",
        message: outcomeCheck.message
      });
    }

    const prelim = await this.repo.findPreliminaryResultForOrder(actor, orderId);
    if (!prelim) {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 409,
        title: "Preliminary Result Required",
        message: "Confirmatory result must link to an existing preliminary screening result."
      });
    }

    return this.repo.createDraftResult(actor, {
      screeningOrderId: orderId,
      studentUserId: bundle.order.studentUserId,
      specimenId: parsed.data.specimenId,
      stage: "confirmatory",
      performingLabId: bundle.order.confirmatoryLabId,
      confirmatoryLabId: bundle.order.confirmatoryLabId,
      parentResultId: prelim.id,
      confirmatoryMethod: parsed.data.confirmatoryMethod,
      outcomeCode: outcomeCheck.outcome,
      clinicalSummary: buildStigmaFreeClinicalSummary(outcomeCheck.outcome)
    });
  }

  async authoriseResult(actor: SessionActor, resultId: string) {
    this.policy.assertCan(actor, "result:authorise");
    if (!z.string().uuid().safeParse(resultId).success) throw notFoundAntiEnumError();

    const found = await this.repo.findResultWithLatestVersion(actor, resultId);
    if (!found) throw notFoundAntiEnumError();
    this.policy.assertCan(actor, "result:authorise", { resourceLabId: found.result.performingLabId });

    // FR-022: Re-verify performing lab holds active, verified, unexpired credentials at sign-off!
    await this.providerFacade.assertLabReadyForRole(
      actor,
      found.result.performingLabId,
      found.result.stage === "confirmatory" ? "confirmatory" : "primary"
    );

    const bundle = await this.screeningFacade.getOrderBundleForResults(actor, found.result.screeningOrderId);
    if (!bundle) throw notFoundAntiEnumError();

    const progCfg = await this.programmeFacade.getVersionClinicalConfig(actor, bundle.order.programmeVersionId);

    const step = evaluateAuthorisationStep({
      requiresDualControlMls: progCfg.requiresDualControlMls,
      currentStatus: found.result.workflowStatus,
      enteredByUserId: found.result.enteredByUserId,
      primaryAuthoriserUserId: found.result.primaryAuthoriserUserId,
      actorUserId: actor.userId
    });
    if (!step.ok) {
      throw forbiddenError(ERROR_CODES.ERR_SELF_AUTHORISATION_FORBIDDEN, step.message);
    }

    const releaseToConfirmatory =
      step.nextStatus === "released" &&
      found.result.stage === "preliminary" &&
      found.latestVersion.outcomeCode === "presumptive_positive";

    const updated = await this.repo.applyAuthorisation(actor, {
      result: found.result,
      latestVersion: found.latestVersion,
      nextStatus: step.nextStatus,
      setPrimary: step.setPrimary,
      setSecondary: step.setSecondary,
      releaseToConfirmatory
    });

    if (step.nextStatus === "released") {
      if (releaseToConfirmatory) {
        const confLabId = bundle.order.confirmatoryLabId ?? progCfg.confirmatoryLabIds[0] ?? null;
        await this.screeningFacade.updateOrderStatusForResults(
          actor,
          found.result.screeningOrderId,
          "confirmatory_required",
          confLabId
        );
      } else if (
        found.latestVersion.outcomeCode === "negative" ||
        found.latestVersion.outcomeCode === "confirmed_negative" ||
        found.latestVersion.outcomeCode === "confirmed_positive"
      ) {
        await this.screeningFacade.updateOrderStatusForResults(actor, found.result.screeningOrderId, "completed");
      }
    }

    return updated;
  }

  async amendResult(actor: SessionActor, resultId: string, input: unknown) {
    this.policy.assertCan(actor, "result:amend");
    if (!z.string().uuid().safeParse(resultId).success) throw notFoundAntiEnumError();
    const parsed = amendmentSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Amendment Request",
        message: "outcomeCode, correctionReasonCode, and correctionNote (>= 5 chars) are required."
      });
    }

    const found = await this.repo.findResultWithLatestVersion(actor, resultId);
    if (!found) throw notFoundAntiEnumError();
    this.policy.assertCan(actor, "result:amend", { resourceLabId: found.result.performingLabId });

    await this.providerFacade.assertLabReadyForRole(
      actor,
      found.result.performingLabId,
      found.result.stage === "confirmatory" ? "confirmatory" : "primary"
    );

    const outcomeCheck = validateOutcomeForStage(
      found.result.stage as "preliminary" | "confirmatory",
      parsed.data.outcomeCode
    );
    if (!outcomeCheck.ok) {
      throw new DomainError({
        code:
          outcomeCheck.reason === "forbidden_preliminary_label"
            ? ERROR_CODES.ERR_PRELIMINARY_LABEL_FORBIDDEN
            : ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 422,
        title: "Invalid Amendment Outcome",
        message: outcomeCheck.message
      });
    }

    return this.repo.createAmendment(actor, {
      result: found.result,
      latestVersion: found.latestVersion,
      outcomeCode: outcomeCheck.outcome,
      clinicalSummary: buildStigmaFreeClinicalSummary(outcomeCheck.outcome),
      correctionReasonCode: parsed.data.correctionReasonCode,
      correctionNote: parsed.data.correctionNote
    });
  }

  async listStudentResults(actor: SessionActor) {
    this.policy.assertCan(actor, "result:student_read");
    return this.repo.listStudentReleasedResults(actor);
  }

  async getUniversityClinicalView(actor: SessionActor, studentId: string, rawPurpose: string | undefined) {
    const trimmed = rawPurpose?.trim() ?? "";
    const validPurpose = CLINICAL_ACCESS_PURPOSES.includes(trimmed as ClinicalAccessPurpose)
      ? (trimmed as ClinicalAccessPurpose)
      : undefined;
    this.policy.assertCan(
      actor,
      "result:uni_clinical_read",
      validPurpose ? { documentPurpose: validPurpose } : undefined
    );
    if (!z.string().uuid().safeParse(studentId).success) throw notFoundAntiEnumError();

    const view = await this.repo.getUniversityClinicalView(actor, studentId, validPurpose!);
    if (!view) throw notFoundAntiEnumError();
    return view;
  }
}
