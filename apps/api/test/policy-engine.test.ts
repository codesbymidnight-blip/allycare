import { CANONICAL_ROLES, ERROR_CODES } from "@ap-care/shared";
import { describe, expect, it } from "vitest";
import { PolicyEngine, type SessionActor } from "../src/shared/security/policy.engine.js";

describe("PolicyEngine (deny-by-default RBAC + ABAC across 13 roles)", () => {
  const engine = new PolicyEngine();
  const tenantA = "01950000-0000-7000-8000-000000000001";
  const tenantB = "01950000-0000-7000-8000-000000000002";

  const makeActor = (overrides: Partial<SessionActor>): SessionActor => ({
    userId: "01950000-0000-7000-8000-000000000099",
    role: "STUDENT",
    activeTenantId: tenantA,
    providerLabId: null,
    mfaVerified: false,
    ...overrides
  });

  it("blocks privileged roles missing MFA with ERR_MFA_REQUIRED", () => {
    const adminNoMfa = makeActor({ role: "UNI_PROG_ADMIN", mfaVerified: false });
    expect(() => engine.assertCan(adminNoMfa, "org_unit:read")).toThrowError(/Multi-factor/);
  });

  it("rejects mismatched client-supplied tenant_id with HTTP 403", () => {
    const student = makeActor({ role: "STUDENT", activeTenantId: tenantA });
    expect(() => engine.assertTenantContextMatch(student, tenantB)).toThrowError(
      expect.objectContaining({ status: 403, code: ERROR_CODES.ERR_TENANT_MISMATCH })
    );
  });

  it("returns HTTP 404 anti-enumeration for cross-tenant resource lookups", () => {
    const student = makeActor({ role: "STUDENT", activeTenantId: tenantA });
    expect(() => engine.assertResourceTenantOwnership(student, tenantB)).toThrowError(
      expect.objectContaining({ status: 404, code: ERROR_CODES.ERR_RESOURCE_NOT_FOUND })
    );
  });

  it("denies Ops blanket clinical result read unless active, unexpired, scoped Break-Glass grant exists (FR-055)", () => {
    for (const opsRole of ["OPS_SUPPORT", "OPS_ONBOARDING", "OPS_FINANCE", "OPS_SUPER_ADMIN"] as const) {
      const opsActor = makeActor({ role: opsRole, mfaVerified: true });
      expect(() =>
        engine.assertCan(opsActor, "clinical_result:read_raw", { targetTenantId: tenantA, targetResourceId: "res-1" })
      ).toThrowError(expect.objectContaining({ status: 403 }));

      const opsWithBg = makeActor({
        role: opsRole,
        mfaVerified: true,
        breakGlassGrant: {
          grantId: "bg-valid",
          expiresAtMs: Date.now() + 60_000,
          targetTenantId: tenantA,
          targetResourceId: "res-1"
        }
      });
      expect(() =>
        engine.assertCan(opsWithBg, "clinical_result:read_raw", { targetTenantId: tenantA, targetResourceId: "res-1" })
      ).not.toThrow();
    }
  });

  it("blocks UNI_PROG_ADMIN from self-granting elevated clinical viewer access (SoD)", () => {
    const uniAdmin = makeActor({ role: "UNI_PROG_ADMIN", mfaVerified: true });
    expect(() =>
      engine.assertCan(uniAdmin, "role:grant_clinical_viewer", {
        targetUserId: uniAdmin.userId,
        targetRole: "UNI_CLINICAL_AUTH_VIEWER"
      })
    ).toThrowError(expect.objectContaining({ status: 403, code: ERROR_CODES.ERR_SELF_GRANT_FORBIDDEN }));
  });

  it("requires documented purpose for UNI_CLINICAL_AUTH_VIEWER (FR-050)", () => {
    const clinViewer = makeActor({ role: "UNI_CLINICAL_AUTH_VIEWER", mfaVerified: true });
    expect(() => engine.assertCan(clinViewer, "clinical_result:read_raw")).toThrowError(
      expect.objectContaining({ status: 403, code: ERROR_CODES.ERR_PURPOSE_REQUIRED })
    );
    expect(() =>
      engine.assertCan(clinViewer, "clinical_result:read_raw", { documentPurpose: "welfare_followup" })
    ).not.toThrow();
  });

  it("covers all 13 canonical roles with explicit audit log restriction", () => {
    expect(CANONICAL_ROLES).toHaveLength(13);
    for (const role of CANONICAL_ROLES) {
      const actor = makeActor({ role, mfaVerified: true });
      if (role === "QA_AUDITOR" || role === "OPS_SUPER_ADMIN") {
        expect(() => engine.assertCan(actor, "audit_log:read")).not.toThrow();
      } else {
        expect(() => engine.assertCan(actor, "audit_log:read")).toThrowError();
      }
    }
  });
});
