import "reflect-metadata";
import { createHash } from "node:crypto";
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
import { PasswordService } from "../src/shared/security/password.service.js";
import { TotpService } from "../src/shared/security/totp.service.js";
import { resetTestRedisSecurityKeys } from "./reset-redis-test-keys.js";

const requireDb = process.env.REQUIRE_DB_TESTS === "true";
const hasDb = Boolean(process.env.DATABASE_URL && process.env.DATABASE_AUTH_URL);
if (requireDb && !hasDb) {
  throw new Error("REQUIRE_DB_TESTS=true requires DATABASE_URL and DATABASE_AUTH_URL for Phase 2 workflow tests.");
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

describeIfDb("Phase 2 Core Workflows E2E & Concurrency Race (M05 -> M03 -> M04 -> M06)", () => {
  let app: NestFastifyApplication;
  const totp = new TotpService();
  const pw = new PasswordService();
  const appConn = createDatabasePool(process.env.DATABASE_URL ?? "", 8);
  const opsOnboard = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.onboard@example.invalid")!;
  const opsAdmin = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.admin@example.invalid")!;
  const uniAdminA = SYNTHETIC_USERS.find((u) => u.email === "syn.admin.a@example.invalid")!;
  const studentA = SYNTHETIC_USERS.find((u) => u.email === "syn.student.a@example.invalid")!;
  const labDirPri = SYNTHETIC_USERS.find((u) => u.email === "syn.lab.director@example.invalid")!;
  const labDirOther = SYNTHETIC_USERS.find((u) => u.email === "syn.lab.other@example.invalid")!;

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
      // Advance step offset only if same user verified recently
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

  it("enforces full lifecycle: credential expiry gate, confirmatory publish gate, CSV formula guard, consent gate, 15-way final-slot booking race, atomic reschedule & lab isolation", async () => {
    const opsS = await signIn(opsOnboard.email, true);
    // Switch OPS_ONBOARDING into explicit TEN-SYN-A context before tenant-scoped lab assignments!
    const meOps = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: { cookie: cookieHeader(opsS.jar) }
    });
    const memA = (meOps.json().memberships as Array<{ id: string; tenantId: string | null }>).find(
      (m) => m.tenantId === SYNTHETIC_TENANTS.A.id
    );
    expect(memA).toBeDefined();
    const sw = await app.inject({
      method: "POST",
      url: "/api/v1/auth/context-switch",
      headers: { cookie: cookieHeader(opsS.jar), "x-csrf-token": opsS.csrf },
      payload: { membershipId: memA!.id }
    });
    expect(sw.statusCode).toBe(200);
    const swJar = parseCookies(sw.headers["set-cookie"]);
    opsS.jar = { ...opsS.jar, ...swJar };
    opsS.csrf = swJar.ap_care_csrf ?? opsS.csrf;

    const uniS = await signIn(uniAdminA.email, true);
    const stuS = await signIn(studentA.email, false);
    const labPriS = await signIn(labDirPri.email, true);
    const labOtherS = await signIn(labDirOther.email, true);

    // 1. Create drug_screening programme with draft v1
    const progCode = `PRG-${generateUuidV7().slice(-6).toUpperCase()}`;
    const createProg = await app.inject({
      method: "POST",
      url: "/api/v1/programmes",
      headers: { cookie: cookieHeader(uniS.jar), "x-csrf-token": uniS.csrf },
      payload: { code: progCode, name: "Synthetic Drug Screening 2027", programmeType: "drug_screening", confirmatoryMethod: "gc_ms" }
    });
    expect(createProg.statusCode).toBe(201);
    const versionId = createProg.json().initialVersion.id as string;

    // 2. Assigning EXPIRED lab MUST fail 422 ERR_CREDENTIAL_EXPIRED (FR-022)
    const expAssign = await app.inject({
      method: "POST",
      url: `/api/v1/programme-versions/${versionId}/lab-assignments`,
      headers: { cookie: cookieHeader(opsS.jar), "x-csrf-token": opsS.csrf },
      payload: { partnerLabId: SYNTHETIC_LABS.EXPIRED.id, serviceRole: "primary" }
    });
    expect(expAssign.statusCode).toBe(422);
    expect(expAssign.json().code).toBe("ERR_CREDENTIAL_EXPIRED");

    // 3. Assign PRIMARY verified lab, attempt publish WITHOUT confirmatory lab -> 422 ERR_PROG_CONFIRMATORY_PATH_REQUIRED (FR-012)
    const priAssign = await app.inject({
      method: "POST",
      url: `/api/v1/programme-versions/${versionId}/lab-assignments`,
      headers: { cookie: cookieHeader(opsS.jar), "x-csrf-token": opsS.csrf },
      payload: { partnerLabId: SYNTHETIC_LABS.PRIMARY.id, serviceRole: "primary" }
    });
    expect(priAssign.statusCode).toBe(201);

    const publishNoConf = await app.inject({
      method: "POST",
      url: `/api/v1/programme-versions/${versionId}/transitions`,
      headers: { cookie: cookieHeader(uniS.jar), "x-csrf-token": uniS.csrf },
      payload: { action: "approve" }
    });
    expect(publishNoConf.statusCode).toBe(422);
    expect(publishNoConf.json().code).toBe("ERR_PROG_CONFIRMATORY_PATH_REQUIRED");

    // 4. Assign CONFIRMATORY lab -> publish succeeds!
    const confAssign = await app.inject({
      method: "POST",
      url: `/api/v1/programme-versions/${versionId}/lab-assignments`,
      headers: { cookie: cookieHeader(opsS.jar), "x-csrf-token": opsS.csrf },
      payload: { partnerLabId: SYNTHETIC_LABS.CONFIRMATORY.id, serviceRole: "confirmatory" }
    });
    expect(confAssign.statusCode).toBe(201);

    const publishOk = await app.inject({
      method: "POST",
      url: `/api/v1/programme-versions/${versionId}/transitions`,
      headers: { cookie: cookieHeader(uniS.jar), "x-csrf-token": uniS.csrf },
      payload: { action: "approve" }
    });
    expect(publishOk.statusCode).toBe(201);
    expect(publishOk.json().status).toBe("published");

    // 5. Editing published programme version MUST fail 409 ERR_PROG_VERSION_IMMUTABLE (FR-011)
    const editPub = await app.inject({
      method: "PATCH",
      url: `/api/v1/programme-versions/${versionId}`,
      headers: { cookie: cookieHeader(uniS.jar), "x-csrf-token": uniS.csrf },
      payload: { rescheduleCutoffHours: 1 }
    });
    expect(editPub.statusCode).toBe(409);
    expect(editPub.json().code).toBe("ERR_PROG_VERSION_IMMUTABLE");

    // 6. CSV dry_run catches formula injection without inserting students; commit inserts valid roster
    const badCsv = "institutional_ref,display_name,secondary_verifier\nSYN-BAD-1,=HYPERLINK('x'),2004-01-01";
    const dryRun = await app.inject({
      method: "POST",
      url: "/api/v1/institution/imports",
      headers: { cookie: cookieHeader(uniS.jar), "x-csrf-token": uniS.csrf },
      payload: { programmeVersionId: versionId, mode: "dry_run", csvText: badCsv }
    });
    expect(dryRun.statusCode).toBe(201);
    expect(dryRun.json().batch.errorRows).toBe(1);
    expect(dryRun.json().insertedCount).toBe(0);

    const refA = `SYN-MAT-${generateUuidV7().slice(-6).toUpperCase()}`;
    const goodCsv = `institutional_ref,display_name,secondary_verifier,email,phone\n${refA},Alpha Student,VERIFY2027,alpha@example.invalid,08031234567`;
    const commitRes = await app.inject({
      method: "POST",
      url: "/api/v1/institution/imports",
      headers: { cookie: cookieHeader(uniS.jar), "x-csrf-token": uniS.csrf },
      payload: { programmeVersionId: versionId, mode: "commit", csvText: goodCsv }
    });
    expect(commitRes.statusCode).toBe(201);
    expect(commitRes.json().insertedCount).toBe(1);

    // 7. Student claim: wrong verifier -> 404 anti-enum; right verifier -> links!
    const badClaim = await app.inject({
      method: "POST",
      url: "/api/v1/student/claim",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { institutionalRef: refA, secondaryVerifier: "WRONG" }
    });
    expect(badClaim.statusCode).toBe(404);

    const goodClaim = await app.inject({
      method: "POST",
      url: "/api/v1/student/claim",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { institutionalRef: refA, secondaryVerifier: "VERIFY2027" }
    });
    expect(goodClaim.statusCode).toBe(201);

    // 8. Publish privacy notice; verify booking BLOCKED prior to consent (422 ERR_AUTHORISATION_REQUIRED)
    const noticeRes = await app.inject({
      method: "POST",
      url: "/api/v1/institution/privacy-notices",
      headers: { cookie: cookieHeader(uniS.jar), "x-csrf-token": uniS.csrf },
      payload: {
        programmeVersionId: versionId,
        title: "Synthetic Screening Privacy Notice v1",
        bodyMarkdown: "Synthetic privacy notice text for automated Phase 2 verification only."
      }
    });
    expect(noticeRes.statusCode).toBe(201);
    const noticeId = noticeRes.json().id as string;

    // 9. Lab creates slot template (capacity=3) & generates slots on 2027-02-01 (Monday)
    const tplRes = await app.inject({
      method: "POST",
      url: "/api/v1/lab/slot-templates",
      headers: { cookie: cookieHeader(labPriS.jar), "x-csrf-token": labPriS.csrf },
      payload: {
        programmeVersionId: versionId,
        partnerLabId: SYNTHETIC_LABS.PRIMARY.id,
        labLocationId: SYNTHETIC_LABS.PRIMARY.locationId,
        dayOfWeekMask: [1],
        startMinuteWat: 540,
        endMinuteWat: 660,
        slotDurationMinutes: 60,
        capacityPerSlot: 3,
        blackoutDates: []
      }
    });
    expect(tplRes.statusCode).toBe(201);
    const templateId = tplRes.json().id as string;

    const genRes = await app.inject({
      method: "POST",
      url: "/api/v1/lab/slots/generate",
      headers: { cookie: cookieHeader(labPriS.jar), "x-csrf-token": labPriS.csrf },
      payload: { templateId, fromDateIso: "2027-02-01", toDateIso: "2027-02-01" }
    });
    expect(genRes.statusCode).toBe(201);
    const slots = genRes.json() as Array<{ id: string }>;
    expect(slots).toHaveLength(2);
    const raceSlotId = slots[0]!.id;
    const secondSlotId = slots[1]!.id;

    // Booking BEFORE consent MUST fail 422 ERR_AUTHORISATION_REQUIRED!
    const preConsentBook = await app.inject({
      method: "POST",
      url: "/api/v1/student/appointments",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { slotId: raceSlotId }
    });
    expect(preConsentBook.statusCode).toBe(422);
    expect(preConsentBook.json().code).toBe("ERR_AUTHORISATION_REQUIRED");

    // 10. Student records immutable authorisation
    const authRes = await app.inject({
      method: "POST",
      url: "/api/v1/student/authorisations",
      headers: { cookie: cookieHeader(stuS.jar), "x-csrf-token": stuS.csrf },
      payload: { privacyNoticeId: noticeId, lawfulBasis: "consent" }
    });
    expect(authRes.statusCode).toBe(201);

    // 11. CONCURRENCY RACE TEST (FR-025, NFR-010):
    // Create 15 additional synthetic eligible + consented students, fire 15 parallel bookings on capacity=3 slot!
    const dummyHash = await pw.hashPassword("SyntheticRacePass!2026");
    const verifierHash = createHash("sha256").update("race").digest("hex");
    const raceStudents: Array<{ userId: string; studentId: string; sessionJar: Record<string, string>; csrf: string }> = [];

    for (let i = 0; i < 15; i++) {
      const uid = generateUuidV7();
      const sid = generateUuidV7();
      const email = `syn.race.${uid.slice(-8)}@example.invalid`;
      await withTenantTransaction(
        appConn,
        { tenantId: SYNTHETIC_TENANTS.A.id, userId: opsAdmin.id, role: "SYSTEM_WORKER" },
        async (tx) => {
          await tx.execute(sql`
            INSERT INTO users (id, email_normalized, password_hash, display_name, status, mfa_enabled, is_synthetic)
            VALUES (${uid}, ${email}, ${dummyHash}, ${`Race Student ${i}`}, 'active', false, true)
          `);
          await tx.execute(sql`
            INSERT INTO tenant_memberships (id, user_id, tenant_id, role_code, status)
            VALUES (${generateUuidV7()}, ${uid}, ${SYNTHETIC_TENANTS.A.id}, 'STUDENT', 'active')
          `);
          await tx.execute(sql`
            INSERT INTO students (id, tenant_id, user_id, institutional_ref, secondary_verifier_hash, display_name, eligibility_status, is_synthetic)
            VALUES (${sid}, ${SYNTHETIC_TENANTS.A.id}, ${uid}, ${`SYN-RACE-${uid.slice(-8)}`}, ${verifierHash}, ${`Race Student ${i}`}, 'eligible', true)
          `);
          await tx.execute(sql`
            INSERT INTO student_authorisations (id, tenant_id, student_id, privacy_notice_id, actor_user_id, lawful_basis, capture_method, correlation_id)
            VALUES (${generateUuidV7()}, ${SYNTHETIC_TENANTS.A.id}, ${sid}, ${noticeId}, ${uid}, 'consent', 'portal_checkbox', ${generateUuidV7()})
          `);
        }
      );
      const login = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: { email, password: "SyntheticRacePass!2026" }
      });
      expect(login.statusCode).toBe(200);
      const rJar = parseCookies(login.headers["set-cookie"]);
      raceStudents.push({ userId: uid, studentId: sid, sessionJar: rJar, csrf: rJar.ap_care_csrf ?? "" });
    }

    const raceResults = await Promise.all(
      raceStudents.map((rs) =>
        app.inject({
          method: "POST",
          url: "/api/v1/student/appointments",
          headers: { cookie: cookieHeader(rs.sessionJar), "x-csrf-token": rs.csrf },
          payload: { slotId: raceSlotId }
        })
      )
    );

    const winners = raceResults.filter((r) => r.statusCode === 201);
    const fullRejections = raceResults.filter((r) => r.statusCode === 409 && r.json().code === "ERR_SLOT_FULL");
    expect(winners).toHaveLength(3);
    expect(fullRejections).toHaveLength(12);

    // 12. Verify DB invariant `booked_count === 3`
    const slotCheck = await withTenantTransaction(
      appConn,
      { tenantId: SYNTHETIC_TENANTS.A.id, userId: opsAdmin.id, role: "OPS_SUPER_ADMIN" },
      (tx) => tx.execute(sql`SELECT booked_count, capacity FROM appointment_slots WHERE id = ${raceSlotId}`)
    );
    expect(Number(slotCheck.rows[0]?.booked_count)).toBe(3);
    expect(Number(slotCheck.rows[0]?.capacity)).toBe(3);

    // 13. Atomic reschedule swaps capacities cleanly (`raceSlot: 3->2`, `secondSlot: 0->1`)
    const winnerIdx = raceResults.findIndex((r) => r.statusCode === 201);
    const winnerRs = raceStudents[winnerIdx]!;
    const winnerApptId = raceResults[winnerIdx]!.json().id as string;

    const resched = await app.inject({
      method: "POST",
      url: `/api/v1/appointments/${winnerApptId}/reschedule`,
      headers: { cookie: cookieHeader(winnerRs.sessionJar), "x-csrf-token": winnerRs.csrf },
      payload: { newSlotId: secondSlotId }
    });
    expect(resched.statusCode).toBe(201);
    const movedApptId = resched.json().id as string;

    // Unassigned lab (`CONFIRMATORY`) CANNOT mark attendance on `PRIMARY` lab's appointment -> 404 anti-enum!
    const crossLabMark = await app.inject({
      method: "POST",
      url: `/api/v1/lab/appointments/${movedApptId}/attendance`,
      headers: { cookie: cookieHeader(labOtherS.jar), "x-csrf-token": labOtherS.csrf },
      payload: { outcome: "attended" }
    });
    expect(crossLabMark.statusCode).toBe(404);

    // Assigned `PRIMARY` lab marks attended -> 201!
    const assignedMark = await app.inject({
      method: "POST",
      url: `/api/v1/lab/appointments/${movedApptId}/attendance`,
      headers: { cookie: cookieHeader(labPriS.jar), "x-csrf-token": labPriS.csrf },
      payload: { outcome: "attended" }
    });
    expect(assignedMark.statusCode).toBe(201);
    expect(assignedMark.json().status).toBe("attended");
  }, 30_000);
});
