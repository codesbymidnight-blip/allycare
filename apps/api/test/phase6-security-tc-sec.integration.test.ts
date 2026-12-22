import "reflect-metadata";
import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import {
  SYNTHETIC_SEED_PASSWORD,
  SYNTHETIC_TENANTS,
  SYNTHETIC_TOTP_SECRET,
  SYNTHETIC_USERS,
  createDatabasePool,
  withTenantTransaction
} from "@ap-care/db";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { sql } from "drizzle-orm";
import { Writable } from "node:stream";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { ProblemDetailsFilter } from "../src/shared/errors/problem-details.filter.js";
import { registerRawBodyJsonParser } from "../src/shared/http/raw-body.js";
import { enterCorrelation } from "../src/shared/observability/correlation.js";
import { createRedactedLogger } from "../src/shared/observability/logger.js";
import { KmsEnvelopeService } from "../src/shared/security/kms-envelope.service.js";
import { TotpService } from "../src/shared/security/totp.service.js";
import {
  EICAR_TEST_SIGNATURE,
  assertSafeExternalHttpsUrl,
  scanUploadBuffer
} from "../src/shared/security/upload-scanner.service.js";
import { resetTestRedisSecurityKeys } from "./reset-redis-test-keys.js";

const requireDb = process.env.REQUIRE_DB_TESTS === "true";
const hasDb = Boolean(process.env.DATABASE_URL && process.env.DATABASE_AUTH_URL);
if (requireDb && !hasDb) {
  throw new Error("REQUIRE_DB_TESTS=true requires DATABASE_URL and DATABASE_AUTH_URL for Phase 6 TC-SEC suite.");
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

describe("Phase 6 Hardening Unit Guards (R-02 KMS, TC-SEC-09 Upload/EICAR, TC-SEC-17 SSRF, TC-SEC-19 Redaction)", () => {
  it("R-02: encrypts/decrypts TOTP secrets via AES-256-GCM, rotates keys, rejects tampering & blocks synthetic: in production", () => {
    const k1 = "primary_test_key_material_0123456789abcdef";
    const k2 = "rotated_next_key_material_abcdef0123456789";

    const svc1 = KmsEnvelopeService.withKeys(k1, "k1", undefined, "test");
    const sealed = svc1.encryptSecret(SYNTHETIC_TOTP_SECRET);
    expect(sealed.startsWith("enc:v1:k1:")).toBe(true);
    expect(sealed).not.toContain(SYNTHETIC_TOTP_SECRET);
    expect(svc1.decryptSecret(sealed)).toBe(SYNTHETIC_TOTP_SECRET);

    // Key rotation: decrypts old k1 envelope via MFA_ENCRYPTION_KEY_PREV
    const svcRotated = KmsEnvelopeService.withKeys(k2, "k2", k1, "production");
    expect(svcRotated.decryptSecret(sealed)).toBe(SYNTHETIC_TOTP_SECRET);

    // Tampered ciphertext / auth tag MUST fail closed (null)
    const tampered = `${sealed.slice(0, -2)}${sealed.endsWith("AA") ? "BB" : "AA"}`;
    expect(svcRotated.decryptSecret(tampered)).toBeNull();

    // Production STRICTLY rejects `synthetic:` plaintext markers and raw secrets
    expect(svcRotated.decryptSecret(`synthetic:${SYNTHETIC_TOTP_SECRET}`)).toBeNull();
    expect(svcRotated.decryptSecret(SYNTHETIC_TOTP_SECRET)).toBeNull();
  });

  it("TC-SEC-09: quarantines EICAR test string, rejects spoofed MZ .exe as PDF, enforces size limit & accepts valid PDF", () => {
    const eicar = scanUploadBuffer({ buffer: Buffer.from(EICAR_TEST_SIGNATURE, "ascii"), expectedType: "pdf" });
    expect(eicar).toEqual({ ok: false, status: 422, quarantined: true, reason: "malware_detected" });

    const spoofedExe = scanUploadBuffer({ buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00]), expectedType: "pdf" });
    expect(spoofedExe).toEqual({ ok: false, status: 422, quarantined: true, reason: "mime_magic_mismatch" });

    const oversize = scanUploadBuffer({ buffer: Buffer.alloc(1024), expectedType: "csv", maxBytes: 512 });
    expect(oversize).toEqual({ ok: false, status: 413, quarantined: false, reason: "file_too_large" });

    const validPdf = scanUploadBuffer({ buffer: Buffer.from("%PDF-1.7\n1 0 obj\n", "ascii"), expectedType: "pdf" });
    expect(validPdf).toEqual({ ok: true, quarantined: false });
  });

  it("TC-SEC-17: blocks SSRF targets (metadata IP, loopback, RFC1918, non-HTTPS) and allows clean HTTPS", () => {
    for (const bad of [
      "http://169.254.169.254/latest/meta-data/",
      "https://169.254.169.254/latest/meta-data/",
      "http://127.0.0.1:5432",
      "https://localhost:6379",
      "https://10.0.0.5/internal",
      "https://192.168.1.1/admin",
      "https://db.service.internal/metrics",
      "file:///etc/passwd"
    ]) {
      expect(() => assertSafeExternalHttpsUrl(bad), bad).toThrow(/ERR_SSRF_BLOCKED/);
    }
    expect(assertSafeExternalHttpsUrl("https://hooks.example.invalid/ap-care").protocol).toBe("https:");
  });

  it("TC-SEC-19: Pino logger redacts passwords, tokens, cookies, and authorization headers", () => {
    const chunks: string[] = [];
    const sink = new Writable({
      write(chunk, _enc, cb) {
        chunks.push(chunk.toString("utf8"));
        cb();
      }
    });
    const logger = createRedactedLogger({ level: "info", destination: sink });
    logger.info(
      {
        password: "CANARY_PASSWORD_99",
        authorization: "Bearer CANARY_BEARER_99",
        cookie: "ap_care_session=CANARY_COOKIE_99",
        note: "safe metadata"
      },
      "TC-SEC-19 probe"
    );
    const out = chunks.join("");
    expect(out).not.toContain("CANARY_PASSWORD_99");
    expect(out).not.toContain("CANARY_BEARER_99");
    expect(out).not.toContain("CANARY_COOKIE_99");
    expect(out).toContain("safe metadata");
  });
});

describeIfDb("Phase 6 Live TC-SEC Hardening Suite (SQLi, Mass Assignment, Headers, X-Ally-Env, Webhook Sig, Body Limit, Export Expiry)", () => {
  let app: NestFastifyApplication;
  const totp = new TotpService();
  const appConn = createDatabasePool(process.env.DATABASE_URL ?? "", 4);
  const tenantA = SYNTHETIC_TENANTS.A.id;
  const tenantB = SYNTHETIC_TENANTS.B.id;
  const studentA = SYNTHETIC_USERS.find((u) => u.email === "syn.student.a@example.invalid")!;
  const uniAdminA = SYNTHETIC_USERS.find((u) => u.email === "syn.admin.a@example.invalid")!;
  const qaAuditor = SYNTHETIC_USERS.find((u) => u.email === "syn.qa.auditor@example.invalid")!;

  beforeAll(async () => {
    await resetTestRedisSecurityKeys();
    const adapter = new FastifyAdapter({ bodyLimit: 1_048_576 });
    app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, { logger: false });
    await app.register(helmet as unknown as Parameters<typeof app.register>[0], {
      contentSecurityPolicy: {
        directives: { defaultSrc: ["'self'"], frameAncestors: ["'none'"] }
      },
      noSniff: true,
      referrerPolicy: { policy: "no-referrer" }
    });
    await app.register(cookie as unknown as Parameters<typeof app.register>[0], {
      secret: process.env.SESSION_SECRET ?? "synthetic_test_secret_0123456789_0123456789"
    });
    app.useGlobalFilters(new ProblemDetailsFilter());
    app.getHttpAdapter().getInstance().addHook("onRequest", (req, reply, done) => {
      const incoming = typeof req.headers["x-correlation-id"] === "string" ? req.headers["x-correlation-id"] : undefined;
      reply.header("x-correlation-id", enterCorrelation(incoming));
      reply.header("x-ally-env", "synthetic-load");
      done();
    });
    await app.init();
    registerRawBodyJsonParser(app);
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
    await appConn.close();
  });

  async function signIn(email: string, mfaRequired = true) {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email, password: SYNTHETIC_SEED_PASSWORD }
    });
    expect(res.statusCode).toBe(200);
    let jar = parseCookies(res.headers["set-cookie"]);
    let csrf = jar.ap_care_csrf ?? "";
    if (mfaRequired) {
      const code = totp.generateCode(SYNTHETIC_TOTP_SECRET, Date.now());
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
    return { headers: { cookie: cookieHeader(jar), "x-csrf-token": csrf } };
  }

  it("TC-SEC-20, 21 & 22: enforces Helmet headers, X-Ally-Env safety guard, 1MB body limit & webhook HMAC rejection", async () => {
    const live = await app.inject({ method: "GET", url: "/health/live" });
    expect(live.statusCode).toBe(200);
    expect(live.headers["x-ally-env"]).toBe("synthetic-load");
    expect(live.headers["x-content-type-options"]).toBe("nosniff");
    expect(live.headers["referrer-policy"]).toBe("no-referrer");
    expect(String(live.headers["content-security-policy"] ?? "")).toContain("frame-ancestors 'none'");

    const badWebhook = await app.inject({
      method: "POST",
      url: "/api/v1/webhooks/payments/sandbox_paystack",
      headers: { "content-type": "application/json", "x-ap-care-signature": "0".repeat(128) },
      payload: JSON.stringify({ event: "charge.success", data: { reference: "fake" } })
    });
    expect(badWebhook.statusCode).toBe(401);

    const tooBig = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ email: "a@example.invalid", password: "x".repeat(1_200_000) })
    });
    expect(tooBig.statusCode).toBe(413);
  });

  it("TC-SEC-16 & 18: blocks SQLi/tampered cursors and rejects mass-assignment privilege fields", async () => {
    const qa = await signIn(qaAuditor.email, true);
    const sqliCursor = await app.inject({
      method: "GET",
      url: `/api/v1/qa/audit-logs?cursor=${encodeURIComponent("' OR 1=1; DROP TABLE users;--")}&limit=5`,
      headers: qa.headers
    });
    // Must never return 500 or leak SQL syntax!
    expect(sqliCursor.statusCode).toBeLessThan(500);
    expect(sqliCursor.body.toLowerCase()).not.toContain("syntax error");

    const stu = await signIn(studentA.email, false);
    const massAssign = await app.inject({
      method: "POST",
      url: "/api/v1/support/tickets",
      headers: { ...stu.headers, "x-tenant-id": tenantB },
      payload: {
        category: "general_inquiry",
        subject: "Synthetic mass assignment check",
        description: "Attempting to inject privileged fields.",
        priority: "normal",
        role: "OPS_SUPER_ADMIN",
        tenantId: tenantB,
        isConfidentialClinical: true
      }
    });
    expect(massAssign.statusCode).toBe(201);
    const created = massAssign.json();
    expect(created.tenantId).toBe(tenantA);
    expect(created.isConfidentialClinical).toBe(false);
  });

  it("TC-SEC-08: blocks expired async export downloads with 410 ERR_EXPORT_EXPIRED", async () => {
    const uni = await signIn(uniAdminA.email, true);
    const createRes = await app.inject({
      method: "POST",
      url: "/api/v1/exports",
      headers: uni.headers,
      payload: { exportType: "cohort_aggregate_csv" }
    });
    expect(createRes.statusCode).toBe(201);
    const jobId = createRes.json().id as string;

    await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: uniAdminA.id, role: "SYSTEM_WORKER" },
      (tx) =>
        tx.execute(sql`
          UPDATE async_exports
          SET expires_at_utc = now() - interval '5 minutes'
          WHERE id = ${jobId}
        `)
    );

    const expiredRes = await app.inject({
      method: "GET",
      url: `/api/v1/exports/${jobId}/download`,
      headers: uni.headers
    });
    expect(expiredRes.statusCode).toBe(410);
    expect(expiredRes.json().code).toBe("ERR_EXPORT_EXPIRED");
  });
});
