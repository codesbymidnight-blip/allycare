import { ERROR_CODES, ROLE_POLICY_METADATA, type RoleCode } from "@ap-care/shared";
import { DomainError, forbiddenError, notFoundAntiEnumError } from "../errors/domain-error.js";

export interface BreakGlassGrantContext {
  readonly grantId: string;
  readonly expiresAtMs: number;
  readonly targetTenantId: string;
  readonly targetResourceId: string;
}

export interface SessionActor {
  readonly userId: string;
  readonly role: RoleCode;
  readonly activeTenantId: string | null;
  readonly providerLabId: string | null;
  readonly mfaVerified: boolean;
  readonly hasActiveBreakGlass?: boolean;
  readonly breakGlassGrant?: BreakGlassGrantContext;
}

export type PolicyAction =
  | "tenant:create"
  | "tenant:list"
  | "org_unit:read"
  | "org_unit:write"
  | "tenant_config:read"
  | "tenant_config:write"
  | "membership:read"
  | "membership:manage"
  | "audit_log:read"
  | "role:grant_clinical_viewer"
  | "clinical_result:read_raw"
  // Phase 2 actions (M03–M06, SEC-006)
  | "provider:read"
  | "provider:manage"
  | "credential:submit"
  | "credential:verify"
  | "programme:read"
  | "programme:write"
  | "programme:transition"
  | "programme:assign_lab"
  | "roster:import"
  | "student:cohort_read"
  | "student:claim"
  | "student:authorise"
  | "student:override_eligibility"
  | "privacy_notice:manage"
  | "scheduling:template_manage"
  | "scheduling:slot_read"
  | "scheduling:book"
  | "scheduling:reschedule"
  | "scheduling:attendance"
  // Phase 3 actions (M07–M08 clinical safety & results, SEC-005 / SEC-006)
  | "screening_order:create"
  | "screening_order:read"
  | "screening_order:check_in"
  | "specimen:collect"
  | "specimen:custody_append"
  | "referral:read"
  | "result:draft"
  | "result:authorise"
  | "result:amend"
  | "result:student_read"
  | "result:uni_clinical_read"
  // Phase 4 actions (M09 Finance, Double-Entry Ledger & Reconciliation)
  | "finance:fee_schedule_manage"
  | "finance:fee_schedule_read"
  | "finance:invoice_create"
  | "finance:payment_initiate"
  | "finance:payment_read"
  | "finance:ledger_read"
  | "finance:refund_request"
  | "finance:refund_decide"
  | "finance:reconcile"
  // Phase 5 actions (M10 comms, M11 workspaces/analytics/exports, M12 support/CAPA/break-glass)
  | "comms:read_own"
  | "comms:manage_prefs"
  | "comms:dlq_manage"
  | "comms:dispatch"
  | "workspace:student"
  | "workspace:lab"
  | "workspace:institution"
  | "workspace:ops"
  | "workspace:qa"
  | "analytics:institution_aggregate"
  | "export:request"
  | "export:download"
  | "support:create"
  | "support:read"
  | "support:manage"
  | "qa:incident_read"
  | "qa:incident_manage"
  | "qa:incident_close"
  | "break_glass:request"
  | "break_glass:decide";

const PLATFORM_WIDE_ROLES = new Set<RoleCode>([
  "OPS_SUPPORT",
  "OPS_ONBOARDING",
  "OPS_FINANCE",
  "OPS_SUPER_ADMIN",
  "QA_AUDITOR",
  "SYSTEM_WORKER"
]);

/**
 * Deny-by-default RBAC + ABAC Policy Engine (SEC-006, ADR-007).
 * UI hiding is purely ergonomic — ALL security boundaries execute here!
 */
export class PolicyEngine {
  assertAuthenticated(actor: SessionActor | undefined): SessionActor {
    if (!actor) {
      throw new DomainError({
        code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
        status: 401,
        title: "Authentication Required",
        message: "Please sign in to continue."
      });
    }
    return actor;
  }

  assertMfaSatisfied(actor: SessionActor): void {
    const meta = ROLE_POLICY_METADATA[actor.role];
    if (meta.mfaRequired && !actor.mfaVerified) {
      throw forbiddenError(
        ERROR_CODES.ERR_MFA_REQUIRED,
        "Multi-factor verification is required for this workspace."
      );
    }
  }

  assertTenantContextMatch(actor: SessionActor, clientSuppliedTenantId?: string | null): void {
    if (!PLATFORM_WIDE_ROLES.has(actor.role) && !actor.activeTenantId) {
      throw forbiddenError(
        ERROR_CODES.ERR_TENANT_MISMATCH,
        "Authenticated session does not hold an active institution tenant context."
      );
    }
    if (clientSuppliedTenantId && !PLATFORM_WIDE_ROLES.has(actor.role) && clientSuppliedTenantId !== actor.activeTenantId) {
      throw forbiddenError(
        ERROR_CODES.ERR_TENANT_MISMATCH,
        "Submitted tenant context does not match authenticated session."
      );
    }
  }

  assertResourceTenantOwnership(actor: SessionActor, resourceTenantId: string): void {
    if (actor.activeTenantId !== resourceTenantId) {
      throw notFoundAntiEnumError();
    }
  }

  private hasValidBreakGlass(
    actor: SessionActor,
    context?: {
      readonly targetTenantId?: string | undefined;
      readonly targetResourceId?: string | undefined;
      readonly nowMs?: number | undefined;
    }
  ): boolean {
    if (actor.breakGlassGrant) {
      const nowMs = context?.nowMs ?? Date.now();
      if (actor.breakGlassGrant.expiresAtMs <= nowMs) return false;
      if (context?.targetTenantId && actor.breakGlassGrant.targetTenantId !== context.targetTenantId) return false;
      if (context?.targetResourceId && actor.breakGlassGrant.targetResourceId !== context.targetResourceId) return false;
      return true;
    }
    return false;
  }

  assertCan(
    actor: SessionActor,
    action: PolicyAction,
    context?: {
      readonly targetUserId?: string;
      readonly targetTenantId?: string | null;
      readonly targetRole?: RoleCode;
      readonly targetResourceId?: string;
      readonly resourceStudentUserId?: string;
      readonly resourceLabId?: string | null;
      readonly documentPurpose?: string;
      readonly nowMs?: number;
    }
  ): void {
    this.assertMfaSatisfied(actor);

    switch (action) {
      case "tenant:create":
        if (actor.role === "OPS_SUPER_ADMIN" || actor.role === "OPS_ONBOARDING") return;
        throw forbiddenError();

      case "tenant:list":
        if (
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "OPS_ONBOARDING" ||
          actor.role === "OPS_SUPPORT" ||
          actor.role === "QA_AUDITOR"
        ) {
          return;
        }
        throw forbiddenError();

      case "org_unit:read":
      case "tenant_config:read":
        if (!actor.activeTenantId && !PLATFORM_WIDE_ROLES.has(actor.role)) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "UNI_PROG_ADMIN" ||
          actor.role === "UNI_FINANCE_OBSERVER" ||
          actor.role === "UNI_CLINICAL_AUTH_VIEWER" ||
          actor.role === "OPS_ONBOARDING" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "QA_AUDITOR"
        ) {
          return;
        }
        throw forbiddenError();

      case "org_unit:write":
      case "tenant_config:write":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "UNI_PROG_ADMIN" || actor.role === "OPS_ONBOARDING" || actor.role === "OPS_SUPER_ADMIN") {
          return;
        }
        throw forbiddenError();

      case "membership:read":
        if (
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "OPS_ONBOARDING" ||
          actor.role === "OPS_SUPPORT" ||
          actor.role === "QA_AUDITOR" ||
          (actor.role === "UNI_PROG_ADMIN" && Boolean(actor.activeTenantId))
        ) {
          return;
        }
        throw forbiddenError();

      case "membership:manage": {
        if (context?.targetUserId && context.targetUserId === actor.userId) {
          throw forbiddenError(
            ERROR_CODES.ERR_SELF_GRANT_FORBIDDEN,
            "You cannot grant or escalate memberships on your own account."
          );
        }
        const targetRole = context?.targetRole;
        const privilegedRoles: ReadonlySet<RoleCode> = new Set([
          "OPS_SUPER_ADMIN",
          "UNI_CLINICAL_AUTH_VIEWER",
          "QA_AUDITOR",
          "LAB_DIRECTOR_AUTH",
          "SYSTEM_WORKER"
        ]);
        if (actor.role === "OPS_SUPER_ADMIN") return;
        if (actor.role === "OPS_ONBOARDING") {
          if (targetRole && privilegedRoles.has(targetRole)) {
            throw forbiddenError(
              ERROR_CODES.ERR_ACCESS_DENIED,
              "Only OPS_SUPER_ADMIN may assign this privileged role."
            );
          }
          return;
        }
        if (actor.role === "UNI_PROG_ADMIN") {
          if (
            !actor.activeTenantId ||
            (context?.targetTenantId !== undefined && context.targetTenantId !== actor.activeTenantId)
          ) {
            throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Cannot manage memberships outside active tenant.");
          }
          if (
            targetRole &&
            targetRole !== "STUDENT" &&
            targetRole !== "UNI_FINANCE_OBSERVER" &&
            targetRole !== "UNI_PROG_ADMIN"
          ) {
            throw forbiddenError(
              ERROR_CODES.ERR_ACCESS_DENIED,
              "UNI_PROG_ADMIN cannot assign elevated clinical or platform roles."
            );
          }
          return;
        }
        throw forbiddenError();
      }

      case "audit_log:read":
        if (actor.role === "QA_AUDITOR" || actor.role === "OPS_SUPER_ADMIN") return;
        throw forbiddenError();

      case "role:grant_clinical_viewer":
        if (context?.targetUserId && context.targetUserId === actor.userId) {
          throw forbiddenError(
            ERROR_CODES.ERR_SELF_GRANT_FORBIDDEN,
            "You cannot grant elevated clinical permissions to your own account."
          );
        }
        if (actor.role === "OPS_SUPER_ADMIN") return;
        throw forbiddenError();

      case "clinical_result:read_raw":
        if (
          actor.role === "OPS_SUPPORT" ||
          actor.role === "OPS_ONBOARDING" ||
          actor.role === "OPS_FINANCE" ||
          actor.role === "OPS_SUPER_ADMIN"
        ) {
          if (
            this.hasValidBreakGlass(actor, {
              targetTenantId: context?.targetTenantId ?? undefined,
              targetResourceId: context?.targetResourceId,
              nowMs: context?.nowMs
            })
          ) {
            return;
          }
          throw forbiddenError(
            ERROR_CODES.ERR_ACCESS_DENIED,
            "Internal operations staff do not have blanket clinical record access. Use an approved, unexpired break-glass grant."
          );
        }
        if (actor.role === "UNI_PROG_ADMIN" || actor.role === "UNI_FINANCE_OBSERVER") {
          throw forbiddenError(
            ERROR_CODES.ERR_ACCESS_DENIED,
            "Institutional dashboards default to aggregate reporting only."
          );
        }
        if (actor.role === "UNI_CLINICAL_AUTH_VIEWER") {
          if (!context?.documentPurpose) {
            throw forbiddenError(
              ERROR_CODES.ERR_PURPOSE_REQUIRED,
              "A documented access purpose is required for student-level clinical views."
            );
          }
          return;
        }
        if (actor.role === "STUDENT") {
          if (context?.resourceStudentUserId && context.resourceStudentUserId !== actor.userId) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        if (actor.role === "LAB_SCIENTIST_MLS" || actor.role === "LAB_DIRECTOR_AUTH") {
          if (context?.resourceLabId !== undefined && (!actor.providerLabId || context.resourceLabId !== actor.providerLabId)) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        throw forbiddenError();

      // --- Phase 2: M05 Provider Network ---
      case "provider:read":
        if (
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "OPS_ONBOARDING" ||
          actor.role === "OPS_SUPPORT" ||
          actor.role === "QA_AUDITOR" ||
          actor.role === "UNI_PROG_ADMIN" ||
          actor.role === "UNI_CLINICAL_AUTH_VIEWER" ||
          actor.role === "LAB_DIRECTOR_AUTH" ||
          actor.role === "LAB_SCIENTIST_MLS" ||
          actor.role === "LAB_RECEPTION"
        ) {
          return;
        }
        throw forbiddenError();

      case "provider:manage":
        if (actor.role === "OPS_SUPER_ADMIN" || actor.role === "OPS_ONBOARDING") return;
        throw forbiddenError();

      case "credential:submit":
        if (actor.role === "OPS_SUPER_ADMIN" || actor.role === "OPS_ONBOARDING") return;
        if (actor.role === "LAB_DIRECTOR_AUTH") {
          if (context?.resourceLabId && actor.providerLabId !== context.resourceLabId) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        throw forbiddenError();

      case "credential:verify":
        if (actor.role === "QA_AUDITOR") return;
        throw forbiddenError();

      // --- Phase 2: M03 Programme Management ---
      case "programme:read":
        if (!actor.activeTenantId && !PLATFORM_WIDE_ROLES.has(actor.role)) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        return;

      case "programme:write":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "OPS_SUPER_ADMIN" || actor.role === "OPS_ONBOARDING" || actor.role === "UNI_PROG_ADMIN") {
          return;
        }
        throw forbiddenError();

      case "programme:transition":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "OPS_SUPER_ADMIN" || actor.role === "UNI_PROG_ADMIN") return;
        throw forbiddenError();

      case "programme:assign_lab":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "OPS_SUPER_ADMIN" || actor.role === "OPS_ONBOARDING") return;
        throw forbiddenError();

      // --- Phase 2: M04 Student Onboarding ---
      case "roster:import":
      case "student:cohort_read":
      case "student:override_eligibility":
      case "privacy_notice:manage":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "UNI_PROG_ADMIN" || actor.role === "OPS_ONBOARDING" || actor.role === "OPS_SUPER_ADMIN") {
          return;
        }
        throw forbiddenError();

      case "student:claim":
      case "student:authorise":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "STUDENT") return;
        throw forbiddenError();

      // --- Phase 2: M06 Scheduling ---
      case "scheduling:template_manage":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "OPS_SUPER_ADMIN" || actor.role === "OPS_ONBOARDING") return;
        if (actor.role === "LAB_DIRECTOR_AUTH") {
          if (context?.resourceLabId && actor.providerLabId !== context.resourceLabId) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        throw forbiddenError();

      case "scheduling:slot_read":
        if (!actor.activeTenantId && !PLATFORM_WIDE_ROLES.has(actor.role)) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        return;

      case "scheduling:book":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "STUDENT") return;
        throw forbiddenError();

      case "scheduling:reschedule":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "STUDENT" ||
          actor.role === "LAB_RECEPTION" ||
          actor.role === "LAB_DIRECTOR_AUTH" ||
          actor.role === "OPS_SUPPORT" ||
          actor.role === "OPS_SUPER_ADMIN"
        ) {
          return;
        }
        throw forbiddenError();

      case "scheduling:attendance":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "LAB_RECEPTION" || actor.role === "LAB_DIRECTOR_AUTH") {
          if (context?.resourceLabId && actor.providerLabId !== context.resourceLabId) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        throw forbiddenError();

      // --- Phase 3: M07 Screening Coordination & CoC ---
      case "screening_order:create":
      case "screening_order:check_in":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "LAB_RECEPTION" ||
          actor.role === "LAB_SCIENTIST_MLS" ||
          actor.role === "LAB_DIRECTOR_AUTH"
        ) {
          if (context?.resourceLabId !== undefined && (!actor.providerLabId || actor.providerLabId !== context.resourceLabId)) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        throw forbiddenError();

      case "screening_order:read":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "STUDENT") {
          if (context?.resourceStudentUserId !== undefined && context.resourceStudentUserId !== actor.userId) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        if (
          actor.role === "LAB_RECEPTION" ||
          actor.role === "LAB_SCIENTIST_MLS" ||
          actor.role === "LAB_DIRECTOR_AUTH"
        ) {
          if (context?.resourceLabId !== undefined && (!actor.providerLabId || actor.providerLabId !== context.resourceLabId)) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        if (
          actor.role === "OPS_SUPPORT" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "QA_AUDITOR"
        ) {
          return;
        }
        throw forbiddenError();

      case "specimen:collect":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "LAB_RECEPTION" ||
          actor.role === "LAB_SCIENTIST_MLS" ||
          actor.role === "LAB_DIRECTOR_AUTH"
        ) {
          if (context?.resourceLabId !== undefined && (!actor.providerLabId || actor.providerLabId !== context.resourceLabId)) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        throw forbiddenError();

      case "specimen:custody_append":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "LAB_RECEPTION" ||
          actor.role === "LAB_SCIENTIST_MLS" ||
          actor.role === "LAB_DIRECTOR_AUTH"
        ) {
          if (context?.resourceLabId !== undefined && (!actor.providerLabId || actor.providerLabId !== context.resourceLabId)) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        throw forbiddenError();

      case "referral:read":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "LAB_RECEPTION" ||
          actor.role === "LAB_SCIENTIST_MLS" ||
          actor.role === "LAB_DIRECTOR_AUTH"
        ) {
          if (!actor.providerLabId) throw forbiddenError();
          return;
        }
        throw forbiddenError();

      // --- Phase 3: M08 Results & Clinical Release ---
      case "result:draft":
      case "result:authorise":
      case "result:amend":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "LAB_SCIENTIST_MLS" || actor.role === "LAB_DIRECTOR_AUTH") {
          if (!actor.providerLabId) throw forbiddenError();
          if (context?.resourceLabId !== undefined && actor.providerLabId !== context.resourceLabId) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        throw forbiddenError();

      case "result:student_read":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "STUDENT") return;
        throw forbiddenError();

      case "result:uni_clinical_read":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "UNI_CLINICAL_AUTH_VIEWER") {
          if (!context?.documentPurpose) {
            throw forbiddenError(
              ERROR_CODES.ERR_PURPOSE_REQUIRED,
              "A documented access purpose (X-Access-Purpose) is required for student-level clinical views."
            );
          }
          return;
        }
        throw forbiddenError(
          ERROR_CODES.ERR_ACCESS_DENIED,
          "Institutional dashboards default to aggregate reporting only."
        );

      // --- Phase 4: M09 Finance, Double-Entry Ledger & Reconciliation ---
      case "finance:fee_schedule_manage":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "OPS_FINANCE" || actor.role === "OPS_SUPER_ADMIN") return;
        throw forbiddenError();

      case "finance:fee_schedule_read":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "OPS_FINANCE" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "UNI_FINANCE_OBSERVER" ||
          actor.role === "UNI_PROG_ADMIN" ||
          actor.role === "QA_AUDITOR" ||
          actor.role === "STUDENT"
        ) {
          return;
        }
        throw forbiddenError();

      case "finance:invoice_create":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "STUDENT" ||
          actor.role === "OPS_FINANCE" ||
          actor.role === "UNI_PROG_ADMIN"
        ) {
          return;
        }
        throw forbiddenError();

      case "finance:payment_initiate":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "STUDENT") return;
        throw forbiddenError();

      case "finance:payment_read":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "STUDENT") {
          if (context?.resourceStudentUserId !== undefined && context.resourceStudentUserId !== actor.userId) {
            throw notFoundAntiEnumError();
          }
          return;
        }
        if (
          actor.role === "OPS_FINANCE" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "QA_AUDITOR"
        ) {
          return;
        }
        throw forbiddenError();

      case "finance:ledger_read":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "OPS_FINANCE" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "QA_AUDITOR" ||
          actor.role === "UNI_FINANCE_OBSERVER"
        ) {
          return;
        }
        throw forbiddenError();

      case "finance:refund_request":
      case "finance:refund_decide":
      case "finance:reconcile":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "OPS_FINANCE") return;
        throw forbiddenError();

      // --- Phase 5: M10 Communications ---
      case "comms:read_own":
      case "comms:manage_prefs":
        if (!actor.activeTenantId && !PLATFORM_WIDE_ROLES.has(actor.role)) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        return;

      case "comms:dlq_manage":
      case "comms:dispatch":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "OPS_SUPPORT" || actor.role === "OPS_SUPER_ADMIN") return;
        throw forbiddenError();

      // --- Phase 5: M11 Workspace Bootstrap Endpoints (Exact 5 Workspaces) ---
      case "workspace:student":
        if (actor.role === "STUDENT" && actor.activeTenantId) return;
        throw forbiddenError();

      case "workspace:lab":
        if (
          (actor.role === "LAB_RECEPTION" ||
            actor.role === "LAB_SCIENTIST_MLS" ||
            actor.role === "LAB_DIRECTOR_AUTH") &&
          actor.activeTenantId
        ) {
          return;
        }
        throw forbiddenError();

      case "workspace:institution":
        if (
          (actor.role === "UNI_PROG_ADMIN" ||
            actor.role === "UNI_FINANCE_OBSERVER" ||
            actor.role === "UNI_CLINICAL_AUTH_VIEWER") &&
          actor.activeTenantId
        ) {
          return;
        }
        throw forbiddenError();

      case "workspace:ops":
        if (
          actor.role === "OPS_SUPPORT" ||
          actor.role === "OPS_ONBOARDING" ||
          actor.role === "OPS_FINANCE" ||
          actor.role === "OPS_SUPER_ADMIN"
        ) {
          return;
        }
        throw forbiddenError();

      case "workspace:qa":
        if (actor.role === "QA_AUDITOR" || actor.role === "OPS_SUPER_ADMIN") return;
        throw forbiddenError();

      // --- Phase 5: M11 k-Suppressed Analytics & Dual-Point AuthZ Exports ---
      case "analytics:institution_aggregate":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "UNI_PROG_ADMIN" ||
          actor.role === "UNI_CLINICAL_AUTH_VIEWER" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "QA_AUDITOR"
        ) {
          return;
        }
        throw forbiddenError();

      case "export:request":
      case "export:download":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "UNI_PROG_ADMIN" ||
          actor.role === "UNI_FINANCE_OBSERVER" ||
          actor.role === "UNI_CLINICAL_AUTH_VIEWER" ||
          actor.role === "OPS_FINANCE" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "QA_AUDITOR"
        ) {
          return;
        }
        throw forbiddenError();

      // --- Phase 5: M12 Support, Confidential Appeals, CAPA & Break-Glass ---
      case "support:create":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        return;

      case "support:read":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "STUDENT" ||
          actor.role === "OPS_SUPPORT" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "QA_AUDITOR" ||
          actor.role === "UNI_CLINICAL_AUTH_VIEWER" ||
          actor.role === "LAB_DIRECTOR_AUTH"
        ) {
          return;
        }
        throw forbiddenError();

      case "support:manage":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "OPS_SUPPORT" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "QA_AUDITOR" ||
          actor.role === "UNI_CLINICAL_AUTH_VIEWER" ||
          actor.role === "LAB_DIRECTOR_AUTH"
        ) {
          return;
        }
        throw forbiddenError();

      case "qa:incident_read":
      case "qa:incident_manage":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "QA_AUDITOR" ||
          actor.role === "OPS_SUPER_ADMIN" ||
          actor.role === "LAB_DIRECTOR_AUTH"
        ) {
          return;
        }
        throw forbiddenError();

      case "qa:incident_close":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "QA_AUDITOR" || actor.role === "OPS_SUPER_ADMIN") return;
        throw forbiddenError();

      case "break_glass:request":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (
          actor.role === "OPS_SUPPORT" ||
          actor.role === "OPS_ONBOARDING" ||
          actor.role === "OPS_SUPER_ADMIN"
        ) {
          return;
        }
        throw forbiddenError();

      case "break_glass:decide":
        if (!actor.activeTenantId) {
          throw forbiddenError(ERROR_CODES.ERR_TENANT_MISMATCH, "Active tenant context required.");
        }
        if (actor.role === "QA_AUDITOR" || actor.role === "OPS_SUPER_ADMIN") return;
        throw forbiddenError();

      default:
        throw forbiddenError();
    }
  }
}
