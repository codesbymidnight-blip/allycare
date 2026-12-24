/**
 * AP Care — Phase 6 Live 10,000-Student Scale Benchmark & EXPLAIN ANALYZE Collector
 * Runs strictly against synthetic local/staging databases (ZERO real student data).
 * Outputs structured JSON metrics for the Load Test Report.
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const requireFromDb = createRequire(new URL("../../packages/db/package.json", import.meta.url));
const { Pool } = requireFromDb("pg");

const appUrl = process.env.DATABASE_URL;
const migUrl = process.env.DATABASE_MIGRATOR_URL;
const outJson = process.env.BENCHMARK_OUT_JSON;

if (!appUrl || !migUrl) {
  console.error("ERROR: DATABASE_URL and DATABASE_MIGRATOR_URL are required.");
  process.exit(1);
}

const TENANT_A = "01950000-0000-7000-8000-000000000001";
const TENANT_B = "01950000-0000-7000-8000-000000000002";

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Number((sorted[Math.max(0, idx)] ?? 0).toFixed(2));
}

async function runExplain(client, label, sqlText, params = []) {
  const res = await client.query(`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ${sqlText}`, params);
  const plan = res.rows[0]["QUERY PLAN"][0];
  return {
    label,
    executionTimeMs: Number(plan["Execution Time"].toFixed(3)),
    planningTimeMs: Number(plan["Planning Time"].toFixed(3)),
    nodeType: plan.Plan["Node Type"]
  };
}

async function main() {
  const appPool = new Pool({ connectionString: appUrl, max: 16 });
  const migPool = new Pool({ connectionString: migUrl, max: 2 });

  try {
    // 1. Verify exact 10k load seed counts (even ally_migrator is subject to FORCE RLS -> set tx-local tenant context!)
    const countForTenant = async (tid, prefix) => {
      const c = await migPool.connect();
      try {
        await c.query("BEGIN");
        await c.query("SELECT set_config('app.current_tenant_id', $1, true)", [tid]);
        await c.query("SELECT set_config('app.current_role', 'SYSTEM_WORKER', true)");
        const r = await c.query(
          `SELECT count(*)::int AS cnt FROM students WHERE institutional_ref LIKE $1`,
          [`${prefix}%`]
        );
        await c.query("COMMIT");
        return Number(r.rows[0].cnt);
      } finally {
        c.release();
      }
    };
    const loadA = await countForTenant(TENANT_A, "LOAD-A-");
    const loadB = await countForTenant(TENANT_B, "LOAD-B-");
    const counts = { load_a: loadA, load_b: loadB, total_students: loadA + loadB };
    if (counts.load_a < 8000 || counts.load_b < 2000) {
      throw new Error(`Expected >= 10,000 load students (8k A / 2k B), got ${JSON.stringify(counts)}`);
    }

    // 2. Capture EXPLAIN (ANALYZE, BUFFERS) under forced RLS (ally_app_rw)
    const expClient = await appPool.connect();
    let explains = [];
    try {
      await expClient.query("BEGIN");
      await expClient.query("SELECT set_config('app.current_tenant_id', $1, true)", [TENANT_A]);
      await expClient.query("SELECT set_config('app.current_role', 'UNI_PROG_ADMIN', true)");

      explains.push(
        await runExplain(
          expClient,
          "Cohort Eligibility Aggregate (TEN-SYN-A, 8,000 rows)",
          "SELECT eligibility_status, count(*)::int FROM students GROUP BY eligibility_status"
        )
      );
      explains.push(
        await runExplain(
          expClient,
          "Indexed Institutional Ref Lookup (TEN-SYN-A)",
          "SELECT id, eligibility_status FROM students WHERE tenant_id = $1 AND institutional_ref = $2",
          [TENANT_A, "LOAD-A-04500"]
        )
      );
      await expClient.query("SELECT set_config('app.current_role', 'QA_AUDITOR', true)");
      explains.push(
        await runExplain(
          expClient,
          "Audit Events Latest Page (QA_AUDITOR)",
          "SELECT id, action, recorded_at_utc FROM audit_events ORDER BY recorded_at_utc DESC, id DESC LIMIT 25"
        )
      );
      await expClient.query("COMMIT");
    } finally {
      expClient.release();
    }

    // 3. TC-PERF-04 / 07: 50 concurrent mixed-tenant pooled RLS aggregate queries (verify ZERO cross-tenant leak!)
    const latencies = [];
    let crossTenantLeaks = 0;
    const tasks = [];
    for (let i = 0; i < 50; i++) {
      const targetTenant = i % 2 === 0 ? TENANT_A : TENANT_B;
      const expectedPrefix = i % 2 === 0 ? "LOAD-A-" : "LOAD-B-";
      const wrongPrefix = i % 2 === 0 ? "LOAD-B-" : "LOAD-A-";
      tasks.push(
        (async () => {
          const t0 = performance.now();
          const c = await appPool.connect();
          try {
            await c.query("BEGIN");
            await c.query("SELECT set_config('app.current_tenant_id', $1, true)", [targetTenant]);
            await c.query("SELECT set_config('app.current_role', 'UNI_PROG_ADMIN', true)");
            const r = await c.query(
              `SELECT
                 count(*) FILTER (WHERE institutional_ref LIKE $1)::int AS own_rows,
                 count(*) FILTER (WHERE institutional_ref LIKE $2)::int AS wrong_rows
               FROM students`,
              [`${expectedPrefix}%`, `${wrongPrefix}%`]
            );
            await c.query("COMMIT");
            if (Number(r.rows[0].wrong_rows) > 0 || Number(r.rows[0].own_rows) === 0) {
              crossTenantLeaks += 1;
            }
          } finally {
            c.release();
          }
          latencies.push(performance.now() - t0);
        })()
      );
    }
    await Promise.all(tasks);

    // 4. Ledger 0-kobo balance invariant check (under tx-local tenant context)
    const ledClient = await migPool.connect();
    let ledgerRes;
    try {
      await ledClient.query("BEGIN");
      await ledClient.query("SELECT set_config('app.current_tenant_id', $1, true)", [TENANT_A]);
      await ledClient.query("SELECT set_config('app.current_role', 'SYSTEM_WORKER', true)");
      ledgerRes = await ledClient.query(`
        SELECT
          count(*)::int AS total_entries,
          COALESCE(SUM(CASE WHEN entry_side = 'DEBIT' THEN amount_kobo ELSE -amount_kobo END), 0)::bigint AS variance_kobo
        FROM ledger_entries
      `);
      await ledClient.query("COMMIT");
    } finally {
      ledClient.release();
    }

    const report = {
      executedAtUtc: new Date().toISOString(),
      environment: "local-docker-pg16-synthetic",
      datasetCounts: counts,
      explains,
      concurrentMixedTenantProbe: {
        totalQueries: 50,
        p50Ms: percentile(latencies, 50),
        p95Ms: percentile(latencies, 95),
        p99Ms: percentile(latencies, 99),
        crossTenantLeaks
      },
      ledgerBalanceInvariant: {
        totalEntries: Number(ledgerRes.rows[0].total_entries),
        varianceKobo: Number(ledgerRes.rows[0].variance_kobo)
      }
    };

    if (outJson) {
      writeFileSync(outJson, JSON.stringify(report, null, 2), "utf8");
    }
    console.log(JSON.stringify(report, null, 2));

    if (crossTenantLeaks > 0) {
      console.error(`HARD FAIL: ${crossTenantLeaks} cross-tenant leaks detected under load!`);
      process.exit(1);
    }
    if (report.ledgerBalanceInvariant.varianceKobo !== 0) {
      console.error(`HARD FAIL: ledger variance = ${report.ledgerBalanceInvariant.varianceKobo} kobo!`);
      process.exit(1);
    }
  } finally {
    await Promise.all([appPool.end(), migPool.end()]);
  }
}

main().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exit(1);
});
