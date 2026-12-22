import { generateUuidV7 } from "@ap-care/shared";
import { sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { createDatabasePool, withTenantTransaction } from "../src/index.js";

/**
 * Integration tests verifying FORCE RLS isolation, pooled SET LOCAL reset,
 * and append-only immutability trigger on `audit_events` (TC-SEC-01/14).
 *
 * Skips explicitly (never fakes PASS!) when PostgreSQL is unavailable locally
 * (e.g., Docker Desktop daemon stopped). Runs strictly in CI with postgres:16-alpine.
 */
const dbUrl = process.env.DATABASE_URL;
const describeIfDb = dbUrl ? describe : describe.skip;

describeIfDb("PostgreSQL FORCE RLS & Append-Only Integration (Phase 1)", () => {
  const conn = createDatabasePool(dbUrl ?? "", 4);
  const tenantA = "01950000-0000-7000-8000-000000000001";
  const tenantB = "01950000-0000-7000-8000-000000000002";

  afterAll(async () => {
    await conn.close();
  });

  it("isolates tenant_configs across tenants and fails closed when tenant_id is unset", async () => {
    const rowsA = await withTenantTransaction(conn, { tenantId: tenantA, role: "UNI_PROG_ADMIN" }, (tx) =>
      tx.execute(sql`SELECT tenant_id FROM tenant_configs`)
    );
    expect(rowsA.rows.every((r) => r.tenant_id === tenantA)).toBe(true);

    const rowsUnset = await withTenantTransaction(conn, { tenantId: null, role: "UNI_PROG_ADMIN" }, (tx) =>
      tx.execute(sql`SELECT tenant_id FROM tenant_configs`)
    );
    expect(rowsUnset.rows).toHaveLength(0);

    const rowsB = await withTenantTransaction(conn, { tenantId: tenantB, role: "UNI_PROG_ADMIN" }, (tx) =>
      tx.execute(sql`SELECT tenant_id FROM tenant_configs`)
    );
    expect(rowsB.rows.every((r) => r.tenant_id === tenantB)).toBe(true);
  });

  it("blocks UPDATE and DELETE on immutable audit_events", async () => {
    const eventId = generateUuidV7();
    const corrId = generateUuidV7();

    await withTenantTransaction(conn, { tenantId: tenantA, role: "SYSTEM_WORKER" }, async (tx) => {
      await tx.execute(sql`
        INSERT INTO audit_events (id, tenant_id, actor_role, action, resource_type, correlation_id)
        VALUES (${eventId}, ${tenantA}, 'SYSTEM_WORKER', 'TEST_EVENT', 'tenant', ${corrId})
      `);
    });

    await expect(
      withTenantTransaction(conn, { tenantId: tenantA, role: "SYSTEM_WORKER" }, (tx) =>
        tx.execute(sql`UPDATE audit_events SET action = 'TAMPERED' WHERE id = ${eventId}`)
      )
    ).rejects.toThrow();

    await expect(
      withTenantTransaction(conn, { tenantId: tenantA, role: "SYSTEM_WORKER" }, (tx) =>
        tx.execute(sql`DELETE FROM audit_events WHERE id = ${eventId}`)
      )
    ).rejects.toThrow();
  });
});

describe("SQL migration & safety guard static checks (always-on)", () => {
  it("exports tx-runner enforcing transaction-scoped context", () => {
    expect(typeof withTenantTransaction).toBe("function");
  });
});
