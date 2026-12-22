/**
 * Exact 5 workspaces (SRC-001 §4, DEC-006) — never collapse into one dashboard.
 */
export const WORKSPACES = [
  "STUDENT_PORTAL",
  "LABORATORY_PORTAL",
  "UNIVERSITY_DASHBOARD",
  "AP_CARE_OPS_CONSOLE",
  "QUALITY_AUDIT_WORKSPACE"
] as const;

export type WorkspaceCode = (typeof WORKSPACES)[number];

export const WORKSPACE_HOME_ROUTES: Readonly<Record<WorkspaceCode, string>> = {
  STUDENT_PORTAL: "/student/home",
  LABORATORY_PORTAL: "/lab/dashboard",
  UNIVERSITY_DASHBOARD: "/institution/dashboard",
  AP_CARE_OPS_CONSOLE: "/ops/dashboard",
  QUALITY_AUDIT_WORKSPACE: "/qa/dashboard"
};

/**
 * Exact 12 modular-monolith domain modules (SRC-001 §7, ADR-001).
 */
export const DOMAIN_MODULES = [
  "M01_IDENTITY_AND_MEMBERSHIP",
  "M02_TENANT_AND_INSTITUTION",
  "M03_PROGRAMME_MANAGEMENT",
  "M04_STUDENT_ONBOARDING",
  "M05_PROVIDER_NETWORK",
  "M06_SCHEDULING",
  "M07_SCREENING_COORDINATION",
  "M08_RESULTS",
  "M09_FINANCE",
  "M10_COMMUNICATIONS",
  "M11_DASHBOARDS_AND_REPORTS",
  "M12_QUALITY_SUPPORT_AND_AUDIT"
] as const;

export type DomainModuleCode = (typeof DOMAIN_MODULES)[number];
