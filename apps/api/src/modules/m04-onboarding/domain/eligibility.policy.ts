/**
 * Pure student eligibility & consent/authorisation readiness rules (FR-017, FR-018).
 */
export const ELIGIBILITY_STATUSES = ["pending", "eligible", "ineligible", "exception_review"] as const;
export type EligibilityStatus = (typeof ELIGIBILITY_STATUSES)[number];

export function evaluateBookingReadiness(params: {
  readonly eligibilityStatus: string;
  readonly hasActiveNoticeAuthorisation: boolean;
}): { readonly ready: true } | { readonly ready: false; readonly reason: "not_eligible" | "authorisation_required"; readonly message: string } {
  if (params.eligibilityStatus !== "eligible") {
    return {
      ready: false,
      reason: "not_eligible",
      message: "Student eligibility must be verified as eligible before booking an appointment."
    };
  }
  if (!params.hasActiveNoticeAuthorisation) {
    return {
      ready: false,
      reason: "authorisation_required",
      message: "Required privacy notice consent/authorisation must be recorded before booking."
    };
  }
  return { ready: true };
}
