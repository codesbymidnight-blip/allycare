import "reflect-metadata";
import cookie from "@fastify/cookie";
import { SYNTHETIC_SEED_PASSWORD, SYNTHETIC_TENANTS, SYNTHETIC_TOTP_SECRET, SYNTHETIC_USERS } from "@ap-care/db";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { ProblemDetailsFilter } from "../src/shared/errors/problem-details.filter.js";
import { enterCorrelation } from "../src/shared/observability/correlation.js";
import { TotpService } from "../src/shared/security/totp.service.js";
import { resetTestRedisSecurityKeys } from "./reset-redis-test-keys.js";

const requireDb = process.env.REQUIRE_DB_TESTS === "true";
const hasDb = Boolean(process.env.DATABASE_URL && process.env.DATABASE_AUTH_URL);

if (requireDb && !hasDb) {
  throw new Error("REQUIRE_DB_TESTS=true requires DATABASE_URL and DATABASE_AUTH_URL for API integration tests.");
}

const describeIfDb = hasDb ? describe : describe.skip;

function parseCookies(setCookieHeader: string | string[] | undefined): Record<string, string> {
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : setCookieHeader ? [setCookieHeader] : [];
  const jar: Record<string, string> = {};
  for (const raw of list) {
    const first = raw.split(";")[0] ?? "";
    const eqIdx = first.indexOf("=");
    if (eqIdx > 0) {
      jar[first.slice(0, eqIdx).trim()] = first.slice(eqIdx + 1).trim();
    }
  }
  return jar;
}

function cookieHeader(jar: Record<string, string>): string {
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

describeIfDb("API M01/M02/M12 Live Persistence & Security Integration (Phase 1b)", () => {
  let app: NestFastifyApplication;
  const totp = new TotpService();
  const studentA = SYNTHETIC_USERS.find((u) => u.email === "syn.student.a@example.invalid")!;
  const adminA = SYNTHETIC_USERS.find((u) => u.email === "syn.admin.a@example.invalid")!;
  const adminB = SYNTHETIC_USERS.find((u) => u.email === "syn.admin.b@example.invalid")!;
  const qaAuditor = SYNTHETIC_USERS.find((u) => u.email === "syn.qa.auditor@example.invalid")!;
  const opsAdmin = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.admin@example.invalid")!;

  beforeAll(async () => {
    await resetTestRedisSecurityKeys();
    app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), { logger: false });
    await app.register(cookie as unknown as Parameters<typeof app.register>[0], {
      secret: process.env.SESSION_SECRET ?? "synthetic_test_secret_0123456789_0123456789"
    });
    app.useGlobalFilters(new ProblemDetailsFilter());
    const fastify = app.getHttpAdapter().getInstance();
    fastify.addHook("onRequest", (req, reply, done) => {
      const incoming = typeof req.headers["x-correlation-id"] === "string" ? req.headers["x-correlation-id"] : undefined;
      const safeId = enterCorrelation(incoming);
      reply.header("x-correlation-id", safeId);
      done();
    });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  async function loginAs(email: string, password = SYNTHETIC_SEED_PASSWORD) {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email, password }
    });
    const jar = parseCookies(res.headers["set-cookie"]);
    return { res, jar, csrf: jar.ap_care_csrf ?? "" };
  }

  async function verifyMfaFor(jar: Record<string, string>, csrf: string, offsetSeconds = 0) {
    const code = totp.generateCode(SYNTHETIC_TOTP_SECRET, Date.now() + offsetSeconds * 1000);
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/mfa/verify",
      headers: { cookie: cookieHeader(jar), "x-csrf-token": csrf },
      payload: { code }
    });
    const updatedJar = parseCookies(res.headers["set-cookie"]);
    return { res, jar: { ...jar, ...updatedJar }, csrf: updatedJar.ap_care_csrf ?? csrf, code };
  }

  it("reports real DB connectivity on /health/ready and valid UUID correlation header", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/health/ready",
      headers: { "x-correlation-id": "not-a-valid-uuid\nINJECT" }
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().database).toBe("ok");
    const cid = String(res.headers["x-correlation-id"] ?? "");
    expect(cid).toMatch(/^[0-9a-f-]{36}$/i);
    expect(cid).not.toBe("generated");
  });

  it("enforces anti-enumeration on login, HttpOnly cookie flags, CSRF, and logout revocation", async () => {
    const unknown = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "nobody@example.invalid", password: "WrongPassword!2026" }
    });
    expect(unknown.statusCode).toBe(401);
    expect(unknown.json().message).toBe("Email or password was not recognised.");

    const { res, jar, csrf } = await loginAs(studentA.email);
    expect(res.statusCode).toBe(200);
    const rawSetCookie = String(res.headers["set-cookie"]);
    expect(rawSetCookie.toLowerCase()).toContain("httponly");
    expect(rawSetCookie.toLowerCase()).toContain("samesite=lax");

    // Mutating logout without CSRF token MUST fail 403!
    const noCsrf = await app.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: { cookie: cookieHeader(jar) }
    });
    expect(noCsrf.statusCode).toBe(403);

    // Valid logout revokes DB session
    const logout = await app.inject({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: { cookie: cookieHeader(jar), "x-csrf-token": csrf }
    });
    expect(logout.statusCode).toBe(204);

    // Old cookie is immediately dead
    const afterLogout = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: { cookie: cookieHeader(jar) }
    });
    expect(afterLogout.statusCode).toBe(401);
  });

  it("enforces auth before validation (401 not 400/422) on protected endpoints (F-07c)", async () => {
    const cfg = await app.inject({
      method: "POST",
      url: "/api/v1/institution/config",
      payload: { suppressionFloorK: 1 }
    });
    expect(cfg.statusCode).toBe(401);

    const audit = await app.inject({
      method: "GET",
      url: "/api/v1/qa/audit-logs?limit=999"
    });
    expect(audit.statusCode).toBe(401);
  });

  it("enforces MFA gate, TOTP replay rejection, tenant isolation & anti-enum 404", async () => {
    const login = await loginAs(adminA.email);
    expect(login.res.statusCode).toBe(200);
    expect(login.res.json().user.mfaRequired).toBe(true);

    // Before MFA verify -> 403 ERR_MFA_REQUIRED
    const preMfa = await app.inject({
      method: "GET",
      url: "/api/v1/institution/org-units",
      headers: { cookie: cookieHeader(login.jar) }
    });
    expect(preMfa.statusCode).toBe(403);
    expect(preMfa.json().code).toBe("ERR_MFA_REQUIRED");

    // Verify MFA -> succeeds & rotates session token
    const mfa = await verifyMfaFor(login.jar, login.csrf);
    expect(mfa.res.statusCode).toBe(200);
    expect(mfa.jar.ap_care_session).not.toBe(login.jar.ap_care_session);

    // Replaying exact same TOTP code -> rejected 403!
    const replay = await app.inject({
      method: "POST",
      url: "/api/v1/auth/mfa/verify",
      headers: { cookie: cookieHeader(mfa.jar), "x-csrf-token": mfa.csrf },
      payload: { code: mfa.code }
    });
    expect(replay.statusCode).toBe(403);

    // Tenant A sees ONLY MAIN-SYN-A
    const unitsA = await app.inject({
      method: "GET",
      url: "/api/v1/institution/org-units",
      headers: { cookie: cookieHeader(mfa.jar) }
    });
    expect(unitsA.statusCode).toBe(200);
    expect(unitsA.json().every((u: { tenantId: string }) => u.tenantId === SYNTHETIC_TENANTS.A.id)).toBe(true);

    // Suppression floor < 5 rejected 422
    const badCfg = await app.inject({
      method: "POST",
      url: "/api/v1/institution/config",
      headers: { cookie: cookieHeader(mfa.jar), "x-csrf-token": mfa.csrf },
      payload: { suppressionFloorK: 3 }
    });
    expect(badCfg.statusCode).toBe(422);

    // Tenant B admin trying to patch Tenant A org unit -> 404 anti-enumeration
    const unitAId = unitsA.json()[0].id as string;
    const loginB = await loginAs(adminB.email);
    const mfaB = await verifyMfaFor(loginB.jar, loginB.csrf);
    const crossPatch = await app.inject({
      method: "PATCH",
      url: `/api/v1/institution/org-units/${unitAId}`,
      headers: { cookie: cookieHeader(mfaB.jar), "x-csrf-token": mfaB.csrf },
      payload: { name: "Tampered", expectedVersion: 1 }
    });
    expect(crossPatch.statusCode).toBe(404);
  });

  it("blocks STUDENT from audit explorer & membership management, allows QA_AUDITOR cursor pagination", async () => {
    const studentLogin = await loginAs(studentA.email);
    const studentAudit = await app.inject({
      method: "GET",
      url: "/api/v1/qa/audit-logs",
      headers: { cookie: cookieHeader(studentLogin.jar) }
    });
    expect(studentAudit.statusCode).toBe(403);

    const studentEscalate = await app.inject({
      method: "POST",
      url: "/api/v1/admin/memberships",
      headers: { cookie: cookieHeader(studentLogin.jar), "x-csrf-token": studentLogin.csrf },
      payload: {
        targetUserId: studentA.id,
        targetTenantId: SYNTHETIC_TENANTS.A.id,
        targetRole: "OPS_SUPER_ADMIN"
      }
    });
    expect(studentEscalate.statusCode).toBe(403);

    // QA_AUDITOR with MFA reads cursor-paginated audit logs
    const qaLogin = await loginAs(qaAuditor.email);
    const qaMfa = await verifyMfaFor(qaLogin.jar, qaLogin.csrf);
    const page1 = await app.inject({
      method: "GET",
      url: "/api/v1/qa/audit-logs?limit=2",
      headers: { cookie: cookieHeader(qaMfa.jar) }
    });
    expect(page1.statusCode).toBe(200);
    expect(page1.json().items.length).toBeGreaterThanOrEqual(1);

    // OPS_SUPER_ADMIN cannot self-grant membership
    const opsLogin = await loginAs(opsAdmin.email);
    const opsMfa = await verifyMfaFor(opsLogin.jar, opsLogin.csrf);
    const selfGrant = await app.inject({
      method: "POST",
      url: "/api/v1/admin/memberships",
      headers: { cookie: cookieHeader(opsMfa.jar), "x-csrf-token": opsMfa.csrf },
      payload: {
        targetUserId: opsAdmin.id,
        targetTenantId: null,
        targetRole: "OPS_SUPER_ADMIN"
      }
    });
    expect(selfGrant.statusCode).toBe(403);
    expect(selfGrant.json().code).toBe("ERR_SELF_GRANT_FORBIDDEN");
  });
});
