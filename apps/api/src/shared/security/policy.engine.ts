import { ERROR_CODES, ROLE_POLICY_METADATA, type RoleCode } from "@ap-care/shared";
import { DomainError, forbiddenError, notFoundAntiEnumError } from "../errors/domain-error.js";

export interface SessionActor {
  readonly userId: string;
  readonly role: RoleCode;
  readonly activeTenantId: string | null;
  readonly providerLabId: string | null;
  readonly mfaVerified: boolean;
  readonly hasActiveBreakGlass?: boolean;
}

export type PolicyAction =
  | "tenant:create"
  | "tenant:list"
  | "org_unit:read"
  | "org_unit:write"
  | "tenant_config:read"
  | "tenant_config:write"
  | "audit_log:read"
  | "role:grant_clinical_viewer"
  | "clinical_result:read_raw";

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

  /**
   * Never trust client-supplied tenant_id! Reject mismatches with HTTP 403.
   */
  assertTenantContextMatch(actor: SessionActor, clientSuppliedTenantId?: string | null): void {
    if (clientSuppliedTenantId && actor.activeTenantId && clientSuppliedTenantId !== actor.activeTenantId) {
      throw forbiddenError(
        ERROR_CODES.ERR_TENANT_MISMATCH,
        "Submitted tenant context does not match authenticated session."
      );
    }
  }

  /**
   * Resource-level anti-enumeration: cross-tenant lookups return HTTP 404 (DAT-005 §3).
   */
  assertResourceTenantOwnership(actor: SessionActor, resourceTenantId: string): void {
    if (actor.activeTenantId !== resourceTenantId) {
      throw notFoundAntiEnumError();
    }
  }

  assertCan(
    actor: SessionActor,
    action: PolicyAction,
    context?: { readonly targetUserId?: string; readonly targetRole?: RoleCode; readonly documentPurpose?: string }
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
        if (actor.role === "UNI_PROG_ADMIN" || actor.role === "OPS_ONBOARDING" || actor.role === "OPS_SUPER_ADMIN") {
          return;
        }
        throw forbiddenError();

      case "audit_log:read":
        if (actor.role === "QA_AUDITOR" || actor.role === "OPS_SUPER_ADMIN") return;
        throw forbiddenError();

      case "role:grant_clinical_viewer":
        // Segregation of Duties: UNI_PROG_ADMIN cannot self-grant elevated clinical access!
        if (context?.targetUserId && context.targetUserId === actor.userId) {
          throw forbiddenError(
            ERROR_CODES.ERR_SELF_GRANT_FORBIDDEN,
            "You cannot grant elevated clinical permissions to your own account."
          );
        }
        if (actor.role === "OPS_SUPER_ADMIN") return;
        throw forbiddenError();

      case "clinical_result:read_raw":
        // AP Care Ops has ZERO blanket clinical access (FR-055)!
        if (
          actor.role === "OPS_SUPPORT" ||
          actor.role === "OPS_ONBOARDING" ||
          actor.role === "OPS_FINANCE" ||
          actor.role === "OPS_SUPER_ADMIN"
        ) {
          if (actor.hasActiveBreakGlass) return;
          throw forbiddenError(
            ERROR_CODES.ERR_ACCESS_DENIED,
            "Internal operations staff do not have blanket clinical record access. Use an approved break-glass request."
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
        if (actor.role === "LAB_SCIENTIST_MLS" || actor.role === "LAB_DIRECTOR_AUTH" || actor.role === "STUDENT") {
          return;
        }
        throw forbiddenError();

      default:
        throw forbiddenError();
    }
  }
}
