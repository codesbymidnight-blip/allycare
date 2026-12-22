import { ROLE_POLICY_METADATA, type RoleCode } from "@ap-care/shared";

export function isMfaRequiredForRole(role: RoleCode): boolean {
  return ROLE_POLICY_METADATA[role].mfaRequired;
}

export function computeSessionExpiry(role: RoleCode, nowMs: number = Date.now()): Date {
  const ttlMinutes = ROLE_POLICY_METADATA[role].idleTtlMinutes;
  return new Date(nowMs + ttlMinutes * 60_000);
}

export function canSwitchContext(
  targetMembershipStatus: string,
  targetRole: RoleCode,
  mfaVerified: boolean
): { allowed: true } | { allowed: false; reason: "inactive_membership" | "mfa_required" } {
  if (targetMembershipStatus !== "active") {
    return { allowed: false, reason: "inactive_membership" };
  }
  if (isMfaRequiredForRole(targetRole) && !mfaVerified) {
    return { allowed: false, reason: "mfa_required" };
  }
  return { allowed: true };
}
