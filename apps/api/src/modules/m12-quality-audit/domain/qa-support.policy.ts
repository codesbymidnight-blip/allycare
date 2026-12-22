/**
 * M12 — Pure Support SLA, Confidential Appeal, CAPA & Break-Glass Policy (FR-054, FR-055).
 * ZERO framework, DB, HTTP, or Redis imports (ARC-005).
 */

export type SupportCategory =
  | "general_inquiry"
  | "booking_help"
  | "payment_query"
  | "result_dispute_appeal"
  | "technical_issue";

export type SupportPriority = "low" | "normal" | "high" | "urgent";

const SLA_HOURS_BY_PRIORITY: Record<SupportPriority, number> = {
  urgent: 4,
  high: 12,
  normal: 48,
  low: 72
};

export function isConfidentialClinicalCategory(category: SupportCategory): boolean {
  return category === "result_dispute_appeal";
}

export function computeSlaDueAt(priority: SupportPriority, nowMs: number = Date.now()): Date {
  const hours = SLA_HOURS_BY_PRIORITY[priority];
  return new Date(nowMs + hours * 3_600_000);
}

export function canCloseCapa(input: {
  readonly ownerUserId: string;
  readonly verifierUserId: string;
  readonly evidenceObjectRef: string | null | undefined;
}): { readonly allowed: true } | { readonly allowed: false; readonly reason: "sod_violation" | "evidence_required" } {
  if (input.ownerUserId === input.verifierUserId) {
    return { allowed: false, reason: "sod_violation" };
  }
  if (!input.evidenceObjectRef || input.evidenceObjectRef.trim().length === 0) {
    return { allowed: false, reason: "evidence_required" };
  }
  return { allowed: true };
}

export function canDecideBreakGlass(input: {
  readonly requesterUserId: string;
  readonly approverUserId: string;
  readonly durationMinutes: number;
}): { readonly allowed: true } | { readonly allowed: false; readonly reason: "sod_violation" | "invalid_duration" } {
  if (input.requesterUserId === input.approverUserId) {
    return { allowed: false, reason: "sod_violation" };
  }
  if (
    !Number.isInteger(input.durationMinutes) ||
    input.durationMinutes < 5 ||
    input.durationMinutes > 240
  ) {
    return { allowed: false, reason: "invalid_duration" };
  }
  return { allowed: true };
}
