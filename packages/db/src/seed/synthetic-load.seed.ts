import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { assertSyntheticOnlyEnvironment } from "@ap-care/shared";
import { Pool } from "pg";
import { SYNTHETIC_TENANTS } from "./synthetic.seed.js";

/**
 * Deterministic 10,000-student synthetic load-test seeder (QA-008 §5 / TC-PERF-04).
 *   - TEN-SYN-A: 8,000 synthetic students (mixed eligible / pending / ineligible)
 *   - TEN-SYN-B: 2,000 synthetic students (cross-tenant isolation scale testing)
 *   - Strictly `.invalid` emails, deterministic UUIDv7-like IDs, ZERO real student data.
 */
function deterministicUuid(tenantPrefix: string, index: number): string {
  const hex = index.toString(16).padStart(12, "0");
  return `01960000-${tenantPrefix}-7000-8000-${hex}`;
}

export async function seedSyntheticLoadDataset(migratorUrl: string): Promise<{
  tenantA: number;
  tenantB: number;
  total: number;
  elapsedMs: number;
}> {
  assertSyntheticOnlyEnvironment(
    process.env.APP_ENV ?? "development",
    process.env.NODE_ENV ?? "development"
  );
  const start = Date.now();
  const verifierHash = createHash("sha256").update("SYNTHETIC_LOAD_VERIFIER_2026").digest("hex");
  const pool = new Pool({ connectionString: migratorUrl, max: 1 });

  async function seedTenant(
    tenantId: string,
    tenantPrefix: string,
    label: string,
    count: number
  ): Promise<number> {
    const ids: string[] = [];
    const refs: string[] = [];
    const hashes: string[] = [];
    const names: string[] = [];
    const emails: string[] = [];
    const statuses: string[] = [];

    for (let i = 1; i <= count; i++) {
      ids.push(deterministicUuid(tenantPrefix, i));
      refs.push(`LOAD-${label}-${String(i).padStart(5, "0")}`);
      hashes.push(verifierHash);
      names.push(`Synthetic Load Student ${label}-${i}`);
      emails.push(`syn.load.${label.toLowerCase()}.${i}@example.invalid`);
      // Include a small group (< 5) of ineligible records on Tenant B to exercise k-suppression at scale.
      if (label === "B" && i <= 3) {
        statuses.push("ineligible");
      } else if (i % 20 === 0) {
        statuses.push("ineligible");
      } else if (i % 5 === 0) {
        statuses.push("pending");
      } else {
        statuses.push("eligible");
      }
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [tenantId]);
      await client.query("SELECT set_config('app.current_role', 'SYSTEM_WORKER', true)");
      await client.query(
        `INSERT INTO students (
           id, tenant_id, user_id, institutional_ref, secondary_verifier_hash,
           display_name, email_normalized, eligibility_status, is_synthetic
         )
         SELECT
           u.id, $1::uuid, NULL, u.ref, u.hash, u.name, u.email, u.status, true
         FROM unnest($2::uuid[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[])
           AS u(id, ref, hash, name, email, status)
         ON CONFLICT (tenant_id, institutional_ref) DO NOTHING`,
        [tenantId, ids, refs, hashes, names, emails, statuses]
      );
      const cntRes = await client.query(
        `SELECT count(*)::int AS cnt FROM students WHERE institutional_ref LIKE $1`,
        [`LOAD-${label}-%`]
      );
      await client.query("COMMIT");
      return Number(cntRes.rows[0]?.cnt ?? 0);
    } catch (err) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  try {
    const a = await seedTenant(SYNTHETIC_TENANTS.A.id, "000a", "A", 8000);
    const b = await seedTenant(SYNTHETIC_TENANTS.B.id, "000b", "B", 2000);
    return { tenantA: a, tenantB: b, total: a + b, elapsedMs: Date.now() - start };
  } finally {
    await pool.end();
  }
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  const url = process.env.DATABASE_MIGRATOR_URL;
  if (!url) {
    console.error("ERROR: DATABASE_MIGRATOR_URL is required for synthetic load seeding.");
    process.exit(1);
  }
  seedSyntheticLoadDataset(url)
    .then((r) => {
      console.log(
        `Seeded 10k synthetic load dataset: TEN-SYN-A=${r.tenantA}, TEN-SYN-B=${r.tenantB}, total=${r.total} in ${r.elapsedMs}ms.`
      );
    })
    .catch((err: unknown) => {
      console.error("Synthetic load seed failed:", err);
      process.exit(1);
    });
}
