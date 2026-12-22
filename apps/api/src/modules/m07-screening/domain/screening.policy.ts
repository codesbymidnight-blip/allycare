import { randomBytes } from "node:crypto";

/**
 * Pure M07 Screening Coordination & Chain-of-Custody Domain Rules (ARC-005).
 * ZERO NestJS, Fastify, Drizzle, Redis, or HTTP imports allowed.
 */
export const ORDER_STATUSES = [
  "created",
  "checked_in",
  "specimen_collected",
  "recollection_required",
  "preliminary_pending",
  "confirmatory_required",
  "mro_review_pending",
  "completed",
  "cancelled"
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SPECIMEN_TYPES = ["urine", "oral_fluid", "blood", "hair"] as const;
export type SpecimenType = (typeof SPECIMEN_TYPES)[number];

export const REJECTION_REASON_CODES = [
  "insufficient_volume",
  "seal_compromised",
  "temp_out_of_range",
  "label_mismatch",
  "leaked_transit",
  "container_damaged"
] as const;
export type RejectionReasonCode = (typeof REJECTION_REASON_CODES)[number];

export const COC_EVENT_TYPES = [
  "check_in_assigned",
  "collected",
  "sealed",
  "rejected",
  "dispatched_confirmatory",
  "received_confirmatory",
  "clarification"
] as const;
export type CocEventType = (typeof COC_EVENT_TYPES)[number];

const SPECIMEN_CODE_REGEX = /^SP-[A-Z0-9]{8,20}$/;
const ALPHANUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const ALLOWED_ORDER_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  created: ["checked_in", "cancelled"],
  checked_in: ["preliminary_pending", "recollection_required", "cancelled"],
  specimen_collected: ["preliminary_pending", "recollection_required", "confirmatory_required"],
  recollection_required: ["checked_in", "cancelled"],
  preliminary_pending: ["confirmatory_required", "completed", "recollection_required"],
  confirmatory_required: ["mro_review_pending", "completed", "recollection_required"],
  mro_review_pending: ["completed"],
  completed: [],
  cancelled: []
};

export function generatePseudonymisedSpecimenCode(): string {
  const bytes = randomBytes(12);
  let suffix = "";
  for (let i = 0; i < 12; i++) {
    suffix += ALPHANUM[bytes[i]! % ALPHANUM.length];
  }
  return `SP-${suffix}`;
}

export function isValidNonPiiSpecimenCode(code: string): boolean {
  if (!SPECIMEN_CODE_REGEX.test(code)) return false;
  // Extra guard: reject obvious email/phone/name-like separators
  if (code.includes("@") || code.includes(".") || code.includes(" ") || code.includes("_")) {
    return false;
  }
  return true;
}

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export function evaluateSpecimenCollectionDecision(input: {
  readonly action: "collected" | "rejected";
  readonly rejectionReasonCode?: string | null | undefined;
}):
  | { readonly ok: true; readonly nextOrderStatus: OrderStatus; readonly collectionStatus: "collected" | "rejected"; readonly waiveRecollectionFee: boolean }
  | { readonly ok: false; readonly message: string } {
  if (input.action === "rejected") {
    if (!input.rejectionReasonCode || !REJECTION_REASON_CODES.includes(input.rejectionReasonCode as RejectionReasonCode)) {
      return {
        ok: false,
        message: "A valid structured rejectionReasonCode is required when rejecting a specimen."
      };
    }
    // Non-punitive default (CLIN-OPEN-05): QC/lab specimen rejections waive recollection fee!
    return {
      ok: true,
      nextOrderStatus: "recollection_required",
      collectionStatus: "rejected",
      waiveRecollectionFee: true
    };
  }
  return {
    ok: true,
    nextOrderStatus: "preliminary_pending",
    collectionStatus: "collected",
    waiveRecollectionFee: true
  };
}
