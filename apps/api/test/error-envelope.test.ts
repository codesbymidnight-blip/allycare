import { ERROR_CODES } from "@ap-care/shared";
import { describe, expect, it } from "vitest";
import { buildProblemEnvelope, internalSafeError, notFoundAntiEnumError } from "../src/shared/errors/domain-error.js";

describe("RFC 9457 Problem Details error envelope (DAT-005)", () => {
  it("emits deterministic correlationId, code, and safe message", () => {
    const env = buildProblemEnvelope(notFoundAntiEnumError(), "01950000-0000-7000-8000-000000000123");
    expect(env.status).toBe(404);
    expect(env.code).toBe(ERROR_CODES.ERR_RESOURCE_NOT_FOUND);
    expect(env.correlationId).toBe("01950000-0000-7000-8000-000000000123");
    expect(env.retryable).toBe(false);
    expect(env.type).toContain("ERR_RESOURCE_NOT_FOUND");
  });

  it("never exposes stack traces on internal errors", () => {
    const env = internalSafeError();
    expect(env.status).toBe(500);
    expect(env.code).toBe(ERROR_CODES.ERR_INTERNAL_ERROR);
    expect(env.retryable).toBe(true);
    expect(JSON.stringify(env)).not.toMatch(/at\s+\w+\s+\(/);
  });
});
