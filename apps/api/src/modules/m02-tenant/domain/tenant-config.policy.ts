/**
 * Pure domain rules for M02 Tenant & Institution (zero framework/DB imports — ARC-005).
 */
export const PLATFORM_MIN_SUPPRESSION_FLOOR_K = 5;

export function validateSuppressionFloorK(k: number): { valid: true } | { valid: false; message: string } {
  if (!Number.isInteger(k) || k < PLATFORM_MIN_SUPPRESSION_FLOOR_K) {
    return {
      valid: false,
      message: `Small-group suppression floor k must be an integer >= ${PLATFORM_MIN_SUPPRESSION_FLOOR_K} (DEC-020).`
    };
  }
  if (k > 50) {
    return {
      valid: false,
      message: "Small-group suppression floor k exceeds reasonable maximum (50)."
    };
  }
  return { valid: true };
}

export const ORG_UNIT_TYPES = ["campus", "faculty", "department", "academic_session", "cohort"] as const;
export type OrgUnitType = (typeof ORG_UNIT_TYPES)[number];

export function isValidTenantCode(code: string): boolean {
  return /^[A-Z0-9][A-Z0-9-]{2,31}$/.test(code);
}
