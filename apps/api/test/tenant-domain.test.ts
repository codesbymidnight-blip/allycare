import { describe, expect, it } from "vitest";
import { loadEnv } from "../src/shared/config/env.js";
import { resolveSafeCorrelationId } from "../src/shared/observability/correlation.js";
import { PasswordService } from "../src/shared/security/password.service.js";
import { PolicyEngine, type SessionActor } from "../src/shared/security/policy.engine.js";
import { canSwitchContext, isMfaRequiredForRole } from "../src/modules/m01-identity/domain/session.policy.js";
import { isValidTenantCode, validateSuppressionFloorK } from "../src/modules/m02-tenant/domain/tenant-config.policy.js";
import { assertOutboxPayloadSafe } from "../src/modules/m12-quality-audit/domain/outbox-safety.policy.js";

describe("Domain purity & policy guards (M01 / M02 / M12)", () => {
  it("defaults unapproved external/government flags strictly to false and rejects prod defaults", () => {
    const env = loadEnv({ APP_ENV: "development", NODE_ENV: "development" });
    expect(env.INT_NDLEA_ENABLED).toBe(false);
    expect(env.INT_SIS_ENABLED).toBe(false);
    expect(env.INT_IDV_NIN_ENABLED).toBe(false);
    expect(env.INT_LIS_ENABLED).toBe(false);
    expect(env.INT_PSP_LIVE).toBe(false);
    expect(() => loadEnv({ APP_BRAND_NAME: "APC" })).toThrow(/DEC-001/);
    expect(() => loadEnv({ APP_ENV: "production", NODE_ENV: "production" })).toThrow(/production/i);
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

  it("blocks PII/PHI/clinical fields inside nested objects AND arrays with case-insensitive matching (F-05)", () => {
    expect(() => assertOutboxPayloadSafe({ orderId: "01950000-0000-7000-8000-000000000001" })).not.toThrow();
    expect(() => assertOutboxPayloadSafe({ resultValue: "presumptive_positive" })).toThrow(/OUTBOX_PII_FORBIDDEN/);
    expect(() => assertOutboxPayloadSafe({ nested: { matricNumber: "SYN/123" } })).toThrow(/OUTBOX_PII_FORBIDDEN/);
    expect(() => assertOutboxPayloadSafe({ items: [{ EMAIL_ADDRESS_X: "ok", email: "syn@example.invalid" }] })).toThrow(/OUTBOX_PII_FORBIDDEN/);
    expect(() => assertOutboxPayloadSafe({ items: [{ result_value: "negative" }] })).toThrow(/OUTBOX_PII_FORBIDDEN/);
    expect(() => assertOutboxPayloadSafe({ headers: { "Set-Cookie": "abc" } })).toThrow(/OUTBOX_PII_FORBIDDEN/);
  });

  it("validates correlation IDs strictly as UUIDs (F-06)", () => {
    const valid = "01950000-0000-7000-8000-000000000123";
    expect(resolveSafeCorrelationId(valid)).toBe(valid);
    const sanitized = resolveSafeCorrelationId("malicious\nlog-injection");
    expect(sanitized).toMatch(/^[0-9a-f-]{36}$/i);
    expect(sanitized).not.toContain("malicious");
  });

  it("caps password length at 128 characters to prevent Argon2id DoS (F-08)", async () => {
    const svc = new PasswordService();
    await expect(svc.hashPassword("a".repeat(129))).rejects.toThrow(/128/);
  });

  it("enforces structured unexpired break-glass and rejects null tenant for non-platform roles (F-07)", () => {
    const engine = new PolicyEngine();
    const studentNullTenant: SessionActor = {
      userId: "01950000-0000-7000-8000-000000000101",
      role: "STUDENT",
      activeTenantId: null,
      providerLabId: null,
      mfaVerified: false
    };
    expect(() => engine.assertTenantContextMatch(studentNullTenant, "01950000-0000-7000-8000-000000000001")).toThrow();

    const opsExpiredBg: SessionActor = {
      userId: "01950000-0000-7000-8000-000000000105",
      role: "OPS_SUPER_ADMIN",
      activeTenantId: null,
      providerLabId: null,
      mfaVerified: true,
      breakGlassGrant: {
        grantId: "bg-1",
        expiresAtMs: Date.now() - 1000,
        targetTenantId: "01950000-0000-7000-8000-000000000001",
        targetResourceId: "res-1"
      }
    };
    expect(() =>
      engine.assertCan(opsExpiredBg, "clinical_result:read_raw", {
        targetTenantId: "01950000-0000-7000-8000-000000000001",
        targetResourceId: "res-1"
      })
    ).toThrow();
  });
});
