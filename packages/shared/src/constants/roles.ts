import type { WorkspaceCode } from "./workspaces.js";

/**
 * Exact 13 canonical roles (ROLE_PERMISSION_MATRIX.md / SEC-006).
 */
export const CANONICAL_ROLES = [
  "STUDENT",
  "LAB_RECEPTION",
  "LAB_SCIENTIST_MLS",
  "LAB_DIRECTOR_AUTH",
  "UNI_PROG_ADMIN",
  "UNI_FINANCE_OBSERVER",
  "UNI_CLINICAL_AUTH_VIEWER",
  "OPS_SUPPORT",
  "OPS_ONBOARDING",
  "OPS_FINANCE",
  "OPS_SUPER_ADMIN",
  "QA_AUDITOR",
  "SYSTEM_WORKER"
] as const;

export type RoleCode = (typeof CANONICAL_ROLES)[number];

export interface RolePolicyMetadata {
  readonly workspace: WorkspaceCode | "SYSTEM";
  readonly mfaRequired: boolean;
  readonly idleTtlMinutes: number;
  readonly absoluteTtlMinutes: number;
  readonly isPrivileged: boolean;
}

export const ROLE_POLICY_METADATA: Readonly<Record<RoleCode, RolePolicyMetadata>> = {
  STUDENT: {
    workspace: "STUDENT_PORTAL",
    mfaRequired: false,
    idleTtlMinutes: 7 * 24 * 60,
    absoluteTtlMinutes: 14 * 24 * 60,
    isPrivileged: false
  },
  LAB_RECEPTION: {
    workspace: "LABORATORY_PORTAL",
    mfaRequired: false,
    idleTtlMinutes: 8 * 60,
    absoluteTtlMinutes: 12 * 60,
    isPrivileged: false
  },
  LAB_SCIENTIST_MLS: {
    workspace: "LABORATORY_PORTAL",
    mfaRequired: true,
    idleTtlMinutes: 4 * 60,
    absoluteTtlMinutes: 12 * 60,
    isPrivileged: true
  },
  LAB_DIRECTOR_AUTH: {
    workspace: "LABORATORY_PORTAL",
    mfaRequired: true,
    idleTtlMinutes: 2 * 60,
    absoluteTtlMinutes: 8 * 60,
    isPrivileged: true
  },
  UNI_PROG_ADMIN: {
    workspace: "UNIVERSITY_DASHBOARD",
    mfaRequired: true,
    idleTtlMinutes: 4 * 60,
    absoluteTtlMinutes: 12 * 60,
    isPrivileged: true
  },
  UNI_FINANCE_OBSERVER: {
    workspace: "UNIVERSITY_DASHBOARD",
    mfaRequired: true,
    idleTtlMinutes: 4 * 60,
    absoluteTtlMinutes: 12 * 60,
    isPrivileged: true
  },
  UNI_CLINICAL_AUTH_VIEWER: {
    workspace: "UNIVERSITY_DASHBOARD",
    mfaRequired: true,
    idleTtlMinutes: 60,
    absoluteTtlMinutes: 8 * 60,
    isPrivileged: true
  },
  OPS_SUPPORT: {
    workspace: "AP_CARE_OPS_CONSOLE",
    mfaRequired: true,
    idleTtlMinutes: 2 * 60,
    absoluteTtlMinutes: 8 * 60,
    isPrivileged: true
  },
  OPS_ONBOARDING: {
    workspace: "AP_CARE_OPS_CONSOLE",
    mfaRequired: true,
    idleTtlMinutes: 2 * 60,
    absoluteTtlMinutes: 8 * 60,
    isPrivileged: true
  },
  OPS_FINANCE: {
    workspace: "AP_CARE_OPS_CONSOLE",
    mfaRequired: true,
    idleTtlMinutes: 2 * 60,
    absoluteTtlMinutes: 8 * 60,
    isPrivileged: true
  },
  OPS_SUPER_ADMIN: {
    workspace: "AP_CARE_OPS_CONSOLE",
    mfaRequired: true,
    idleTtlMinutes: 60,
    absoluteTtlMinutes: 6 * 60,
    isPrivileged: true
  },
  QA_AUDITOR: {
    workspace: "QUALITY_AUDIT_WORKSPACE",
    mfaRequired: true,
    idleTtlMinutes: 2 * 60,
    absoluteTtlMinutes: 8 * 60,
    isPrivileged: true
  },
  SYSTEM_WORKER: {
    workspace: "SYSTEM",
    mfaRequired: false,
    idleTtlMinutes: 15,
    absoluteTtlMinutes: 60,
    isPrivileged: true
  }
};

export const CLINICAL_ACCESS_PURPOSES = [
  "welfare_followup",
  "counselling_referral",
  "dispute_verification",
  "mro_support"
] as const;

export type ClinicalAccessPurpose = (typeof CLINICAL_ACCESS_PURPOSES)[number];
