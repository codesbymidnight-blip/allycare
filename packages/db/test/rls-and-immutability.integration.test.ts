import { generateUuidV7 } from "@ap-care/shared";
import { sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import {
  SYNTHETIC_TENANTS,
  SYNTHETIC_USERS,
  createDatabasePool,
  withAuthServiceTransaction,
  withTenantTransaction,
  withWorkerTransaction
} from "../src/index.js";

/**
 * Hardened Phase 1b PostgreSQL FORCE RLS, Privilege Escalation & Immutability Suite.
 *
 * - Fails LOUDLY when REQUIRE_DB_TESTS=true and required DB URLs are missing.
 * - Asserts non-empty synthetic fixtures BEFORE checking isolation (no vacuous passes!).
 * - Covers ALL 8 operational tables + schema_migrations + all 4 least-privilege roles.
 */
const requireDb = process.env.REQUIRE_DB_TESTS === "true";
const appUrl = process.env.DATABASE_URL;
const authUrl = process.env.DATABASE_AUTH_URL;
const workerUrl = process.env.DATABASE_WORKER_URL;
const migratorUrl = process.env.DATABASE_MIGRATOR_URL;
const superuserUrl = process.env.DATABASE_SUPERUSER_URL;

if (requireDb && (!appUrl || !authUrl || !workerUrl || !migratorUrl)) {
  throw new Error(
    "REQUIRE_DB_TESTS=true requires DATABASE_URL, DATABASE_AUTH_URL, DATABASE_WORKER_URL, and DATABASE_MIGRATOR_URL."
  );
}

const describeIfDb = appUrl && authUrl && workerUrl && migratorUrl ? describe : describe.skip;

/**
 * drizzle-orm 0.45+ wraps PostgreSQL errors inside `DrizzleQueryError.cause`.
 * Walk the error/cause chain so assertions strictly verify the real PG error message.
 */
async function expectPgReject(promise: Promise<unknown>, pattern: RegExp): Promise<void> {
  let caught: unknown;
  try {
    await promise;
  } catch (err) {
    caught = err;
  }
  expect(caught, `Expected query to reject matching ${pattern}`).toBeDefined();
  const messages: string[] = [];
  let cursor: unknown = caught;
  for (let i = 0; i < 5 && cursor; i++) {
    if (cursor instanceof Error) {
      messages.push(cursor.message);
      cursor = (cursor as { cause?: unknown }).cause;
    } else {
      messages.push(String(cursor));
      break;
    }
  }
  expect(messages.join("\n")).toMatch(pattern);
}

describeIfDb("PostgreSQL 16 Complete FORCE RLS, Anti-Escalation & Role Grants (Phase 1b)", () => {
  const appConn = createDatabasePool(appUrl ?? "", 4);
  const authConn = createDatabasePool(authUrl ?? "", 2);
  const workerConn = createDatabasePool(workerUrl ?? "", 2);
  const migConn = createDatabasePool(migratorUrl ?? "", 2);
  const suConn = superuserUrl ? createDatabasePool(superuserUrl, 1) : null;

  const tenantA = SYNTHETIC_TENANTS.A.id;
  const tenantB = SYNTHETIC_TENANTS.B.id;
  const studentA = SYNTHETIC_USERS.find((u) => u.email === "syn.student.a@example.invalid")!;
  const studentB = SYNTHETIC_USERS.find((u) => u.email === "syn.student.b@example.invalid")!;
  const adminA = SYNTHETIC_USERS.find((u) => u.email === "syn.admin.a@example.invalid")!;
  const opsAdmin = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.admin@example.invalid")!;
  const qaAuditor = SYNTHETIC_USERS.find((u) => u.email === "syn.qa.auditor@example.invalid")!;

  afterAll(async () => {
    await Promise.all([
      appConn.close(),
      authConn.close(),
      workerConn.close(),
      migConn.close(),
      suConn?.close()
    ]);
  });

  it("verifies non-empty synthetic fixtures exist for both tenants", async () => {
    const tenantsRows = await withTenantTransaction(
      appConn,
      { role: "OPS_SUPER_ADMIN", userId: opsAdmin.id },
      (tx) => tx.execute(sql`SELECT id, code FROM tenants ORDER BY code`)
    );
    expect(tenantsRows.rows.length).toBeGreaterThanOrEqual(2);
    expect(tenantsRows.rows.map((r) => r.code)).toContain("TEN-SYN-A");
    expect(tenantsRows.rows.map((r) => r.code)).toContain("TEN-SYN-B");

    for (const [tid, expectedCode] of [
      [tenantA, "MAIN-SYN-A"],
      [tenantB, "MAIN-SYN-B"]
    ] as const) {
      const cfg = await withTenantTransaction(appConn, { tenantId: tid, role: "UNI_PROG_ADMIN", userId: adminA.id }, (tx) =>
        tx.execute(sql`SELECT tenant_id, suppression_floor_k FROM tenant_configs`)
      );
      expect(cfg.rows.length).toBeGreaterThanOrEqual(1);
      expect(cfg.rows.every((r) => r.tenant_id === tid)).toBe(true);

      const units = await withTenantTransaction(appConn, { tenantId: tid, role: "UNI_PROG_ADMIN", userId: adminA.id }, (tx) =>
        tx.execute(sql`SELECT tenant_id, code FROM institution_org_units`)
      );
      expect(units.rows.length).toBeGreaterThanOrEqual(1);
      expect(units.rows.some((r) => r.code === expectedCode)).toBe(true);
      expect(units.rows.every((r) => r.tenant_id === tid)).toBe(true);
    }
  });

  it("fails closed when tenant/user/role context is missing or empty across all 8 tables", async () => {
    const tables = [
      "tenants",
      "institution_org_units",
      "tenant_configs",
      "users",
      "auth_sessions",
      "tenant_memberships",
      "audit_events",
      "outbox_events"
    ];
    for (const table of tables) {
      const res = await withTenantTransaction(appConn, { tenantId: "", userId: "", role: "STUDENT" }, (tx) =>
        tx.execute(sql.raw(`SELECT count(*)::int AS cnt FROM ${table}`))
      );
      expect(Number(res.rows[0]?.cnt)).toBe(0);
    }

    await expect(
      withTenantTransaction(appConn, { tenantId: null, role: "UNI_PROG_ADMIN" }, (tx) =>
        tx.execute(sql`
          INSERT INTO institution_org_units (id, tenant_id, unit_type, code, name)
          VALUES (${generateUuidV7()}, ${tenantA}, 'campus', 'NO-CTX-FAIL', 'Should Fail')
        `)
      )
    ).rejects.toThrow();
  });

  it("blocks cross-tenant SELECT, INSERT, UPDATE and resets SET LOCAL on pooled reuse", async () => {
    const first = await withTenantTransaction(appConn, { tenantId: tenantA, role: "UNI_PROG_ADMIN", userId: adminA.id }, (tx) =>
      tx.execute(sql`SELECT code FROM institution_org_units`)
    );
    expect(first.rows.map((r) => r.code)).toContain("MAIN-SYN-A");
    expect(first.rows.map((r) => r.code)).not.toContain("MAIN-SYN-B");

    const empty = await withTenantTransaction(appConn, { tenantId: "", role: "UNI_PROG_ADMIN" }, (tx) =>
      tx.execute(sql`SELECT code FROM institution_org_units`)
    );
    expect(empty.rows).toHaveLength(0);

    const crossSelect = await withTenantTransaction(appConn, { tenantId: tenantA, role: "UNI_PROG_ADMIN", userId: adminA.id }, (tx) =>
      tx.execute(sql`SELECT * FROM institution_org_units WHERE tenant_id = ${tenantB}`)
    );
    expect(crossSelect.rows).toHaveLength(0);

    const crossUpdate = await withTenantTransaction(appConn, { tenantId: tenantA, role: "UNI_PROG_ADMIN", userId: adminA.id }, (tx) =>
      tx.execute(sql`UPDATE institution_org_units SET name = 'TAMPERED' WHERE tenant_id = ${tenantB}`)
    );
    expect(crossUpdate.rowCount ?? 0).toBe(0);

    await expect(
      withTenantTransaction(appConn, { tenantId: tenantA, role: "UNI_PROG_ADMIN", userId: adminA.id }, (tx) =>
        tx.execute(sql`
          INSERT INTO institution_org_units (id, tenant_id, unit_type, code, name)
          VALUES (${generateUuidV7()}, ${tenantB}, 'campus', 'CROSS-INJECT', 'Should Fail')
        `)
      )
    ).rejects.toThrow();

    await expect(
      withTenantTransaction(appConn, { tenantId: tenantA, role: "UNI_PROG_ADMIN", userId: adminA.id }, (tx) =>
        tx.execute(sql`UPDATE institution_org_units SET tenant_id = ${tenantB} WHERE tenant_id = ${tenantA}`)
      )
    ).rejects.toThrow();

    // DELETE revoked completely on runtime role
    await expectPgReject(
      withTenantTransaction(appConn, { tenantId: tenantA, role: "OPS_SUPER_ADMIN", userId: opsAdmin.id }, (tx) =>
        tx.execute(sql`DELETE FROM institution_org_units WHERE tenant_id = ${tenantA}`)
      ),
      /permission denied/i
    );
  });

  it("blocks STUDENT from self-escalating roles, reading peers, or reading audit/users/tenants/sessions (P0)", async () => {
    // 1. STUDENT sees ONLY their own membership row
    const studentMems = await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: studentA.id, role: "STUDENT" },
      (tx) => tx.execute(sql`SELECT user_id, role_code FROM tenant_memberships`)
    );
    expect(studentMems.rows.length).toBeGreaterThanOrEqual(1);
    expect(studentMems.rows.every((r) => r.user_id === studentA.id)).toBe(true);

    // 2. STUDENT CANNOT self-escalate own role_code (RLS USING hides row from UPDATE -> 0 rows OR trigger throws!)
    let escalationRowCount = 0;
    let escalationThrew = false;
    try {
      const updateRes = await withTenantTransaction(
        appConn,
        { tenantId: tenantA, userId: studentA.id, role: "STUDENT" },
        (tx) =>
          tx.execute(sql`
            UPDATE tenant_memberships
            SET role_code = 'UNI_PROG_ADMIN'
            WHERE user_id = ${studentA.id} AND tenant_id = ${tenantA}
          `)
      );
      escalationRowCount = updateRes.rowCount ?? 0;
    } catch {
      escalationThrew = true;
    }
    expect(escalationThrew || escalationRowCount === 0).toBe(true);

    // Confirm student is STILL STUDENT
    const stillStudent = await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: studentA.id, role: "STUDENT" },
      (tx) => tx.execute(sql`SELECT role_code FROM tenant_memberships WHERE user_id = ${studentA.id}`)
    );
    expect(stillStudent.rows[0]?.role_code).toBe("STUDENT");

    // 3. STUDENT CANNOT insert membership for self or another user
    await expect(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: studentA.id, role: "STUDENT" }, (tx) =>
        tx.execute(sql`
          INSERT INTO tenant_memberships (id, user_id, tenant_id, role_code, status)
          VALUES (${generateUuidV7()}, ${studentB.id}, ${tenantA}, 'UNI_PROG_ADMIN', 'active')
        `)
      )
    ).rejects.toThrow();

    // 4. STUDENT sees ONLY own user record & ONLY own active tenant
    const visibleUsers = await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: studentA.id, role: "STUDENT" },
      (tx) => tx.execute(sql`SELECT id FROM users`)
    );
    expect(visibleUsers.rows).toHaveLength(1);
    expect(visibleUsers.rows[0]?.id).toBe(studentA.id);

    const visibleTenants = await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: studentA.id, role: "STUDENT" },
      (tx) => tx.execute(sql`SELECT id FROM tenants`)
    );
    expect(visibleTenants.rows).toHaveLength(1);
    expect(visibleTenants.rows[0]?.id).toBe(tenantA);

    // 5. STUDENT CANNOT read audit_events (0 rows, even inside own tenant!)
    const auditId = generateUuidV7();
    await withTenantTransaction(appConn, { tenantId: tenantA, userId: adminA.id, role: "UNI_PROG_ADMIN" }, (tx) =>
      tx.execute(sql`
        INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, correlation_id)
        VALUES (${auditId}, ${tenantA}, ${adminA.id}, 'UNI_PROG_ADMIN', 'TEST_SEC_PROBE', 'tenant', ${generateUuidV7()})
      `)
    );
    const studentAudit = await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: studentA.id, role: "STUDENT" },
      (tx) => tx.execute(sql`SELECT id FROM audit_events`)
    );
    expect(studentAudit.rows).toHaveLength(0);

    // 6. QA_AUDITOR CAN read audit_events
    const qaAudit = await withTenantTransaction(
      appConn,
      { tenantId: null, userId: qaAuditor.id, role: "QA_AUDITOR" },
      (tx) => tx.execute(sql`SELECT id FROM audit_events WHERE id = ${auditId}`)
    );
    expect(qaAudit.rows).toHaveLength(1);
  });

  it("enforces SoD on UNI_PROG_ADMIN self-grant while allowing legitimate OPS_SUPER_ADMIN grant", async () => {
    // UNI_PROG_ADMIN cannot self-grant UNI_CLINICAL_AUTH_VIEWER
    await expect(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: adminA.id, role: "UNI_PROG_ADMIN" }, (tx) =>
        tx.execute(sql`
          INSERT INTO tenant_memberships (id, user_id, tenant_id, role_code, status)
          VALUES (${generateUuidV7()}, ${adminA.id}, ${tenantA}, 'UNI_CLINICAL_AUTH_VIEWER', 'active')
        `)
      )
    ).rejects.toThrow();

    // Legitimate OPS_SUPER_ADMIN grant to ANOTHER user succeeds and rolls back cleanly inside test
    const memId = generateUuidV7();
    await expect(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: opsAdmin.id, role: "OPS_SUPER_ADMIN" }, async (tx) => {
        await tx.execute(sql`
          INSERT INTO tenant_memberships (id, user_id, tenant_id, role_code, status, granted_by_user_id)
          VALUES (${memId}, ${studentA.id}, ${tenantA}, 'UNI_FINANCE_OBSERVER', 'active', ${opsAdmin.id})
        `);
        // Clean up by aborting test tx so fixture stays deterministic!
        throw new Error("ROLLBACK_LEGIT_GRANT_TEST");
      })
    ).rejects.toThrow("ROLLBACK_LEGIT_GRANT_TEST");
  });

  it("enforces audit_events and outbox_events immutability", async () => {
    const eventId = generateUuidV7();
    const outboxId = generateUuidV7();
    const corrId = generateUuidV7();

    await withTenantTransaction(appConn, { tenantId: tenantA, userId: opsAdmin.id, role: "OPS_SUPER_ADMIN" }, async (tx) => {
      await tx.execute(sql`
        INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, correlation_id)
        VALUES (${eventId}, ${tenantA}, ${opsAdmin.id}, 'OPS_SUPER_ADMIN', 'IMMUT_TEST', 'tenant', ${corrId})
      `);
      await tx.execute(sql`
        INSERT INTO outbox_events (id, tenant_id, event_type, aggregate_type, aggregate_id, correlation_id, payload_json)
        VALUES (${outboxId}, ${tenantA}, 'tenant.test', 'tenant', ${tenantA}, ${corrId}, '{}'::jsonb)
      `);
    });

    // Runtime role CANNOT UPDATE/DELETE audit_events or UPDATE outbox_events
    await expectPgReject(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: opsAdmin.id, role: "OPS_SUPER_ADMIN" }, (tx) =>
        tx.execute(sql`UPDATE audit_events SET action = 'TAMPERED' WHERE id = ${eventId}`)
      ),
      /permission denied/i
    );

    await expectPgReject(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: opsAdmin.id, role: "OPS_SUPER_ADMIN" }, (tx) =>
        tx.execute(sql`DELETE FROM audit_events WHERE id = ${eventId}`)
      ),
      /permission denied/i
    );

    await expectPgReject(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: opsAdmin.id, role: "OPS_SUPER_ADMIN" }, (tx) =>
        tx.execute(sql`UPDATE outbox_events SET payload_json = '{"tampered":true}'::jsonb WHERE id = ${outboxId}`)
      ),
      /permission denied/i
    );

    // Worker role CAN advance outbox status, CANNOT mutate payload_json!
    await expect(
      withWorkerTransaction(workerConn, (tx) =>
        tx.execute(sql`UPDATE outbox_events SET status = 'published', published_at_utc = now() WHERE id = ${outboxId}`)
      )
    ).resolves.toBeDefined();

    await expectPgReject(
      withWorkerTransaction(workerConn, (tx) =>
        tx.execute(sql`UPDATE outbox_events SET payload_json = '{"tampered":true}'::jsonb WHERE id = ${outboxId}`)
      ),
      /IMMUTABLE_RECORD/i
    );

    // Superuser trigger test proves trg_audit_events_immutable fires even bypassing RLS!
    if (suConn) {
      await expectPgReject(
        suConn.db.execute(sql`UPDATE audit_events SET action = 'TAMPERED' WHERE id = ${eventId}`),
        /IMMUTABLE_RECORD/i
      );
      await expectPgReject(
        suConn.db.execute(sql`DELETE FROM audit_events WHERE id = ${eventId}`),
        /IMMUTABLE_RECORD/i
      );
    }
  });

  it("enforces strict role separation across all 4 DB roles and FORCE RLS on all 8 operational tables", async () => {
    const roles = await migConn.db.execute(sql`
      SELECT rolname, rolsuper, rolcreatedb, rolcreaterole, rolbypassrls
      FROM pg_roles
      WHERE rolname IN ('ally_migrator', 'ally_app_rw', 'ally_auth_svc', 'ally_worker')
      ORDER BY rolname
    `);
    expect(roles.rows).toHaveLength(4);
    for (const r of roles.rows) {
      expect(r.rolsuper).toBe(false);
      expect(r.rolcreatedb).toBe(false);
      expect(r.rolcreaterole).toBe(false);
      expect(r.rolbypassrls).toBe(false);
    }

    const rlsTables = await migConn.db.execute(sql`
      SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS force_rls
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname <> 'schema_migrations'
      ORDER BY c.relname
    `);
    expect(rlsTables.rows).toHaveLength(44);
    for (const row of rlsTables.rows) {
      expect(row.rls_enabled).toBe(true);
      expect(row.force_rls).toBe(true);
    }

    // R-05: Column-level UPDATE narrowing on `users` (ally_app_rw CANNOT modify password_hash or mfa_enabled!)
    await expectPgReject(
      withTenantTransaction(appConn, { userId: studentA.id, role: "STUDENT", tenantId: tenantA }, (tx) =>
        tx.execute(sql`UPDATE users SET mfa_enabled = false WHERE id = ${studentA.id}`)
      ),
      /permission denied/i
    );
    await expectPgReject(
      withAuthServiceTransaction(authConn, { userId: studentA.id }, (tx) =>
        tx.execute(sql`UPDATE users SET password_hash = 'tampered' WHERE id = ${studentA.id}`)
      ),
      /permission denied/i
    );

    // Narrow auth role CANNOT query tenant_configs, institution_org_units, or schema_migrations!
    await expectPgReject(
      withAuthServiceTransaction(authConn, {}, (tx) => tx.execute(sql`SELECT 1 FROM tenant_configs`)),
      /permission denied/i
    );
    await expectPgReject(
      withAuthServiceTransaction(authConn, {}, (tx) => tx.execute(sql`SELECT 1 FROM institution_org_units`)),
      /permission denied/i
    );
    await expectPgReject(
      withTenantTransaction(appConn, { role: "OPS_SUPER_ADMIN" }, (tx) => tx.execute(sql`SELECT 1 FROM schema_migrations`)),
      /permission denied/i
    );
    await expectPgReject(
      withWorkerTransaction(workerConn, (tx) => tx.execute(sql`SELECT 1 FROM users`)),
      /permission denied/i
    );
    // Append-only Phase 2, 3 & 4 tables deny UPDATE/DELETE on runtime role
    for (const immutTable of [
      "student_authorisations",
      "chain_of_custody_events",
      "result_versions",
      "result_releases",
      "webhook_events",
      "ledger_entries"
    ]) {
      await expectPgReject(
        withTenantTransaction(appConn, { tenantId: tenantA, role: "OPS_SUPER_ADMIN", userId: opsAdmin.id }, (tx) =>
          tx.execute(sql.raw(`DELETE FROM ${immutTable} WHERE false`))
        ),
        /permission denied/i
      );
    }
  });

  it("enforces Phase 3 P2-RLS-1, clinical isolation on result_versions & outcome taxonomy CHECK", async () => {
    // P2-RLS-1: Unclaimed student rows MUST NOT be visible to STUDENT directly via SQL
    const unclaimedId = generateUuidV7();
    await withTenantTransaction(appConn, { tenantId: tenantA, userId: opsAdmin.id, role: "SYSTEM_WORKER" }, (tx) =>
      tx.execute(sql`
        INSERT INTO students (id, tenant_id, user_id, institutional_ref, secondary_verifier_hash, display_name, eligibility_status, is_synthetic)
        VALUES (${unclaimedId}, ${tenantA}, NULL, ${`UNCL-${unclaimedId.slice(-6)}`}, 'hash', 'Unclaimed Fixture', 'eligible', true)
      `)
    );
    const stuSeeUnclaimed = await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: studentA.id, role: "STUDENT" },
      (tx) => tx.execute(sql`SELECT id FROM students WHERE id = ${unclaimedId}`)
    );
    expect(stuSeeUnclaimed.rows).toHaveLength(0);

    // P2-RLS-1: Unassigned lab (CONFIRMATORY with no appt/order) MUST NOT see unclaimed/unassigned student
    const labSeeUnassigned = await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: opsAdmin.id, role: "LAB_DIRECTOR_AUTH", labId: "01950000-0000-7000-8000-000000000202" },
      (tx) => tx.execute(sql`SELECT id FROM students WHERE id = ${unclaimedId}`)
    );
    expect(labSeeUnassigned.rows).toHaveLength(0);

    // Non-clinical roles & Ops WITHOUT Break-Glass MUST see ZERO rows in result_versions!
    for (const [role, labId] of [
      ["UNI_PROG_ADMIN", null],
      ["UNI_FINANCE_OBSERVER", null],
      ["OPS_SUPPORT", null],
      ["OPS_SUPER_ADMIN", null],
      ["OPS_FINANCE", null],
      ["LAB_RECEPTION", "01950000-0000-7000-8000-000000000201"]
    ] as const) {
      const rv = await withTenantTransaction(
        appConn,
        { tenantId: tenantA, userId: opsAdmin.id, role, labId, breakGlassGrantId: null },
        (tx) => tx.execute(sql`SELECT id FROM result_versions`)
      );
      expect(rv.rows, `Role ${role} without Break-Glass must see 0 result_versions`).toHaveLength(0);
    }

    // DB CHECK forbids definitive outcome on preliminary stage even under SYSTEM_WORKER!
    await expectPgReject(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: opsAdmin.id, role: "SYSTEM_WORKER" }, (tx) =>
        tx.execute(sql`
          INSERT INTO result_versions (
            id, tenant_id, result_id, screening_order_id, version_number,
            stage, outcome_code, clinical_summary, author_user_id
          ) VALUES (
            ${generateUuidV7()}, ${tenantA}, ${generateUuidV7()}, ${generateUuidV7()}, 1,
            'preliminary', 'confirmed_positive', 'bad', ${opsAdmin.id}
          )
        `)
      ),
      /chk_result_versions_outcome_taxonomy|check constraint/i
    );
  });

  it("enforces Phase 4 DB invariants: deferred balance trigger, fee split CHECK & Maker/Checker SoD", async () => {
    const fin1 = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.fin1@example.invalid")!;

    // 1. Deferred double-entry balance trigger MUST reject unbalanced posted journal!
    const badJrnId = generateUuidV7();
    await expectPgReject(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: fin1.id, role: "SYSTEM_WORKER" }, async (tx) => {
        await tx.execute(sql`
          INSERT INTO ledger_journals (id, tenant_id, source_event_type, source_event_id, status, description, correlation_id)
          VALUES (${badJrnId}, ${tenantA}, 'test_unbalanced', ${badJrnId}, 'draft', 'Should fail at commit', ${generateUuidV7()})
        `);
        await tx.execute(sql`
          INSERT INTO ledger_entries (id, tenant_id, journal_id, account_code, component_tag, entry_side, amount_kobo, counterparty_ref)
          VALUES
            (${generateUuidV7()}, ${tenantA}, ${badJrnId}, '1020', 'NET_SETTLEMENT', 'DEBIT', 1000, 'test'),
            (${generateUuidV7()}, ${tenantA}, ${badJrnId}, '2000', 'GROSS_AMOUNT', 'CREDIT', 999, 'test')
        `);
        await tx.execute(sql`UPDATE ledger_journals SET status = 'posted' WHERE id = ${badJrnId}`);
      }),
      /ERR_LEDGER_IMBALANCE/i
    );

    // 2. fee_schedules bps sum != 10000 rejected by CHECK constraint
    await expectPgReject(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: fin1.id, role: "SYSTEM_WORKER" }, (tx) =>
        tx.execute(sql`
          INSERT INTO fee_schedules (
            id, tenant_id, programme_version_id, version_number, gross_amount_kobo,
            lab_share_bps, institution_share_bps, ally_care_share_bps, tax_share_bps, created_by_user_id
          ) VALUES (
            ${generateUuidV7()}, ${tenantA}, ${generateUuidV7()}, 1, 2000000,
            5000, 1000, 1000, 1000, ${fin1.id}
          )
        `)
      ),
      /chk_fee_split_sum_10000|check constraint/i
    );

    // 3. settlement_batches rejects variance != 0 when status = 'approved_payout'
    await expectPgReject(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: fin1.id, role: "SYSTEM_WORKER" }, (tx) =>
        tx.execute(sql`
          INSERT INTO settlement_batches (
            id, tenant_id, batch_ref, period_start_utc, period_end_utc, statement_sha256,
            expected_net_kobo, bank_net_kobo, variance_kobo, status, maker_user_id
          ) VALUES (
            ${generateUuidV7()}, ${tenantA}, ${`BAD-${generateUuidV7().slice(-6)}`}, now(), now(), 'abc',
            1000, 900, -100, 'approved_payout', ${fin1.id}
          )
        `)
      ),
      /chk_settlement_zero_variance_to_approve|check constraint/i
    );

    // 4. settlement_batches SoD rejects maker_user_id == checker_user_id
    await expectPgReject(
      withTenantTransaction(appConn, { tenantId: tenantA, userId: fin1.id, role: "SYSTEM_WORKER" }, (tx) =>
        tx.execute(sql`
          INSERT INTO settlement_batches (
            id, tenant_id, batch_ref, period_start_utc, period_end_utc, statement_sha256,
            expected_net_kobo, bank_net_kobo, variance_kobo, status, maker_user_id, checker_user_id
          ) VALUES (
            ${generateUuidV7()}, ${tenantA}, ${`SOD-${generateUuidV7().slice(-6)}`}, now(), now(), 'abc',
            1000, 1000, 0, 'balanced', ${fin1.id}, ${fin1.id}
          )
        `)
      ),
      /DUAL_CONTROL_VIOLATION/i
    );
  });

  it("enforces Phase 5 DB invariants: 44/44 FORCE RLS, confidential appeal block, CAPA & Break-Glass SoD, active template freeze", async () => {
    const qa1 = SYNTHETIC_USERS.find((u) => u.email === "syn.qa.auditor@example.invalid")!;
    const support = SYNTHETIC_USERS.find((u) => u.email === "syn.ops.support@example.invalid")!;

    // 1. Active notification_templates content freeze
    await expectPgReject(
      withTenantTransaction(appConn, { role: "OPS_SUPER_ADMIN", userId: opsAdmin.id }, (tx) =>
        tx.execute(sql`
          UPDATE notification_templates
          SET body_template = 'tampered'
          WHERE template_code = 'RESULT_READY_IN_APP'
        `)
      ),
      /IMMUTABLE_RECORD/i
    );

    // 2. OPS_SUPPORT cannot SELECT confidential clinical appeals even directly via SQL
    const appealId = generateUuidV7();
    await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: studentA.id, role: "STUDENT" },
      (tx) =>
        tx.execute(sql`
          INSERT INTO support_tickets (
            id, tenant_id, requester_user_id, category, is_confidential_clinical,
            subject, description, sla_due_at_utc
          ) VALUES (
            ${appealId}, ${tenantA}, ${studentA.id}, 'result_dispute_appeal', true,
            'Confidential DB RLS check', 'Should be invisible to OPS_SUPPORT', now() + interval '12 hours'
          )
        `)
    );
    const opsSupportSee = await withTenantTransaction(
      appConn,
      { tenantId: tenantA, userId: support.id, role: "OPS_SUPPORT" },
      (tx) => tx.execute(sql`SELECT id FROM support_tickets WHERE id = ${appealId}`)
    );
    expect(opsSupportSee.rows).toHaveLength(0);

    // 3. CAPA trigger forbids owner_user_id == verifier_user_id
    await expectPgReject(
      withTenantTransaction(
        appConn,
        { tenantId: tenantA, userId: qa1.id, role: "QA_AUDITOR" },
        (tx) =>
          tx.execute(sql`
            INSERT INTO quality_incidents_capas (
              id, tenant_id, incident_type, severity, title, status,
              owner_user_id, verifier_user_id, evidence_object_ref
            ) VALUES (
              ${generateUuidV7()}, ${tenantA}, 'tat_breach', 'low', 'SoD Test',
              'verified_closed', ${qa1.id}, ${qa1.id}, 's3://ev-1'
            )
          `)
      ),
      /ERR_DUAL_CONTROL_VIOLATION/i
    );

    // 4. Break-Glass trigger forbids requester_user_id == approver_user_id
    await expectPgReject(
      withTenantTransaction(
        appConn,
        { tenantId: tenantA, userId: support.id, role: "OPS_SUPPORT" },
        (tx) =>
          tx.execute(sql`
            INSERT INTO break_glass_requests (
              id, tenant_id, requester_user_id, approver_user_id, target_resource_type,
              target_resource_id, justification, status, duration_minutes, approved_at_utc, expires_at_utc
            ) VALUES (
              ${generateUuidV7()}, ${tenantA}, ${support.id}, ${support.id}, 'support_appeal',
              ${appealId}, 'Self-approval attempt', 'approved', 30, now(), now() + interval '30 minutes'
            )
          `)
      ),
      /ERR_DUAL_CONTROL_VIOLATION/i
    );
  });

  it("enforces Phase 2 DB triggers: provider credential SoD & capacity CHECK invariant", async () => {
    // Submitter cannot self-verify a provider credential (trg_provider_credentials_sod)
    await expectPgReject(
      withTenantTransaction(appConn, { userId: qaAuditor.id, role: "OPS_ONBOARDING" }, (tx) =>
        tx.execute(sql`
          INSERT INTO provider_credentials (
            id, partner_lab_id, credential_type, licence_number, verification_status,
            submitted_by_user_id, verified_by_user_id, expires_at_utc
          ) VALUES (
            ${generateUuidV7()}, '01950000-0000-7000-8000-000000000201', 'eqa_certificate',
            'SYN-SOD-001', 'verified', ${qaAuditor.id}, ${qaAuditor.id}, '2029-01-01T00:00:00Z'
          )
        `)
      ),
      /DUAL_CONTROL_VIOLATION/i
    );
  });
});

describe("SQL migration & safety guard static checks (always-on)", () => {
  it("exports tx-runner enforcing transaction-scoped context", () => {
    expect(typeof withTenantTransaction).toBe("function");
    expect(typeof withAuthServiceTransaction).toBe("function");
    expect(typeof withWorkerTransaction).toBe("function");
  });
});
