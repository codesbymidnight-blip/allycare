/**
 * Pure domain rules for M05 Provider Network & MLSCN credential gating (FR-020–FR-023).
 * Zero framework/DB/HTTP imports (ARC-005).
 */
export const CREDENTIAL_TYPES = [
  "mlscn_facility_licence",
  "confirmatory_method_accreditation",
  "eqa_certificate",
  "practitioner_mlscn_licence"
] as const;

export type CredentialType = (typeof CREDENTIAL_TYPES)[number];

export interface CredentialSnapshot {
  readonly credentialType: string;
  readonly verificationStatus: string;
  readonly expiresAtUtc: Date;
}

export function isCredentialActive(cred: CredentialSnapshot, nowMs: number = Date.now()): boolean {
  return cred.verificationStatus === "verified" && cred.expiresAtUtc.getTime() > nowMs;
}

export function evaluateLabReadiness(params: {
  readonly labStatus: string;
  readonly supportsPrimary: boolean;
  readonly supportsConfirmatory: boolean;
  readonly serviceRole: "primary" | "confirmatory";
  readonly credentials: readonly CredentialSnapshot[];
  readonly nowMs?: number;
}): { readonly ready: true } | { readonly ready: false; readonly code: "inactive" | "scope_mismatch" | "credential_unverified" | "credential_expired"; readonly message: string } {
  const nowMs = params.nowMs ?? Date.now();
  if (params.labStatus !== "active") {
    return { ready: false, code: "inactive", message: "Partner laboratory is not active." };
  }
  if (params.serviceRole === "primary" && !params.supportsPrimary) {
    return { ready: false, code: "scope_mismatch", message: "Laboratory is not scoped for primary screening." };
  }
  if (params.serviceRole === "confirmatory" && !params.supportsConfirmatory) {
    return { ready: false, code: "scope_mismatch", message: "Laboratory is not scoped for confirmatory testing." };
  }

  const mlscnCreds = params.credentials.filter((c) => c.credentialType === "mlscn_facility_licence");
  if (mlscnCreds.length === 0) {
    return {
      ready: false,
      code: "credential_unverified",
      message: "Mandatory MLSCN facility licence has not been submitted or verified."
    };
  }
  const hasValidMlscn = mlscnCreds.some((c) => isCredentialActive(c, nowMs));
  if (!hasValidMlscn) {
    const anyExpired = mlscnCreds.some((c) => c.verificationStatus === "verified" && c.expiresAtUtc.getTime() <= nowMs);
    return {
      ready: false,
      code: anyExpired ? "credential_expired" : "credential_unverified",
      message: anyExpired
        ? "Mandatory MLSCN facility licence is expired (FR-022)."
        : "Mandatory MLSCN facility licence is not yet QA-verified."
    };
  }

  if (params.serviceRole === "confirmatory") {
    const confCreds = params.credentials.filter((c) => c.credentialType === "confirmatory_method_accreditation");
    const hasValidConf = confCreds.some((c) => isCredentialActive(c, nowMs));
    if (!hasValidConf) {
      const anyExpired = confCreds.some((c) => c.verificationStatus === "verified" && c.expiresAtUtc.getTime() <= nowMs);
      return {
        ready: false,
        code: anyExpired ? "credential_expired" : "credential_unverified",
        message: anyExpired
          ? "Confirmatory method accreditation is expired (FR-022)."
          : "Confirmatory method accreditation has not passed QA verification."
      };
    }
  }

  return { ready: true };
}
