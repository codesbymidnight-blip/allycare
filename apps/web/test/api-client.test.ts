import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  createIdempotencyKey,
  formatApiError,
  WORKSPACE_HOME_BY_ROLE
} from "../src/lib/api-client";

describe("@ap-care/web typed API client (Phase 9)", () => {
  const originalDocument = globalThis.document;
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("document", {
      cookie: "other=1; ap_care_csrf=csrf_syn_token_abc"
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalDocument === undefined) {
      // @ts-expect-error restore undefined in node test env
      delete globalThis.document;
    } else {
      globalThis.document = originalDocument;
    }
    fetchMock.mockReset();
  });

  it("sends credentials=include on GET without CSRF header", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" }
      })
    );

    const res = await apiGet<{ ok: boolean }>("/api/v1/auth/me");
    expect(res).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init?.method).toBe("GET");
    expect(init?.credentials).toBe("include");
    const hdrs = init?.headers as Record<string, string>;
    expect(hdrs["X-CSRF-Token"]).toBeUndefined();
  });

  it("attaches X-CSRF-Token, Idempotency-Key and JSON body on POST/PATCH/PUT", async () => {
    for (const [fn, method] of [
      [apiPost, "POST"],
      [apiPatch, "PATCH"],
      [apiPut, "PUT"]
    ] as const) {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ saved: true }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      );
      await fn("/api/v1/student/authorisations", { version: 1 }, { idempotencyKey: "idem-123" });
      const [, init] = fetchMock.mock.calls.at(-1)!;
      expect(init?.method).toBe(method);
      expect(init?.credentials).toBe("include");
      expect(init?.body).toBe(JSON.stringify({ version: 1 }));
      const hdrs = init?.headers as Record<string, string>;
      expect(hdrs["X-CSRF-Token"]).toBe("csrf_syn_token_abc");
      expect(hdrs["Idempotency-Key"]).toBe("idem-123");
      expect(hdrs["Content-Type"]).toBe("application/json");
    }
  });

  it("parses RFC 9457 Problem Details envelope into ApiError with correlationId", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          code: "ERR_SELF_GRANT_FORBIDDEN",
          title: "Forbidden",
          detail: "Self-approval is not permitted.",
          correlationId: "corr-9988"
        }),
        { status: 403, headers: { "content-type": "application/json" } }
      )
    );

    await expect(apiPost("/api/v1/ops/finance/refunds/1/decision", { decision: "approve" })).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ApiError &&
        err.status === 403 &&
        err.code === "ERR_SELF_GRANT_FORBIDDEN" &&
        err.detail === "Self-approval is not permitted." &&
        err.correlationId === "corr-9988"
    );
  });

  it("falls back gracefully when error body is malformed or non-JSON", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response("not-json", { status: 401, headers: { "content-type": "text/plain" } })
    );

    try {
      await apiGet("/api/v1/programmes");
      expect.unreachable("Should have thrown ApiError");
    } catch (err) {
      const formatted = formatApiError(err);
      expect(err).toBeInstanceOf(ApiError);
      expect(formatted.message).toMatch(/Sign in is required/i);
    }
  });

  it("handles network failures cleanly and maps canonical role homes", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(apiGet("/api/v1/health/live")).rejects.toSatisfy(
      (err: unknown) => err instanceof ApiError && err.code === "ERR_NETWORK_UNAVAILABLE" && err.status === 0
    );
    expect(createIdempotencyKey().length).toBeGreaterThan(8);
    expect(WORKSPACE_HOME_BY_ROLE.UNI_PROG_ADMIN).toBe("/institution/dashboard");
    expect(WORKSPACE_HOME_BY_ROLE.LAB_SCIENTIST_MLS).toBe("/lab/dashboard");
    expect(WORKSPACE_HOME_BY_ROLE.QA_AUDITOR).toBe("/qa/dashboard");
  });
});
