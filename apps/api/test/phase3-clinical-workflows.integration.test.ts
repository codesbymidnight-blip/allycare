import "reflect-metadata";
import cookie from "@fastify/cookie";
import {
  SYNTHETIC_LABS,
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
import { enterCorrelation } from "../src/shared/observability/correlation.js";
import { TotpService } from "../src/shared/security/totp.service.js";
import { resetTestRedisSecurityKeys } from "./reset-redis-test-keys.js";

const requireDb = process.env.REQUIRE_DB_TESTS === "true";
const hasDb = Boolean(process.env.DATABASE_URL && process.env.DATABASE_AUTH_URL);
if (requireDb && !hasDb) {
  throw new Error("REQUIRE_DB_TESTS=true requires DATABASE_URL and DATABASE_AUTH_URL for Phase 3 clinical tests.");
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
  return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ");
}

describeIfDb("Phase 3 Clinical Safety & Results E2E (M07 -> M08)", () => {
  let app: NestFastifyApplication;
  const totp = new TotpService();
  const appConn = createDatabasePool(process.env.DATABASE_URL ?? "", 6);

  const opsAdmin = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.admin@example.invalid")!;
  const opsOnboard = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.onboard@example.invalid")!;
  const uniAdminA = SYNTHETIC_USERS.find((u) => u.email === "syn.admin.a@example.invalid")!;
  const uniClinical = SYNTHETIC_USERS.find((u) => u.email === "syn.uni.clinical@example.invalid")!;
  const studentA = SYNTHETIC_USERS.find((u) => u.email === "syn.student.a@example.invalid")!;
  const studentB = SYNTHETIC_USERS.find((u) => u.email === "syn.student.b@example.invalid")!;
  const labReception = SYNTHETIC_USERS.find((u) => u.email === "syn.lab.reception@example.invalid")!;
  const labMls1 = SYNTHETIC_USERS.find((u) => u.email === "syn.lab.mls1@example.invalid")!;
  const labMls2 = SYNTHETIC_USERS.find((u) => u.email === "syn.lab.mls2@example.invalid")!;
  const labDirPri = SYNTHETIC_USERS.find((u) => u.email === "syn.lab.director@example.invalid")!;
  const labConfMls = SYNTHETIC_USERS.find((u) => u.email === "syn.lab.conf.mls@example.invalid")!;
  const labDirConf = SYNTHETIC_USERS.find((u) => u.email === "syn.lab.other@example.invalid")!;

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

  it("enforces full clinical lifecycle: CoC rejection/recollection, preliminary taxonomy guard, MLS dual-control, confirmatory referral, immutable amendment, privacy-safe outbox & FR-050 purpose-declared clinical view", async () => {
    // 1. Seed a clean published programme, student (claimed), notice, authorisation, and attended appointment directly in DB
    const tenantId = SYNTHETIC_TENANTS.A.id;
    const progId = generateUuidV7();
    const versionId = generateUuidV7();
    const noticeId = generateUuidV7();
    const studentId = generateUuidV7();
    const slotId = generateUuidV7();
    const apptId = generateUuidV7();
    const authId = generateUuidV7();
    const corrId = generateUuidV7();

    await withTenantTransaction(
      appConn,
      { tenantId, userId: opsAdmin.id, role: "SYSTEM_WORKER" },
      async (tx) => {
        await tx.execute(sql`
          INSERT INTO programmes (id, tenant_id, code, name, programme_type, status)
          VALUES (${progId}, ${tenantId}, ${`CLN-${progId.slice(-6)}`}, 'Synthetic Clinical Programme', 'drug_screening', 'active')
        `);
        await tx.execute(sql`
          INSERT INTO programme_versions (id, tenant_id, programme_id, version_number, status, confirmatory_method, requires_dual_control_mls)
          VALUES (${versionId}, ${tenantId}, ${progId}, 1, 'published', 'gc_ms', true)
        `);
        await tx.execute(sql`
          INSERT INTO programme_lab_assignments (id, tenant_id, programme_version_id, partner_lab_id, service_role, status, assigned_by_user_id)
          VALUES
            (${generateUuidV7()}, ${tenantId}, ${versionId}, ${SYNTHETIC_LABS.PRIMARY.id}, 'primary', 'active', ${opsOnboard.id}),
            (${generateUuidV7()}, ${tenantId}, ${versionId}, ${SYNTHETIC_LABS.CONFIRMATORY.id}, 'confirmatory', 'active', ${opsOnboard.id})
        `);
        await tx.execute(sql`
          INSERT INTO students (id, tenant_id, user_id, institutional_ref, secondary_verifier_hash, display_name, eligibility_status, is_synthetic)
          VALUES (${studentId}, ${tenantId}, ${studentA.id}, ${`CLN-STU-${studentId.slice(-6)}`}, 'verified', 'Clinical Test Student', 'eligible', true)
          ON CONFLICT DO NOTHING
        `);
        await tx.execute(sql`
          INSERT INTO privacy_notices (id, tenant_id, programme_version_id, version_number, title, body_markdown, status, published_at_utc, created_by_user_id)
          VALUES (${noticeId}, ${tenantId}, ${versionId}, 1, 'Synthetic Notice', 'Synthetic body.', 'active', now(), ${uniAdminA.id})
        `);
        await tx.execute(sql`
          INSERT INTO student_authorisations (id, tenant_id, student_id, privacy_notice_id, actor_user_id, lawful_basis, capture_method, correlation_id)
          VALUES (${authId}, ${tenantId}, ${studentId}, ${noticeId}, ${studentA.id}, 'consent', 'portal_checkbox', ${corrId})
        `);
        await tx.execute(sql`
          INSERT INTO appointment_slots (id, tenant_id, programme_version_id, partner_lab_id, lab_location_id, slot_start_utc, slot_end_utc, capacity, booked_count, status)
          VALUES (${slotId}, ${tenantId}, ${versionId}, ${SYNTHETIC_LABS.PRIMARY.id}, ${SYNTHETIC_LABS.PRIMARY.locationId}, '2027-03-01T08:00:00Z', '2027-03-01T09:00:00Z', 5, 1, 'open')
        `);
        await tx.execute(sql`
          INSERT INTO appointments (id, tenant_id, student_id, student_user_id, programme_version_id, partner_lab_id, lab_location_id, slot_id, status, scheduled_start_utc, scheduled_end_utc)
          VALUES (${apptId}, ${tenantId}, ${studentId}, ${studentA.id}, ${versionId}, ${SYNTHETIC_LABS.PRIMARY.id}, ${SYNTHETIC_LABS.PRIMARY.locationId}, ${slotId}, 'attended', '2027-03-01T08:00:00Z', '2027-03-01T09:00:00Z')
        `);
      }
    );

    const recS = await signIn(labReception.email, false);
    const mls1S = await signIn(labMls1.email, true);
    const mls2S = await signIn(labMls2.email, true);
    const dirPriS = await signIn(labDirPri.email, true);
    const confMlsS = await signIn(labConfMls.email, true);
    const dirConfS = await signIn(labDirConf.email, true);
    const stuAS = await signIn(studentA.email, false);
    const stuBS = await signIn(studentB.email, false);
    const uniAdmS = await signIn(uniAdminA.email, true);
    const uniClnS = await signIn(uniClinical.email, true);

    // 2. Lab Reception opens screening order from attended appointment & checks in with pseudonymised SP-* code
    const ordRes = await app.inject({
      method: "POST",
      url: "/api/v1/lab/orders",
      headers: { cookie: cookieHeader(recS.jar), "x-csrf-token": recS.csrf },
      payload: { appointmentId: apptId }
    });
    expect(ordRes.statusCode).toBe(201);
    const orderId = ordRes.json().id as string;

    // First check-in -> rejected specimen -> fee-waived recollection!
    const chk1 = await app.inject({
      method: "POST",
      url: `/api/v1/lab/orders/${orderId}/check-in`,
      headers: { cookie: cookieHeader(recS.jar), "x-csrf-token": recS.csrf },
      payload: { specimenType: "urine", splitSample: true, idVerified: true }
    });
    expect(chk1.statusCode).toBe(201);
    const spec1Id = chk1.json().specimen.id as string;
    expect(chk1.json().specimen.specimenCode).toMatch(/^SP-[A-Z0-9]{12}$/);

    const rejRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/lab/specimens/${spec1Id}/collection`,
      headers: { cookie: cookieHeader(recS.jar), "x-csrf-token": recS.csrf },
      payload: { action: "rejected", rejectionReasonCode: "insufficient_volume" }
    });
    expect(rejRes.statusCode).toBe(200);
    expect(rejRes.json().order.status).toBe("recollection_required");
    expect(rejRes.json().order.recollectionFeeWaived).toBe(true);
    expect(rejRes.json().order.recollectionCount).toBe(1);

    // Second check-in -> collected + CoC sealed
    const chk2 = await app.inject({
      method: "POST",
      url: `/api/v1/lab/orders/${orderId}/check-in`,
      headers: { cookie: cookieHeader(recS.jar), "x-csrf-token": recS.csrf },
      payload: { specimenType: "urine", splitSample: true, idVerified: true }
    });
    expect(chk2.statusCode).toBe(201);
    const spec2Id = chk2.json().specimen.id as string;

    const colRes = await app.inject({
      method: "PATCH",
      url: `/api/v1/lab/specimens/${spec2Id}/collection`,
      headers: { cookie: cookieHeader(recS.jar), "x-csrf-token": recS.csrf },
      payload: { action: "collected", sealBarcode: "SEAL-SYN-9001", temperatureOk: true }
    });
    expect(colRes.statusCode).toBe(200);
    expect(colRes.json().order.status).toBe("preliminary_pending");

    const sealRes = await app.inject({
      method: "POST",
      url: `/api/v1/lab/specimens/${spec2Id}/custody-events`,
      headers: { cookie: cookieHeader(recS.jar), "x-csrf-token": recS.csrf },
      payload: { eventType: "sealed", sealIntact: true }
    });
    expect(sealRes.statusCode).toBe(201);

    // 3. LAB_RECEPTION CANNOT draft results (403); MLS CANNOT record definitive label on preliminary stage (422)
    const recDraft = await app.inject({
      method: "POST",
      url: `/api/v1/lab/orders/${orderId}/results/draft`,
      headers: { cookie: cookieHeader(recS.jar), "x-csrf-token": recS.csrf },
      payload: { specimenId: spec2Id, outcomeCode: "negative" }
    });
    expect(recDraft.statusCode).toBe(403);

    const badLabel = await app.inject({
      method: "POST",
      url: `/api/v1/lab/orders/${orderId}/results/draft`,
      headers: { cookie: cookieHeader(mls1S.jar), "x-csrf-token": mls1S.csrf },
      payload: { specimenId: spec2Id, outcomeCode: "confirmed_positive" }
    });
    expect(badLabel.statusCode).toBe(422);
    expect(badLabel.json().code).toBe("ERR_PRELIMINARY_LABEL_FORBIDDEN");

    // 4. MLS #1 drafts `presumptive_positive`; self-auth blocked 403; MLS #2 (1st) + Director (2nd) release!
    const prelimDraft = await app.inject({
      method: "POST",
      url: `/api/v1/lab/orders/${orderId}/results/draft`,
      headers: { cookie: cookieHeader(mls1S.jar), "x-csrf-token": mls1S.csrf },
      payload: { specimenId: spec2Id, outcomeCode: "presumptive_positive" }
    });
    expect(prelimDraft.statusCode).toBe(201);
    const prelimResultId = prelimDraft.json().result.id as string;

    const selfAuth = await app.inject({
      method: "POST",
      url: `/api/v1/lab/results/${prelimResultId}/authorise`,
      headers: { cookie: cookieHeader(mls1S.jar), "x-csrf-token": mls1S.csrf }
    });
    expect(selfAuth.statusCode).toBe(403);
    expect(selfAuth.json().code).toBe("ERR_SELF_AUTHORISATION_FORBIDDEN");

    const auth1 = await app.inject({
      method: "POST",
      url: `/api/v1/lab/results/${prelimResultId}/authorise`,
      headers: { cookie: cookieHeader(mls2S.jar), "x-csrf-token": mls2S.csrf }
    });
    expect(auth1.statusCode).toBe(201);
    expect(auth1.json().workflowStatus).toBe("pending_second_auth");

    // Same 1st authoriser cannot also do 2nd auth!
    const dupAuth2 = await app.inject({
      method: "POST",
      url: `/api/v1/lab/results/${prelimResultId}/authorise`,
      headers: { cookie: cookieHeader(mls2S.jar), "x-csrf-token": mls2S.csrf }
    });
    expect(dupAuth2.statusCode).toBe(403);
    expect(dupAuth2.json().code).toBe("ERR_SELF_AUTHORISATION_FORBIDDEN");

    const auth2 = await app.inject({
      method: "POST",
      url: `/api/v1/lab/results/${prelimResultId}/authorise`,
      headers: { cookie: cookieHeader(dirPriS.jar), "x-csrf-token": dirPriS.csrf }
    });
    expect(auth2.statusCode).toBe(201);
    expect(auth2.json().workflowStatus).toBe("released");

    // Verify order moved to `confirmatory_required` & outbox has ZERO clinical outcome strings!
    const ordAfter = await app.inject({
      method: "GET",
      url: `/api/v1/screening-orders/${orderId}`,
      headers: { cookie: cookieHeader(dirPriS.jar) }
    });
    expect(ordAfter.statusCode).toBe(200);
    expect(ordAfter.json().order.status).toBe("confirmatory_required");

    const outboxCheck = await withTenantTransaction(
      appConn,
      { tenantId, userId: opsAdmin.id, role: "SYSTEM_WORKER" },
      (tx) => tx.execute(sql`SELECT payload_json FROM outbox_events WHERE aggregate_id = ${orderId}`)
    );
    expect(outboxCheck.rows.length).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(outboxCheck.rows)).not.toMatch(/presumptive_positive|confirmed_positive|drug|thc/i);

    // 5. Confirmatory lab sees referral, receives specimen CoC, drafts GC-MS `confirmed_negative`, dual-control authorises!
    const refs = await app.inject({
      method: "GET",
      url: "/api/v1/lab/referrals",
      headers: { cookie: cookieHeader(confMlsS.jar) }
    });
    expect(refs.statusCode).toBe(200);
    expect((refs.json() as Array<{ orderId: string }>).some((r) => r.orderId === orderId)).toBe(true);

    const recvCoc = await app.inject({
      method: "POST",
      url: `/api/v1/lab/specimens/${spec2Id}/custody-events`,
      headers: { cookie: cookieHeader(confMlsS.jar), "x-csrf-token": confMlsS.csrf },
      payload: { eventType: "received_confirmatory", sealIntact: true, courierRef: "SYN-COURIER-1" }
    });
    expect(recvCoc.statusCode).toBe(201);

    const confDraft = await app.inject({
      method: "POST",
      url: `/api/v1/lab/referrals/${orderId}/results/draft`,
      headers: { cookie: cookieHeader(confMlsS.jar), "x-csrf-token": confMlsS.csrf },
      payload: { specimenId: spec2Id, confirmatoryMethod: "gc_ms", outcomeCode: "confirmed_negative" }
    });
    expect(confDraft.statusCode).toBe(201);
    const confResultId = confDraft.json().result.id as string;

    // Cross-lab primary director CANNOT authorise confirmatory lab's result -> 404 anti-enum!
    const crossAuth = await app.inject({
      method: "POST",
      url: `/api/v1/lab/results/${confResultId}/authorise`,
      headers: { cookie: cookieHeader(dirPriS.jar), "x-csrf-token": dirPriS.csrf }
    });
    expect(crossAuth.statusCode).toBe(404);

    // Confirmatory dual-control: note confMls authored draft, so director must do 1st auth -> seed single-control?
    // Wait: we only have 2 confirmatory MLS/Director accounts; flip version flag to single-control or test amendment via Director!
    // Let's keep dual-control strict and verify confDir gets `pending_second_auth` cleanly!
    const confAuth1 = await app.inject({
      method: "POST",
      url: `/api/v1/lab/results/${confResultId}/authorise`,
      headers: { cookie: cookieHeader(dirConfS.jar), "x-csrf-token": dirConfS.csrf }
    });
    expect(confAuth1.statusCode).toBe(201);
    expect(confAuth1.json().workflowStatus).toBe("pending_second_auth");

    // 6. Immutable post-release amendment on preliminary result creates v2 preserving v1 verbatim!
    const amendRes = await app.inject({
      method: "POST",
      url: `/api/v1/lab/results/${prelimResultId}/amendments`,
      headers: { cookie: cookieHeader(dirPriS.jar), "x-csrf-token": dirPriS.csrf },
      payload: {
        outcomeCode: "inconclusive",
        correctionReasonCode: "instrument_calibration_issue",
        correctionNote: "Synthetic QA calibration review amended preliminary finding."
      }
    });
    expect(amendRes.statusCode).toBe(201);
    expect(amendRes.json().version.versionNumber).toBe(2);
    expect(amendRes.json().version.isAmendment).toBe(true);

    // 7. Student A sees own released result WITH v1 + v2 history; Student B sees 0!
    const stuARes = await app.inject({
      method: "GET",
      url: "/api/v1/student/results",
      headers: { cookie: cookieHeader(stuAS.jar) }
    });
    expect(stuARes.statusCode).toBe(200);
    const mine = (stuARes.json() as Array<{ resultId: string; versionHistory: Array<{ versionNumber: number; outcomeCode: string }> }>).find(
      (r) => r.resultId === prelimResultId
    );
    expect(mine).toBeDefined();
    expect(mine!.versionHistory.map((v) => v.outcomeCode)).toEqual(["inconclusive", "presumptive_positive"]);

    const stuBRes = await app.inject({
      method: "GET",
      url: "/api/v1/student/results",
      headers: { cookie: cookieHeader(stuBS.jar) }
    });
    expect(stuBRes.statusCode).toBe(200);
    expect(stuBRes.json()).toHaveLength(0);

    // 8. UNI_PROG_ADMIN blocked 403 on clinical view; UNI_CLINICAL_AUTH_VIEWER requires X-Access-Purpose (FR-050)!
    const admCln = await app.inject({
      method: "GET",
      url: `/api/v1/institution/students/${studentId}/clinical-view`,
      headers: { cookie: cookieHeader(uniAdmS.jar) }
    });
    expect(admCln.statusCode).toBe(403);

    const clnNoPurpose = await app.inject({
      method: "GET",
      url: `/api/v1/institution/students/${studentId}/clinical-view`,
      headers: { cookie: cookieHeader(uniClnS.jar) }
    });
    expect(clnNoPurpose.statusCode).toBe(403);
    expect(clnNoPurpose.json().code).toBe("ERR_PURPOSE_REQUIRED");

    const clnOk = await app.inject({
      method: "GET",
      url: `/api/v1/institution/students/${studentId}/clinical-view`,
      headers: { cookie: cookieHeader(uniClnS.jar), "x-access-purpose": "welfare_followup" }
    });
    expect(clnOk.statusCode).toBe(200);
    expect(clnOk.json().accessPurpose).toBe("welfare_followup");

    // Verify RESULT_VIEWED audit event recorded!
    const viewedAudit = await withTenantTransaction(
      appConn,
      { tenantId, userId: opsAdmin.id, role: "OPS_SUPER_ADMIN" },
      (tx) => tx.execute(sql`SELECT action, reason_code FROM audit_events WHERE action = 'RESULT_VIEWED' AND resource_id = ${studentId}`)
    );
    expect(viewedAudit.rows.length).toBeGreaterThanOrEqual(1);
    expect(viewedAudit.rows[0]?.reason_code).toBe("welfare_followup");
  }, 30_000);
});
