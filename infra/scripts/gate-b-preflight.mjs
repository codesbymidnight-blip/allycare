/**
 * AP Care — Executable Gate B Pre-Flight & Engineering Invariant Guard
 *
 * Modes:
 *   --mode=staging-audit    : Exits 0 if Engineering Gate A invariants PASS (prints Gate B NO-GO clearly).
 *   --mode=require-gate-b   : Exits 2 unless EVERY external Gate B sign-off reference is present!
 *
 * Zero real student data required; safe to run in CI, staging, and pre-cutover checks.
 */
import { createRequire } from "node:module";

const requireFromDb = createRequire(new URL("../../packages/db/package.json", import.meta.url));
const { Pool } = requireFromDb("pg");

const modeArg = process.argv.find((a) => a.startsWith("--mode=")) ?? "--mode=staging-audit";
const mode = modeArg.split("=")[1] ?? "staging-audit";

const migUrl = process.env.DATABASE_MIGRATOR_URL;
if (!migUrl) {
  console.error("ERROR: DATABASE_MIGRATOR_URL is required for gate-b-preflight.");
  process.exit(1);
}

const UNAPPROVED_FLAGS = [
  "INT_NDLEA_ENABLED",
  "INT_SIS_ENABLED",
  "INT_IDV_NIN_ENABLED",
  "INT_LIS_ENABLED"
];

const EXTERNAL_GATE_B_REFS = [
  { env: "GATE_B_LEGAL_SIGNOFF_REF", desc: "DEC-001/017/018/019/022 CAC, NDPA & DPIA legal sign-off" },
  { env: "GATE_B_CLINICAL_SIGNOFF_REF", desc: "DEC-021 Clinical/MLSCN SOP & lab partner sign-off" },
  { env: "GATE_B_PENTEST_REPORT_REF", desc: "DEC-024 Independent external pen-test (0 Critical/High)" },
  { env: "GATE_B_PILOT_MSA_REF", desc: "DEC-016 Signed non-punitive pilot institution MSA" }
];

async function main() {
  const pool = new Pool({ connectionString: migUrl, max: 1 });
  const engineeringFailures = [];

  try {
    // 1. All 4 DB roles must remain strictly NOBYPASSRLS / NOSUPERUSER / NOCREATEDB / NOCREATEROLE
    const rolesRes = await pool.query(`
      SELECT rolname, rolsuper, rolcreatedb, rolcreaterole, rolbypassrls
      FROM pg_roles
      WHERE rolname IN ('ally_migrator', 'ally_app_rw', 'ally_auth_svc', 'ally_worker')
      ORDER BY rolname
    `);
    if (rolesRes.rows.length !== 4) {
      engineeringFailures.push(`Expected 4 DB roles, found ${rolesRes.rows.length}`);
    }
    for (const r of rolesRes.rows) {
      if (r.rolsuper || r.rolcreatedb || r.rolcreaterole || r.rolbypassrls) {
        engineeringFailures.push(`Unsafe role privilege detected on ${r.rolname}`);
      }
    }

    // 2. Exact 44/44 operational tables must have ENABLE + FORCE ROW LEVEL SECURITY
    const rlsRes = await pool.query(`
      SELECT
        count(*)::int AS total_tables,
        count(*) FILTER (WHERE c.relrowsecurity = true AND c.relforcerowsecurity = true)::int AS force_rls_tables
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname <> 'schema_migrations'
    `);
    const totalTables = Number(rlsRes.rows[0]?.total_tables ?? 0);
    const forceRlsTables = Number(rlsRes.rows[0]?.force_rls_tables ?? 0);
    if (totalTables !== 44 || forceRlsTables !== 44) {
      engineeringFailures.push(`Expected 44/44 FORCE RLS tables, found ${forceRlsTables}/${totalTables}`);
    }

    // 3. Zero DELETE / TRUNCATE grants on runtime roles
    const badGrantsRes = await pool.query(`
      SELECT grantee, table_name, privilege_type
      FROM information_schema.role_table_grants
      WHERE table_schema = 'public'
        AND grantee IN ('ally_app_rw', 'ally_auth_svc', 'ally_worker')
        AND privilege_type IN ('DELETE', 'TRUNCATE')
    `);
    if (badGrantsRes.rows.length > 0) {
      engineeringFailures.push(
        `Disallowed DELETE/TRUNCATE grant(s) found: ${JSON.stringify(badGrantsRes.rows)}`
      );
    }

    // 4. Unapproved external/government integration flags must stay strictly false
    const enabledUnapproved = UNAPPROVED_FLAGS.filter(
      (key) => (process.env[key] ?? "false").toLowerCase() === "true"
    );
    if (enabledUnapproved.length > 0) {
      engineeringFailures.push(
        `Unapproved external integration flag(s) enabled: ${enabledUnapproved.join(", ")}`
      );
    }

    // 5. External Gate B non-engineering sign-offs
    const missingGateB = EXTERNAL_GATE_B_REFS.filter(
      (item) => !(process.env[item.env] && process.env[item.env].trim().length > 0)
    );

    const summary = {
      checkedAtUtc: new Date().toISOString(),
      mode,
      engineeringGateA: engineeringFailures.length === 0 ? "PASS" : "FAIL",
      engineeringChecks: {
        dbRolesCount: rolesRes.rows.length,
        forceRlsTables: `${forceRlsTables}/${totalTables}`,
        disallowedDeleteTruncateGrants: badGrantsRes.rows.length,
        enabledUnapprovedFlags: enabledUnapproved
      },
      engineeringFailures,
      gateBLivePilot: missingGateB.length === 0 && engineeringFailures.length === 0 ? "GO" : "NO-GO (BLOCKED)",
      missingExternalSignOffs: missingGateB
    };

    console.log(JSON.stringify(summary, null, 2));

    if (engineeringFailures.length > 0) {
      console.error("HARD FAIL: Engineering Gate A invariant failure(s) detected.");
      process.exit(1);
    }

    if (mode === "require-gate-b" && missingGateB.length > 0) {
      console.error(
        `GATE B BLOCKED (NO-GO): ${missingGateB.length} external sign-off reference(s) missing. Refusing live pilot cutover.`
      );
      process.exit(2);
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Gate B preflight failed:", err);
  process.exit(1);
});
