import { describe, expect, it } from "vitest";
import { loadEnv } from "../src/shared/config/env.js";
import { canSwitchContext, isMfaRequiredForRole } from "../src/modules/m01-identity/domain/session.policy.js";
import { isValidTenantCode, validateSuppressionFloorK } from "../src/modules/m02-tenant/domain/tenant-config.policy.js";
import { assertOutboxPayloadSafe } from "../src/modules/m12-quality-audit/domain/outbox-safety.policy.js";

describe("Domain purity & policy guards (M01 / M02 / M12)", () => {
  it("defaults unapproved external/government flags strictly to false", () => {
    const env = loadEnv({ APP_ENV: "development", NODE_ENV: "development" });
    expect(env.INT_NDLEA_ENABLED).toBe(false);
    expect(env.INT_SIS_ENABLED).toBe(false);
    expect(env.INT_IDV_NIN_ENABLED).toBe(false);
    expect(env.INT_LIS_ENABLED).toBe(false);
    expect(env.INT_PSP_LIVE).toBe(false);
    expect(() => loadEnv({ APP_BRAND_NAME: "APC" })).toThrow(/DEC-001/);
  });

  it("enforces suppressionFloorK >= 5 (DEC-020)", () => {
    expect(validateSuppressionFloorK(4).valid).toBe(false);
    expect(validateSuppressionFloorK(5).valid).toBe(true);
    expect(validateSuppressionFloorK(10).valid).toBe(true);
    expect(isValidTenantCode("TEN-SYN-A")).toBe(true);
    expect(isValidTenantCode("bad")).toBe(false);
  });

  it("enforces MFA requirement on context switch", () => {
    expect(isMfaRequiredForRole("LAB_DIRECTOR_AUTH")).toBe(true);
    expect(canSwitchContext("active", "LAB_DIRECTOR_AUTH", false)).toEqual({
      allowed: false,
      reason: "mfa_required"
    });
    expect(canSwitchContext("active", "LAB_DIRECTOR_AUTH", true)).toEqual({ allowed: true });
    expect(canSwitchContext("revoked", "STUDENT", false)).toEqual({
      allowed: false,
      reason: "inactive_membership"
    });
  });

  it("blocks PII/PHI/clinical fields from entering outbox_events", () => {
    expect(() => assertOutboxPayloadSafe({ orderId: "01950000-0000-7000-8000-000000000001" })).not.toThrow();
    expect(() => assertOutboxPayloadSafe({ resultValue: "presumptive_positive" })).toThrow(/OUTBOX_PII_FORBIDDEN/);
    expect(() => assertOutboxPayloadSafe({ nested: { matricNumber: "SYN/123" } })).toThrow(/OUTBOX_PII_FORBIDDEN/);
  });
});
