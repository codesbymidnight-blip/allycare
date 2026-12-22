/**
 * Pure domain rules for M03 Programme Management (FR-010–FR-014, FR-022).
 * Zero framework/DB/HTTP imports (ARC-005).
 */
export const PROGRAMME_TYPES = [
  "drug_screening",
  "general_wellness",
  "infectious_disease",
  "occupational",
  "pre_employment",
  "other"
] as const;

export type ProgrammeType = (typeof PROGRAMME_TYPES)[number];
export type ProgrammeVersionStatus = "draft" | "submitted" | "published" | "paused" | "closed";
export type ProgrammeAction = "submit" | "approve" | "request_changes" | "pause" | "resume" | "close";

const TRANSITION_TABLE: Readonly<Record<ProgrammeVersionStatus, Partial<Record<ProgrammeAction, ProgrammeVersionStatus>>>> = {
  draft: { submit: "submitted", approve: "published" },
  submitted: { approve: "published", request_changes: "draft" },
  published: { pause: "paused", close: "closed" },
  paused: { resume: "published", close: "closed" },
  closed: {}
};

export function resolveProgrammeTransition(
  current: ProgrammeVersionStatus,
  action: ProgrammeAction
): ProgrammeVersionStatus | null {
  return TRANSITION_TABLE[current][action] ?? null;
}

export function assertDrugScreeningPublishReady(params: {
  readonly programmeType: string;
  readonly confirmatoryMethod: string | null;
  readonly activePrimaryLabIds: readonly string[];
  readonly activeConfirmatoryLabIds: readonly string[];
}): { readonly ok: true } | { readonly ok: false; readonly message: string } {
  if (params.activePrimaryLabIds.length === 0) {
    return {
      ok: false,
      message: "At least one verified primary partner laboratory must be assigned before publishing."
    };
  }
  if (params.programmeType === "drug_screening") {
    if (params.confirmatoryMethod !== "gc_ms" && params.confirmatoryMethod !== "lc_ms_ms") {
      return {
        ok: false,
        message: "Drug-screening programmes must configure confirmatory method gc_ms or lc_ms_ms (FR-012)."
      };
    }
    if (params.activeConfirmatoryLabIds.length === 0) {
      return {
        ok: false,
        message: "Drug-screening programmes cannot publish without an assigned verified confirmatory laboratory (FR-012)."
      };
    }
  }
  return { ok: true };
}
