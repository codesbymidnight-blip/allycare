import { describe, expect, it } from "vitest";
import {
  canTransitionOrder,
  evaluateSpecimenCollectionDecision,
  generatePseudonymisedSpecimenCode,
  isValidNonPiiSpecimenCode
} from "../src/modules/m07-screening/domain/screening.policy.js";
import {
  buildPrivacySafeResultNotificationPayload,
  buildStigmaFreeClinicalSummary,
  evaluateAuthorisationStep,
  validateOutcomeForStage
} from "../src/modules/m08-results/domain/results.policy.js";

describe("Phase 3 pure domain safety rules (M07–M08)", () => {
  it("generates non-PII pseudonymised specimen barcodes and rejects PII patterns", () => {
    const code = generatePseudonymisedSpecimenCode();
    expect(isValidNonPiiSpecimenCode(code)).toBe(true);
    expect(isValidNonPiiSpecimenCode("SP-JANE@TEST")).toBe(false);
    expect(isValidNonPiiSpecimenCode("MATRIC-2026-001")).toBe(false);
    expect(isValidNonPiiSpecimenCode("SP-123")).toBe(false);
  });

  it("enforces order state transitions and waives recollection fees on lab rejections", () => {
    expect(canTransitionOrder("created", "checked_in")).toBe(true);
    expect(canTransitionOrder("completed", "checked_in")).toBe(false);

    const missingReason = evaluateSpecimenCollectionDecision({ action: "rejected" });
    expect(missingReason.ok).toBe(false);

    const rejected = evaluateSpecimenCollectionDecision({
      action: "rejected",
      rejectionReasonCode: "insufficient_volume"
    });
    expect(rejected.ok).toBe(true);
    if (rejected.ok) {
      expect(rejected.nextOrderStatus).toBe("recollection_required");
      expect(rejected.waiveRecollectionFee).toBe(true);
    }
  });

  it("forbids definitive or stigmatising labels on preliminary immunoassay stage (FR-035)", () => {
    for (const bad of ["positive", "confirmed_positive", "FAILED_TEST", "drug_user", "addicted", "dirty"]) {
      const res = validateOutcomeForStage("preliminary", bad);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.reason).toBe("forbidden_preliminary_label");
    }
    expect(validateOutcomeForStage("preliminary", "presumptive_positive").ok).toBe(true);
    expect(validateOutcomeForStage("preliminary", "negative").ok).toBe(true);
    expect(validateOutcomeForStage("confirmatory", "confirmed_negative").ok).toBe(true);
    expect(validateOutcomeForStage("confirmatory", "presumptive_positive").ok).toBe(false);
  });

  it("enforces dual-control SoD on MLS result authorisation (FR-036)", () => {
    const selfAuth = evaluateAuthorisationStep({
      requiresDualControlMls: true,
      currentStatus: "draft",
      enteredByUserId: "mls-1",
      primaryAuthoriserUserId: null,
      actorUserId: "mls-1"
    });
    expect(selfAuth.ok).toBe(false);

    const firstOk = evaluateAuthorisationStep({
      requiresDualControlMls: true,
      currentStatus: "draft",
      enteredByUserId: "mls-1",
      primaryAuthoriserUserId: null,
      actorUserId: "mls-2"
    });
    expect(firstOk.ok).toBe(true);
    if (firstOk.ok) expect(firstOk.nextStatus).toBe("pending_second_auth");

    const dupSecond = evaluateAuthorisationStep({
      requiresDualControlMls: true,
      currentStatus: "pending_second_auth",
      enteredByUserId: "mls-1",
      primaryAuthoriserUserId: "mls-2",
      actorUserId: "mls-2"
    });
    expect(dupSecond.ok).toBe(false);

    const secondOk = evaluateAuthorisationStep({
      requiresDualControlMls: true,
      currentStatus: "pending_second_auth",
      enteredByUserId: "mls-1",
      primaryAuthoriserUserId: "mls-2",
      actorUserId: "dir-1"
    });
    expect(secondOk.ok).toBe(true);
    if (secondOk.ok) expect(secondOk.nextStatus).toBe("released");
  });

  it("produces stigma-free non-diagnostic summaries and zero-PHI outbox payloads", () => {
    const presum = buildStigmaFreeClinicalSummary("presumptive_positive");
    expect(presum).toMatch(/confirmatory/i);
    expect(presum).toMatch(/NOT a definitive diagnosis/i);
    expect(presum).not.toMatch(/failed|addict|expel/i);

    const confirmedPos = buildStigmaFreeClinicalSummary("confirmed_positive");
    expect(confirmedPos).toMatch(/zero automatic disciplinary action/i);
    expect(confirmedPos).toMatch(/NOT a medical diagnosis/i);

    const payload = buildPrivacySafeResultNotificationPayload("01950000-0000-7000-8000-000000000999");
    expect(Object.keys(payload).sort()).toEqual(["actionRequired", "screeningOrderId"]);
    expect(JSON.stringify(payload)).not.toMatch(/positive|negative|thc|cocaine|opioid/i);
  });
});
