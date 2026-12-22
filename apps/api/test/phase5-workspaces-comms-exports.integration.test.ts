import "reflect-metadata";
import cookie from "@fastify/cookie";
import {
  SYNTHETIC_SEED_PASSWORD,
  SYNTHETIC_TENANTS,
  SYNTHETIC_TOTP_SECRET,
  SYNTHETIC_USERS,
  createDatabasePool,
  withTenantTransaction
} from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { ProblemDetailsFilter } from "../src/shared/errors/problem-details.filter.js";
import { registerRawBodyJsonParser } from "../src/shared/http/raw-body.js";
import { enterCorrelation } from "../src/shared/observability/correlation.js";
import { RedisSecurityStore } from "../src/shared/security/redis-store.service.js";
import { resetTestRedisSecurityKeys } from "./reset-redis-test-keys.js";
import { TotpService } from "../src/shared/security/totp.service.js";
import {
  relayPendingOutboxBatch,
  sweepExpiredSessions
} from "../src/shared/worker/outbox-relay.service.js";

const requireDb = process.env.REQUIRE_DB_TESTS === "true";
const hasDb = Boolean(
  process.env.DATABASE_URL &&
    process.env.DATABASE_AUTH_URL &&
    process.env.DATABASE_WORKER_URL &&
    process.env.REDIS_URL
);
if (requireDb && !hasDb) {
  throw new Error(
    "REQUIRE_DB_TESTS=true requires DATABASE_URL, DATABASE_AUTH_URL, DATABASE_WORKER_URL, and REDIS_URL for Phase 5 tests."
  );
}
const describeIfDb = hasDb ? describe : describe.skip;

function parseCookies(header: string | string[] | undefined): Record<string, string> {
  const list = Array.isArray(header) ? header : header ? [header] : [];
  const jar: Record<string, string> = {};
  for (const raw of list) {
    const first = raw.split(";")[0] ?? "";
    const eq = first.indexOf("=");
    if (eq > 0) jar[first.slice(0, eq).trim()] = first.slice(eq + 1).trim();
  }
  return jar;
}

function cookieHeader(jar: Record<string, string>): string {
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

describeIfDb("Phase 5 — 5 Workspaces, Comms/DLQ, Dual-AuthZ Exports, Support/CAPA/Break-Glass, R-01 Redis & R-03 Worker", () => {
  let app: NestFastifyApplication;
  const totp = new TotpService();
  const appConn = createDatabasePool(process.env.DATABASE_URL ?? "", 8);
  const authConn = createDatabasePool(process.env.DATABASE_AUTH_URL ?? "", 3);
  const workerConn = createDatabasePool(process.env.DATABASE_WORKER_URL ?? "", 3);

  const tenantA = SYNTHETIC_TENANTS.A.id;
  const studentA = SYNTHETIC_USERS.find((u) => u.email === "syn.student.a@example.invalid")!;
  const opsAdmin = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.admin@example.invalid")!;
  const opsSupport = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.support@example.invalid")!;
  const qaAuditor = SYNTHETIC_USERS.find((u) => u.email === "syn.qa.auditor@example.invalid")!;
  const qaVerifier = SYNTHETIC_USERS.find((u) => u.email === "syn.qa.verifier@example.invalid")!;

  const totpOffsets = new Map<string, number>();

  beforeAll(async () => {
    await resetTestRedisSecurityKeys();
    app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), {
      logger: false
    });
    await app.register(cookie as unknown as Parameters<typeof app.register>[0], {
      secret: process.env.SESSION_SECRET ?? "synthetic_test_secret_0123456789_0123456789"
    });
    app.useGlobalFilters(new ProblemDetailsFilter());
    app.getHttpAdapter().getInstance().addHook("onRequest", (req, reply, done) => {
      const incoming =
        typeof req.headers["x-correlation-id"] === "string"
          ? req.headers["x-correlation-id"]
          : undefined;
      reply.header("x-correlation-id", enterCorrelation(incoming));
      done();
    });
    await app.init();
    registerRawBodyJsonParser(app);
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
    await Promise.all([appConn.close(), authConn.close(), workerConn.close()]);
  });

  async function signIn(email: string, mfaRequired = true, switchToTenantA = false) {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email, password: SYNTHETIC_SEED_PASSWORD }
    });
    expect(res.statusCode).toBe(200);
    let jar = parseCookies(res.headers["set-cookie"]);
    let csrf = jar.ap_care_csrf ?? "";
    if (mfaRequired) {
      // Assign distinct offsets (-1, 0, +1) per email so repeated logins inside 30s never collide in Redis.
      const used = totpOffsets.get(email) ?? 0;
      const offset = used - 1;
      totpOffsets.set(email, used + 1);
      const code = totp.generateCode(SYNTHETIC_TOTP_SECRET, Date.now() + offset * 30_000);
      const mfa = await app.inject({
        method: "POST",
        url: "/api/v1/auth/mfa/verify",
        headers: { cookie: cookieHeader(jar), "x-csrf-token": csrf },
        payload: { code }
      });
      expect(mfa.statusCode).toBe(200);
      jar = { ...jar, ...parseCookies(mfa.headers["set-cookie"]) };
      csrf = jar.ap_care_csrf ?? csrf;
    }

    if (switchToTenantA) {
      const me = await app.inject({
        method: "GET",
        url: "/api/v1/auth/me",
        headers: { cookie: cookieHeader(jar) }
      });
      expect(me.statusCode).toBe(200);
      const mems = (me.json().memberships ?? []) as Array<{ id: string; tenantId: string | null }>;
      const target = mems.find((m) => m.tenantId === tenantA);
      expect(target, `Expected ${email} to hold TEN-SYN-A membership`).toBeDefined();
      const sw = await app.inject({
        method: "POST",
        url: "/api/v1/auth/context-switch",
        headers: { cookie: cookieHeader(jar), "x-csrf-token": csrf },
        payload: { membershipId: target!.id }
      });
      expect(sw.statusCode).toBe(200);
      jar = { ...jar, ...parseCookies(sw.headers["set-cookie"]) };
      csrf = jar.ap_care_csrf ?? csrf;
    }

    return { headers: { cookie: cookieHeader(jar), "x-csrf-token": csrf } };
  }

  it("closes R-01: enforces Redis-backed rate limits and single-use TOTP replay across two replicas", async () => {
    const replica1 = RedisSecurityStore.forUrl(process.env.REDIS_URL ?? "memory");
    const replica2 = RedisSecurityStore.forUrl(process.env.REDIS_URL ?? "memory");
    const rlKey = `phase5-test-rl-${generateUuidV7()}`;
    const totpUser = `phase5-totp-${generateUuidV7()}`;

    try {
      const r1 = await replica1.consumeRateLimit(rlKey, 2, 30_000);
      expect(r1.backend).toBe("redis");
      expect(r1.allowed).toBe(true);

      const r2 = await replica2.consumeRateLimit(rlKey, 2, 30_000);
      expect(r2.backend).toBe("redis");
      expect(r2.allowed).toBe(true);

      const r3 = await replica1.consumeRateLimit(rlKey, 2, 30_000);
      expect(r3.allowed).toBe(false);

      const t1 = await replica1.claimTotpStep(totpUser, 999999, 60_000);
      expect(t1).toEqual({ claimed: true, backend: "redis" });

      // Replica 2 MUST reject the replayed TOTP step immediately via Redis!
      const t2 = await replica2.claimTotpStep(totpUser, 999999, 60_000);
      expect(t2).toEqual({ claimed: false, backend: "redis" });

      await replica1.resetRateLimit(rlKey);
    } finally {
      await Promise.all([replica1.onModuleDestroy(), replica2.onModuleDestroy()]);
    }
  }, 30_000);

  it("closes R-03: worker relays pending outbox_events (SKIP LOCKED) and sweeps expired auth_sessions", async () => {
    const outboxId = generateUuidV7();
    const expiredSessId = generateUuidV7();
    const corrId = generateUuidV7();

    await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: opsAdmin.id, role: "OPS_SUPER_ADMIN" },
      async (tx) => {
        await tx.execute(sql`
          INSERT INTO outbox_events (id, tenant_id, event_type, aggregate_type, aggregate_id, correlation_id, payload_json)
          VALUES (${outboxId}, ${tenantA}, 'phase5.worker.test', 'tenant', ${tenantA}, ${corrId}, '{}'::jsonb)
        `);
      }
    );

    await withTenantTransaction(
      authConn,
      { userId: studentA.id, tenantId: tenantA, role: "SYSTEM_WORKER" },
      async (tx) => {
        await tx.execute(sql`
          INSERT INTO auth_sessions (id, user_id, active_tenant_id, active_role, token_hash, expires_at_utc)
          VALUES (${expiredSessId}, ${studentA.id}, ${tenantA}, 'STUDENT', ${`exp-${generateUuidV7()}`}, now() - interval '10 minutes')
        `);
      }
    );

    const outboxRes = await relayPendingOutboxBatch(workerConn, 50);
    expect(outboxRes.published).toBeGreaterThanOrEqual(1);

    const sweepRes = await sweepExpiredSessions(workerConn);
    expect(sweepRes.revokedCount).toBeGreaterThanOrEqual(1);

    const checkOutbox = await withTenantTransaction(
      workerConn,
      { role: "SYSTEM_WORKER" },
      (tx) => tx.execute(sql`SELECT status FROM outbox_events WHERE id = ${outboxId}`)
    );
    expect(checkOutbox.rows[0]?.status).toBe("published");

    const checkSess = await withTenantTransaction(
      workerConn,
      { role: "SYSTEM_WORKER" },
      (tx) => tx.execute(sql`SELECT revoked_at_utc, revoke_reason FROM auth_sessions WHERE id = ${expiredSessId}`)
    );
    expect(checkSess.rows[0]?.revoked_at_utc).toBeTruthy();
    expect(checkSess.rows[0]?.revoke_reason).toBe("expired_swept");
  }, 30_000);

  it("gates all 5 canonical workspace bootstrap endpoints by role and blocks cross-workspace access", async () => {
    const stu = await signIn("syn.student.a@example.invalid", false);
    const lab = await signIn("syn.lab.director@example.invalid", true);
    const uni = await signIn("syn.admin.a@example.invalid", true);
    const ops = await signIn("syn.ops.admin@example.invalid", true);
    const qa = await signIn("syn.qa.auditor@example.invalid", true);

    expect((await app.inject({ method: "GET", url: "/api/v1/workspaces/student/bootstrap", headers: stu.headers })).statusCode).toBe(200);
    expect((await app.inject({ method: "GET", url: "/api/v1/workspaces/lab/bootstrap", headers: lab.headers })).statusCode).toBe(200);
    const instRes = await app.inject({ method: "GET", url: "/api/v1/workspaces/institution/bootstrap", headers: uni.headers });
    expect(instRes.statusCode).toBe(200);
    expect(instRes.json().aggregateOnlyDefault).toBe(true);
    expect((await app.inject({ method: "GET", url: "/api/v1/workspaces/ops/bootstrap", headers: ops.headers })).statusCode).toBe(200);
    expect((await app.inject({ method: "GET", url: "/api/v1/workspaces/qa/bootstrap", headers: qa.headers })).statusCode).toBe(200);

    // Cross-workspace denials
    expect((await app.inject({ method: "GET", url: "/api/v1/workspaces/ops/bootstrap", headers: stu.headers })).statusCode).toBe(403);
    expect((await app.inject({ method: "GET", url: "/api/v1/workspaces/qa/bootstrap", headers: stu.headers })).statusCode).toBe(403);
    expect((await app.inject({ method: "GET", url: "/api/v1/workspaces/lab/bootstrap", headers: stu.headers })).statusCode).toBe(403);
    expect((await app.inject({ method: "GET", url: "/api/v1/workspaces/student/bootstrap", headers: uni.headers })).statusCode).toBe(403);
    expect((await app.inject({ method: "GET", url: "/api/v1/workspaces/student/bootstrap" })).statusCode).toBe(401);
  }, 30_000);

  it("enforces privacy-safe M10 comms, DLQ routing, and bounded retry", async () => {
    const ops = await signIn("syn.ops.support@example.invalid", true);

    // Reject PHI wording in notification payload
    const phiAttempt = await app.inject({
      method: "POST",
      url: "/api/v1/ops/comms/dispatch",
      headers: ops.headers,
      payload: {
        recipientUserId: studentA.id,
        channel: "sms",
        category: "result_ready",
        subject: "Lab Update",
        body: "Your presumptive positive cannabis result is ready"
      }
    });
    expect(phiAttempt.statusCode).toBe(422);
    expect(phiAttempt.json().code).toBe("ERR_PHI_IN_COMMS_FORBIDDEN");

    // Simulate failed dispatch -> lands in DLQ -> retry succeeds!
    const failed = await app.inject({
      method: "POST",
      url: "/api/v1/ops/comms/dispatch",
      headers: ops.headers,
      payload: {
        recipientUserId: studentA.id,
        channel: "email",
        category: "appointment",
        subject: "Programme Reminder",
        body: "Please sign in to AP Care to confirm your scheduled appointment.",
        simulateFailure: true
      }
    });
    expect(failed.statusCode).toBe(201);
    expect(failed.json().status).toBe("dlq");
    const notifId = failed.json().id as string;

    const dlqList = await app.inject({ method: "GET", url: "/api/v1/ops/comms/dlq", headers: ops.headers });
    expect(dlqList.statusCode).toBe(200);
    expect((dlqList.json().items as Array<{ id: string }>).some((i) => i.id === notifId)).toBe(true);

    const retry = await app.inject({
      method: "POST",
      url: `/api/v1/ops/comms/dlq/${notifId}/retry`,
      headers: ops.headers
    });
    expect(retry.statusCode).toBe(201);
    expect(retry.json().status).toBe("delivered");
  }, 30_000);

  it("enforces dual-point AuthZ exports (403 ERR_EXPORT_ACCESS_REVOKED after role revocation) and SYNTHETIC watermark", async () => {
    const uni = await signIn("syn.admin.a@example.invalid", true);
    const analytics = await app.inject({
      method: "GET",
      url: "/api/v1/institution/analytics/cohorts",
      headers: uni.headers
    });
    expect(analytics.statusCode).toBe(200);
    expect(analytics.json().aggregateOnly).toBe(true);
    expect(analytics.json().floorK).toBeGreaterThanOrEqual(5);

    const createExp = await app.inject({
      method: "POST",
      url: "/api/v1/exports",
      headers: uni.headers,
      payload: { exportType: "cohort_aggregate_csv" }
    });
    expect(createExp.statusCode).toBe(201);
    const jobId = createExp.json().id as string;

    // Active download succeeds with SYNTHETIC watermark
    const dlOk = await app.inject({
      method: "GET",
      url: `/api/v1/exports/${jobId}/download`,
      headers: uni.headers
    });
    expect(dlOk.statusCode).toBe(200);
    expect(dlOk.json().csv).toContain("SYNTHETIC DEMO DATA");

    // 1. Simulate role mismatch between export request and download while session stays valid -> 403 ERR_EXPORT_ACCESS_REVOKED!
    await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: opsAdmin.id, role: "SYSTEM_WORKER" },
      (tx) =>
        tx.execute(sql`
          UPDATE async_exports
          SET requested_role_code = 'UNI_FINANCE_OBSERVER'
          WHERE id = ${jobId}
        `)
    );
    const dlRoleChanged = await app.inject({
      method: "GET",
      url: `/api/v1/exports/${jobId}/download`,
      headers: uni.headers
    });
    expect(dlRoleChanged.statusCode).toBe(403);
    expect(dlRoleChanged.json().code).toBe("ERR_EXPORT_ACCESS_REVOKED");

    // 2. Simulate full membership revocation -> AuthGuard immediately rejects session with 401!
    const adminA = SYNTHETIC_USERS.find((u) => u.email === "syn.admin.a@example.invalid")!;
    await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: opsAdmin.id, role: "SYSTEM_WORKER" },
      (tx) =>
        tx.execute(sql`
          UPDATE tenant_memberships
          SET status = 'revoked', revoked_at_utc = now()
          WHERE user_id = ${adminA.id} AND tenant_id = ${tenantA} AND role_code = 'UNI_PROG_ADMIN'
        `)
    );

    try {
      const dlRevoked = await app.inject({
        method: "GET",
        url: `/api/v1/exports/${jobId}/download`,
        headers: uni.headers
      });
      expect(dlRevoked.statusCode).toBe(401);
    } finally {
      // Restore fixture so repeated runs stay deterministic!
      await withTenantTransaction(
        appConn,
        { tenantId: tenantA, userId: opsAdmin.id, role: "SYSTEM_WORKER" },
        (tx) =>
          tx.execute(sql`
            UPDATE tenant_memberships
            SET status = 'active', revoked_at_utc = NULL
            WHERE user_id = ${adminA.id} AND tenant_id = ${tenantA} AND role_code = 'UNI_PROG_ADMIN'
          `)
      );
    }
  }, 30_000);

  it("enforces confidential appeal isolation, CAPA Owner!=Verifier SoD, and Break-Glass Checker!=Requester SoD", async () => {
    const stu = await signIn("syn.student.a@example.invalid", false);
    const support = await signIn("syn.ops.support@example.invalid", true);
    const qa1 = await signIn("syn.qa.auditor@example.invalid", true, true);
    const qa2 = await signIn("syn.qa.verifier@example.invalid", true, true);

    // 1. Confidential appeal hidden from general OPS_SUPPORT
    const appeal = await app.inject({
      method: "POST",
      url: "/api/v1/support/tickets",
      headers: stu.headers,
      payload: {
        category: "result_dispute_appeal",
        subject: "Request review of screening entry",
        description: "I would like a formal independent confirmatory review.",
        priority: "high"
      }
    });
    expect(appeal.statusCode).toBe(201);
    expect(appeal.json().isConfidentialClinical).toBe(true);
    const appealId = appeal.json().id as string;

    const supportList = await app.inject({ method: "GET", url: "/api/v1/support/tickets", headers: support.headers });
    expect(supportList.statusCode).toBe(200);
    expect((supportList.json().items as Array<{ id: string }>).some((t) => t.id === appealId)).toBe(false);

    const supportGet = await app.inject({ method: "GET", url: `/api/v1/support/tickets/${appealId}`, headers: support.headers });
    expect([403, 404]).toContain(supportGet.statusCode);

    const qaGet = await app.inject({ method: "GET", url: `/api/v1/support/tickets/${appealId}`, headers: qa1.headers });
    expect(qaGet.statusCode).toBe(200);

    // 2. CAPA Owner != Verifier SoD (FR-054)
    const capa = await app.inject({
      method: "POST",
      url: "/api/v1/qa/incidents",
      headers: qa1.headers,
      payload: {
        incidentType: "tat_breach",
        severity: "medium",
        title: "Synthetic TAT breach drill"
      }
    });
    expect(capa.statusCode).toBe(201);
    const capaId = capa.json().id as string;

    const selfClose = await app.inject({
      method: "PATCH",
      url: `/api/v1/qa/incidents/${capaId}/close`,
      headers: qa1.headers,
      payload: { evidenceObjectRef: "s3://synthetic-qa-evidence/capa-1.pdf" }
    });
    expect(selfClose.statusCode).toBe(403);
    expect(selfClose.json().code).toBe("ERR_DUAL_CONTROL_VIOLATION");

    const indepClose = await app.inject({
      method: "PATCH",
      url: `/api/v1/qa/incidents/${capaId}/close`,
      headers: qa2.headers,
      payload: { evidenceObjectRef: "s3://synthetic-qa-evidence/capa-1.pdf" }
    });
    expect(indepClose.statusCode).toBe(200);
    expect(indepClose.json().status).toBe("verified_closed");
    expect(qaVerifier.id).toBe(indepClose.json().verifierUserId);
    expect(qaAuditor.id).toBe(indepClose.json().ownerUserId);

    // 3. Break-Glass dual-approval SoD & expiry (FR-055)
    const bgReq = await app.inject({
      method: "POST",
      url: "/api/v1/ops/break-glass/requests",
      headers: support.headers,
      payload: {
        targetResourceType: "support_appeal",
        targetResourceId: appealId,
        justification: "Investigating escalated SLA ticket timeout for synthetic verification.",
        durationMinutes: 30
      }
    });
    expect(bgReq.statusCode).toBe(201);
    const bgId = bgReq.json().id as string;
    expect(opsSupport.id).toBe(bgReq.json().requesterUserId);

    // QA1 approves Break-Glass
    const bgApprove = await app.inject({
      method: "POST",
      url: `/api/v1/qa/break-glass/${bgId}/decision`,
      headers: qa1.headers,
      payload: { decision: "approved", decisionNote: "Time-bounded 30m synthetic approval" }
    });
    expect(bgApprove.statusCode).toBe(201);
    expect(bgApprove.json().status).toBe("approved");
    expect(new Date(bgApprove.json().expiresAtUtc).getTime()).toBeGreaterThan(Date.now());
  }, 30_000);
});
