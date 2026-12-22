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
import { signHmacSha512Hex } from "../src/modules/m09-finance/domain/finance.policy.js";
import { ProblemDetailsFilter } from "../src/shared/errors/problem-details.filter.js";
import { registerRawBodyJsonParser } from "../src/shared/http/raw-body.js";
import { enterCorrelation } from "../src/shared/observability/correlation.js";
import { TotpService } from "../src/shared/security/totp.service.js";
import { resetTestRedisSecurityKeys } from "./reset-redis-test-keys.js";

const requireDb = process.env.REQUIRE_DB_TESTS === "true";
const hasDb = Boolean(process.env.DATABASE_URL && process.env.DATABASE_AUTH_URL);
if (requireDb && !hasDb) {
  throw new Error("REQUIRE_DB_TESTS=true requires DATABASE_URL and DATABASE_AUTH_URL for Phase 4 finance tests.");
}
const describeIfDb = hasDb ? describe : describe.skip;

const WEBHOOK_SECRET = process.env.SANDBOX_PSP_WEBHOOK_SECRET ?? "synthetic_sandbox_psp_webhook_secret_0123456789";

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
  return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ");
}

describeIfDb("Phase 4 Financial Integrity, Webhooks & Double-Entry Ledger E2E (M09)", () => {
  let app: NestFastifyApplication;
  const totp = new TotpService();
  const appConn = createDatabasePool(process.env.DATABASE_URL ?? "", 8);

  const opsAdmin = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.admin@example.invalid")!;
  const fin1 = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.fin1@example.invalid")!;
  const fin2 = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.fin2@example.invalid")!;
  const studentA = SYNTHETIC_USERS.find((u) => u.email === "syn.student.a@example.invalid")!;
  const uniFin = SYNTHETIC_USERS.find((u) => u.email === "syn.uni.finance@example.invalid")!;

  let totpOffset = 0;

  beforeAll(async () => {
    await resetTestRedisSecurityKeys();
    app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter(), { logger: false });
    await app.register(cookie as unknown as Parameters<typeof app.register>[0], {
      secret: process.env.SESSION_SECRET ?? "synthetic_test_secret_0123456789_0123456789"
    });
    app.useGlobalFilters(new ProblemDetailsFilter());
    app.getHttpAdapter().getInstance().addHook("onRequest", (req, reply, done) => {
      const incoming = typeof req.headers["x-correlation-id"] === "string" ? req.headers["x-correlation-id"] : undefined;
      reply.header("x-correlation-id", enterCorrelation(incoming));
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
      const code = totp.generateCode(SYNTHETIC_TOTP_SECRET, Date.now() + totpOffset * 30_000);
      totpOffset = totpOffset === 0 ? 1 : 0;
      const mfa = await app.inject({
        method: "POST",
        url: "/api/v1/auth/mfa/verify",
        headers: { cookie: cookieHeader(jar), "x-csrf-token": csrf },
        payload: { code }
      });
      expect(mfa.statusCode).toBe(200);
      const updated = parseCookies(mfa.headers["set-cookie"]);
      jar = { ...jar, ...updated };
      csrf = updated.ap_care_csrf ?? csrf;
    }
    return { jar, csrf };
  }

  it("enforces outcome-independent fees, hosted checkout (no PAN), HMAC webhook replay guard, balanced double-entry ledger, Maker/Checker refunds & 0-kobo reconciliation gate", async () => {
    const tenantId = SYNTHETIC_TENANTS.A.id;
    const progId = generateUuidV7();
    const versionId = generateUuidV7();
    const studentId = generateUuidV7();

    await withTenantTransaction(appConn, { tenantId, userId: opsAdmin.id, role: "SYSTEM_WORKER" }, async (tx) => {
      await tx.execute(sql`
        INSERT INTO programmes (id, tenant_id, code, name, programme_type, status)
        VALUES (${progId}, ${tenantId}, ${`FIN-${progId.slice(-6)}`}, 'Synthetic Finance Programme', 'drug_screening', 'active')
      `);
      await tx.execute(sql`
        INSERT INTO programme_versions (id, tenant_id, programme_id, version_number, status, confirmatory_method, requires_dual_control_mls)
        VALUES (${versionId}, ${tenantId}, ${progId}, 1, 'published', 'gc_ms', true)
      `);
      await tx.execute(sql`
        INSERT INTO students (id, tenant_id, user_id, institutional_ref, secondary_verifier_hash, display_name, eligibility_status, is_synthetic)
        VALUES (${studentId}, ${tenantId}, ${studentA.id}, ${`FIN-STU-${studentId.slice(-6)}`}, 'hash', 'Finance Student', 'eligible', true)
      `);
    });

    const fin1S = await signIn(fin1.email, true);
    const fin2S = await signIn(fin2.email, true);
    const stuS = await signIn(studentA.email, false);
    const uniFinS = await signIn(uniFin.email, true);

    // 1. Reject outcome-linked pricing (422) & bps != 10000 (422)
    const badOutcome = await app.inject({
      method: "POST",
      url: "/api/v1/ops/finance/fee-schedules",
      headers: { cookie: cookieHeader(fin1S.jar), "x-csrf-token": fin1S.csrf },
      payload: {
        programmeVersionId: versionId,
        grossAmountKobo: "2000000",
        labShareBps: 6000,
        institutionShareBps: 1850,
        allyCareShareBps: 2000,
        taxShareBps: 150,
        positiveFee: 1000
      }
    });
    expect(badOutcome.statusCode).toBe(422);
    expect(badOutcome.json().code).toBe("ERR_OUTCOME_PRICING_FORBIDDEN");

    const badBps = await app.inject({
      method: "POST",
      url: "/api/v1/ops/finance/fee-schedules",
      headers: { cookie: cookieHeader(fin1S.jar), "x-csrf-token": fin1S.csrf },
      payload: {
        programmeVersionId: versionId,
        grossAmountKobo: "2000000",
        labShareBps: 5000,
        institutionShareBps: 1000,
        allyCareShareBps: 2000,
        taxShareBps: 500
      }
    });
    expect(badBps.statusCode).toBe(422);
    expect(badBps.json().code).toBe("ERR_FEE_SPLIT_IMBALANCE");

    // Create worked synthetic fee schedule (₦20,000 = 2,000,000 kobo — non-AE-FUNAI!)
    const schedRes = await app.inject({
      method: "POST",
      url: "/api/v1/ops/finance/fee-schedules",
      headers: { cookie: cookieHeader(fin1S.jar), "x-csrf-token": fin1S.csrf },
      payload: {
        programmeVersionId: versionId,
        grossAmountKobo: "2000000",
        labShareBps: 6000,
        institutionShareBps: 1850,
        allyCareShareBps: 2000,
        taxShareBps: 150
      }
    });
    expect(schedRes.statusCode).toBe(201);

    // 2. Student invoice creation blocks client amount override; server computes 2,000,000 kobo
    const badAmt = await app.inject({
      method: "POST",
      url: "/api/v1/student/invoices",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { programmeVersionId: versionId, grossAmountKobo: "1" }
    });
    expect(badAmt.statusCode).toBe(422);
    expect(badAmt.json().code).toBe("ERR_CLIENT_AMOUNT_REJECTED");

    const invRes = await app.inject({
      method: "POST",
      url: "/api/v1/student/invoices",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { programmeVersionId: versionId }
    });
    expect(invRes.statusCode).toBe(201);
    const invoiceId = invRes.json().id as string;
    expect(invRes.json().totalDueKobo).toBe("2000000");

    // 3. Hosted checkout rejects raw PAN/CVV; returns sandbox redirect URL & stays `initiated`
    const badCard = await app.inject({
      method: "POST",
      url: "/api/v1/student/payments/initiate",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { invoiceId, cardNumber: "4111111111111111", cvv: "123" }
    });
    expect(badCard.statusCode).toBe(422);
    expect(badCard.json().code).toBe("ERR_CARD_DATA_REJECTED");

    const initRes = await app.inject({
      method: "POST",
      url: "/api/v1/student/payments/initiate",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { invoiceId, providerCode: "sandbox_paystack" }
    });
    expect(initRes.statusCode).toBe(201);
    const txnId = initRes.json().id as string;
    const providerRef = initRes.json().providerReference as string;
    expect(initRes.json().status).toBe("initiated");

    // 4. Tampered HMAC webhook rejected 401
    const webhookBody = JSON.stringify({
      eventId: `evt-${generateUuidV7().slice(-8)}`,
      reference: providerRef,
      currency: "NGN",
      amountKobo: "2000000",
      gatewayFeeKobo: "40000",
      gatewayVatKobo: "3000",
      status: "success"
    });
    const rawBuf = Buffer.from(webhookBody, "utf8");
    const validSig = signHmacSha512Hex(rawBuf, WEBHOOK_SECRET);

    const badSigRes = await app.inject({
      method: "POST",
      url: "/api/v1/webhooks/payments/sandbox_paystack",
      headers: { "content-type": "application/json", "x-ap-care-signature": "0".repeat(128) },
      payload: rawBuf
    });
    expect(badSigRes.statusCode).toBe(401);
    expect(badSigRes.json().code).toBe("ERR_WEBHOOK_SIGNATURE_INVALID");

    // 5. 5-WAY PARALLEL IDENTICAL WEBHOOK REPLAY + distinct event_id replay -> EXACTLY 1 settlement!
    const parallel = await Promise.all(
      Array.from({ length: 5 }, () =>
        app.inject({
          method: "POST",
          url: "/api/v1/webhooks/payments/sandbox_paystack",
          headers: { "content-type": "application/json", "x-ap-care-signature": validSig },
          payload: rawBuf
        })
      )
    );
    expect(parallel.every((r) => r.statusCode === 200)).toBe(true);
    expect(parallel.filter((r) => r.json().outcome === "settled")).toHaveLength(1);
    expect(parallel.filter((r) => r.json().outcome === "duplicate")).toHaveLength(4);

    // Distinct eventId replay for same providerReference MUST return already_settled!
    const replay2Body = Buffer.from(
      JSON.stringify({
        eventId: `evt-dup-${generateUuidV7().slice(-8)}`,
        reference: providerRef,
        currency: "NGN",
        amountKobo: "2000000",
        gatewayFeeKobo: "40000",
        gatewayVatKobo: "3000",
        status: "success"
      }),
      "utf8"
    );
    const replay2 = await app.inject({
      method: "POST",
      url: "/api/v1/webhooks/payments/sandbox_paystack",
      headers: { "content-type": "application/json", "x-ap-care-signature": signHmacSha512Hex(replay2Body, WEBHOOK_SECRET) },
      payload: replay2Body
    });
    expect(replay2.statusCode).toBe(200);
    expect(replay2.json().outcome).toBe("already_settled");

    // Check payment status is verified_paid
    const statusRes = await app.inject({
      method: "GET",
      url: `/api/v1/student/payments/${txnId}/status`,
      headers: { cookie: cookieHeader(stuS.jar) }
    });
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.json().status).toBe("verified_paid");

    // 6. Maker/Checker partial refund (500,000 kobo) + over-refund guard
    const overRef = await app.inject({
      method: "POST",
      url: "/api/v1/ops/finance/refunds",
      headers: { cookie: cookieHeader(fin1S.jar), "x-csrf-token": fin1S.csrf },
      payload: {
        invoiceId,
        paymentTransactionId: txnId,
        amountKobo: "2500000",
        reason: "Synthetic over-refund rejection test"
      }
    });
    expect(overRef.statusCode).toBe(422);
    expect(overRef.json().code).toBe("ERR_REFUND_EXCEEDS_ORIGINAL");

    const refReq = await app.inject({
      method: "POST",
      url: "/api/v1/ops/finance/refunds",
      headers: { cookie: cookieHeader(fin1S.jar), "x-csrf-token": fin1S.csrf },
      payload: {
        invoiceId,
        paymentTransactionId: txnId,
        amountKobo: "500000",
        reason: "Synthetic 25% partial refund test"
      }
    });
    expect(refReq.statusCode).toBe(201);
    const refundId = refReq.json().id as string;

    // Maker self-approval blocked 403 ERR_DUAL_CONTROL_VIOLATION
    const selfApprove = await app.inject({
      method: "POST",
      url: `/api/v1/ops/finance/refunds/${refundId}/decision`,
      headers: { cookie: cookieHeader(fin1S.jar), "x-csrf-token": fin1S.csrf },
      payload: { decision: "approved" }
    });
    expect(selfApprove.statusCode).toBe(403);
    expect(selfApprove.json().code).toBe("ERR_DUAL_CONTROL_VIOLATION");

    // Distinct Checker approves -> posts balanced reversal journal!
    const okApprove = await app.inject({
      method: "POST",
      url: `/api/v1/ops/finance/refunds/${refundId}/decision`,
      headers: { cookie: cookieHeader(fin2S.jar), "x-csrf-token": fin2S.csrf },
      payload: { decision: "approved", decisionNote: "Verified synthetic refund." }
    });
    expect(okApprove.statusCode).toBe(201);
    expect(okApprove.json().status).toBe("approved");
    expect(okApprove.json().reversalJournalId).toBeTruthy();

    // 7. UNI_FINANCE_OBSERVER verifies exact 0 kobo trial balance!
    const ledgerRes = await app.inject({
      method: "GET",
      url: "/api/v1/ops/finance/ledger/journals",
      headers: { cookie: cookieHeader(uniFinS.jar) }
    });
    expect(ledgerRes.statusCode).toBe(200);
    expect(ledgerRes.json().trialBalanceDeltaKobo).toBe("0");
    expect(ledgerRes.json().journals).toHaveLength(3); // JRN-1, JRN-2, and refund reversal

    // 8. Amount mismatch webhook creates reconciliation exception instead of unlocking!
    const inv2 = await app.inject({
      method: "POST",
      url: "/api/v1/student/invoices",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { programmeVersionId: versionId }
    });
    const init2 = await app.inject({
      method: "POST",
      url: "/api/v1/student/payments/initiate",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { invoiceId: inv2.json().id, providerCode: "sandbox_monnify" }
    });
    const mismatchBody = Buffer.from(
      JSON.stringify({
        eventId: `evt-mis-${generateUuidV7().slice(-8)}`,
        reference: init2.json().providerReference,
        currency: "NGN",
        amountKobo: "1500000", // underpaid!
        gatewayFeeKobo: "0",
        gatewayVatKobo: "0",
        status: "success"
      }),
      "utf8"
    );
    const misRes = await app.inject({
      method: "POST",
      url: "/api/v1/webhooks/payments/sandbox_monnify",
      headers: { "content-type": "application/json", "x-ap-care-signature": signHmacSha512Hex(mismatchBody, WEBHOOK_SECRET) },
      payload: mismatchBody
    });
    expect(misRes.statusCode).toBe(200);
    expect(misRes.json().outcome).toBe("amount_mismatch");

    // 9. 3-way reconciliation: non-zero variance blocked 409; zero-variance approved by distinct Checker!
    const badRecon = await app.inject({
      method: "POST",
      url: "/api/v1/ops/finance/reconciliation/runs",
      headers: { cookie: cookieHeader(fin1S.jar), "x-csrf-token": fin1S.csrf },
      payload: {
        batchRef: `BATCH-VAR-${generateUuidV7().slice(-6)}`,
        periodStartUtc: "2026-12-01T00:00:00Z",
        periodEndUtc: "2026-12-31T23:59:59Z",
        bankNetKobo: "1900000", // missing 57,000 kobo vs expected 1,957,000!
        statementRawText: "SYNTHETIC_BANK_STMT_WITH_VARIANCE"
      }
    });
    expect(badRecon.statusCode).toBe(201);
    expect(badRecon.json().batch.status).toBe("open_exceptions");
    const blockedApprove = await app.inject({
      method: "POST",
      url: `/api/v1/ops/finance/settlement-batches/${badRecon.json().batch.id}/approve`,
      headers: { cookie: cookieHeader(fin2S.jar), "x-csrf-token": fin2S.csrf }
    });
    expect(blockedApprove.statusCode).toBe(409);
    expect(blockedApprove.json().code).toBe("ERR_RECON_VARIANCE_UNRESOLVED");

    const okRecon = await app.inject({
      method: "POST",
      url: "/api/v1/ops/finance/reconciliation/runs",
      headers: { cookie: cookieHeader(fin1S.jar), "x-csrf-token": fin1S.csrf },
      payload: {
        batchRef: `BATCH-OK-${generateUuidV7().slice(-6)}`,
        periodStartUtc: "2026-12-01T00:00:00Z",
        periodEndUtc: "2026-12-31T23:59:59Z",
        bankNetKobo: "1957000", // exact net match (2,000,000 - 40,000 - 3,000)!
        statementRawText: "SYNTHETIC_BANK_STMT_EXACT_MATCH"
      }
    });
    expect(okRecon.statusCode).toBe(201);
    expect(okRecon.json().batch.status).toBe("balanced");

    const okBatchApprove = await app.inject({
      method: "POST",
      url: `/api/v1/ops/finance/settlement-batches/${okRecon.json().batch.id}/approve`,
      headers: { cookie: cookieHeader(fin2S.jar), "x-csrf-token": fin2S.csrf }
    });
    expect(okBatchApprove.statusCode).toBe(201);
    expect(okBatchApprove.json().status).toBe("approved_payout");
  }, 30_000);
});
