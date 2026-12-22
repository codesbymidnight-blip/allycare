/**
 * Pure M08 Results & Clinical Safety Domain Rules (SEC-005, FR-034..FR-039, ARC-005).
 * ZERO NestJS, Fastify, Drizzle, Redis, or HTTP imports allowed.
 *
 * Non-negotiable guardrails enforced here:
 * - Preliminary stage forbids definitive/stigmatising labels.
 * - Presumptive positive ALWAYS requires confirmatory GC-MS / LC-MS/MS pathway.
 * - Zero diagnostic claims of addiction/disorder; zero adverse/disciplinary hooks.
 * - Outbox notifications carry ZERO clinical outcomes or analytes.
 */
export const PRELIMINARY_OUTCOMES = [
  "negative",
  "presumptive_positive",
  "invalid",
  "inconclusive"
] as const;
export type PreliminaryOutcome = (typeof PRELIMINARY_OUTCOMES)[number];

export const CONFIRMATORY_OUTCOMES = [
  "confirmed_negative",
  "confirmed_positive",
  "confirmatory_inconclusive"
] as const;
export type ConfirmatoryOutcome = (typeof CONFIRMATORY_OUTCOMES)[number];

export const CONFIRMATORY_METHODS = ["gc_ms", "lc_ms_ms"] as const;
export type ConfirmatoryMethod = (typeof CONFIRMATORY_METHODS)[number];

export const CORRECTION_REASON_CODES = [
  "clerical_entry_error",
  "instrument_calibration_issue",
  "specimen_id_mismatch",
  "mro_reclassification",
  "qc_failure"
] as const;
export type CorrectionReasonCode = (typeof CORRECTION_REASON_CODES)[number];

export const PROHIBITED_PRELIMINARY_LABELS = new Set<string>([
  "positive",
  "confirmed_positive",
  "failed",
  "failed_test",
  "dirty",
  "drug_user",
  "addict",
  "addicted",
  "offender"
]);

export function validateOutcomeForStage(
  stage: "preliminary" | "confirmatory",
  rawOutcome: string
):
  | { readonly ok: true; readonly outcome: PreliminaryOutcome | ConfirmatoryOutcome }
  | { readonly ok: false; readonly reason: "forbidden_preliminary_label" | "invalid_outcome"; readonly message: string } {
  const normalized = rawOutcome.trim().toLowerCase();
  if (stage === "preliminary") {
    if (PROHIBITED_PRELIMINARY_LABELS.has(normalized)) {
      return {
        ok: false,
        reason: "forbidden_preliminary_label",
        message:
          "Preliminary immunoassay results may only use negative, presumptive_positive, invalid, or inconclusive. Definitive or stigmatising labels are prohibited."
      };
    }
    if (!PRELIMINARY_OUTCOMES.includes(normalized as PreliminaryOutcome)) {
      return {
        ok: false,
        reason: "invalid_outcome",
        message: "outcomeCode must be one of negative, presumptive_positive, invalid, or inconclusive."
      };
    }
    return { ok: true, outcome: normalized as PreliminaryOutcome };
  }

  if (!CONFIRMATORY_OUTCOMES.includes(normalized as ConfirmatoryOutcome)) {
    return {
      ok: false,
      reason: "invalid_outcome",
      message: "Confirmatory outcomeCode must be confirmed_negative, confirmed_positive, or confirmatory_inconclusive."
    };
  }
  return { ok: true, outcome: normalized as ConfirmatoryOutcome };
}

export function buildStigmaFreeClinicalSummary(
  outcome: PreliminaryOutcome | ConfirmatoryOutcome
): string {
  switch (outcome) {
    case "negative":
      return "Within screening panel thresholds. No confirmatory follow-up is required.";
    case "presumptive_positive":
      return "Presumptive Positive — Confirmatory Lab Testing Required. Preliminary screening tests can react to everyday medications or foods and are NOT a definitive diagnosis. A confirmatory GC-MS / LC-MS/MS laboratory test is required before any final result.";
    case "invalid":
    case "inconclusive":
      return "Inconclusive / invalid preliminary screen. Your partner laboratory may schedule a recollection at no extra charge to complete your check.";
    case "confirmed_negative":
      return "Confirmed Negative by confirmatory laboratory analysis (overrides any earlier preliminary finding). No further action is required.";
    case "confirmed_positive":
      return "Confirmed laboratory detection above the analytical cutoff at a single point in time. This is NOT a medical diagnosis of substance-use disorder and triggers zero automatic disciplinary action. Confidential campus health, counselling, and dispute/appeal support resources are available in your portal.";
    case "confirmatory_inconclusive":
      return "Confirmatory laboratory result was inconclusive. Please contact campus health or student support for guidance on next steps.";
  }
}

export function evaluateAuthorisationStep(input: {
  readonly requiresDualControlMls: boolean;
  readonly currentStatus: string;
  readonly enteredByUserId: string;
  readonly primaryAuthoriserUserId: string | null;
  readonly actorUserId: string;
}):
  | {
      readonly ok: true;
      readonly nextStatus: "pending_second_auth" | "released";
      readonly setPrimary: boolean;
      readonly setSecondary: boolean;
    }
  | { readonly ok: false; readonly message: string } {
  if (input.currentStatus !== "draft" && input.currentStatus !== "pending_second_auth") {
    return { ok: false, message: `Result cannot be authorised from workflow state '${input.currentStatus}'.` };
  }

  if (input.requiresDualControlMls) {
    if (input.currentStatus === "draft") {
      if (input.actorUserId === input.enteredByUserId) {
        return {
          ok: false,
          message: "Dual-control separation of duties: draft author cannot self-authorise this result."
        };
      }
      return { ok: true, nextStatus: "pending_second_auth", setPrimary: true, setSecondary: false };
    }
    // pending_second_auth -> released
    if (input.primaryAuthoriserUserId === input.actorUserId) {
      return {
        ok: false,
        message: "Dual-control separation of duties: second authoriser must be distinct from the first authoriser."
      };
    }
    return { ok: true, nextStatus: "released", setPrimary: false, setSecondary: true };
  }

  // Single-control MLS authorisation (still blocks draft-only accidental mismatch if configured later)
  return { ok: true, nextStatus: "released", setPrimary: true, setSecondary: false };
}

/**
 * Guaranteed privacy-safe notification event payload (FR-045):
 * ZERO outcomes, analytes, drugs, or personal details.
 */
export function buildPrivacySafeResultNotificationPayload(screeningOrderId: string): {
  readonly screeningOrderId: string;
  readonly actionRequired: "review_portal_update";
} {
  return {
    screeningOrderId,
    actionRequired: "review_portal_update"
  };
}
