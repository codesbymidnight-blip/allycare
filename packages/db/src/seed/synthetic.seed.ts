import { assertSyntheticOnlyEnvironment, generateUuidV7 } from "@ap-care/shared";
import { Pool } from "pg";

/**
 * 100% SYNTHETIC FIXTURE SEEDER (WNT-006).
 * Uses ONLY `.invalid` domains and fabricated tenant codes (`TEN-SYN-A`, `TEN-SYN-B`).
 * Password hash placeholder uses clearly non-usable synthetic marker until M01 CLI enrolls dev password.
 */
export async function seedSyntheticFixtures(migratorUrl: string): Promise<void> {
  assertSyntheticOnlyEnvironment(
    process.env.APP_ENV ?? "development",
    process.env.NODE_ENV ?? "development"
  );

  const pool = new Pool({ connectionString: migratorUrl, max: 1 });
  try {
    const tenantAId = "01950000-0000-7000-8000-000000000001";
    const tenantBId = "01950000-0000-7000-8000-000000000002";

    await pool.query(
      `INSERT INTO tenants (id, code, display_name, institution_type, status, is_synthetic)
       VALUES
         ($1, 'TEN-SYN-A', 'Synthetic Federal University Alpha', 'university', 'active', true),
         ($2, 'TEN-SYN-B', 'Synthetic State Polytechnic Beta', 'polytechnic', 'active', true)
       ON CONFLICT (code) DO NOTHING;`,
      [tenantAId, tenantBId]
    );

    await pool.query(
      `INSERT INTO tenant_configs (id, tenant_id, version_number, suppression_floor_k, status)
       VALUES
         ($1, $2, 1, 5, 'active'),
         ($3, $4, 1, 5, 'active')
       ON CONFLICT (tenant_id, version_number) DO NOTHING;`,
      [generateUuidV7(), tenantAId, generateUuidV7(), tenantBId]
    );

    await pool.query(
      `INSERT INTO institution_org_units (id, tenant_id, unit_type, code, name, status)
       VALUES
         ($1, $2, 'campus', 'MAIN-SYN-A', 'Alpha Main Campus (Synthetic)', 'active'),
         ($3, $4, 'campus', 'MAIN-SYN-B', 'Beta Main Campus (Synthetic)', 'active')
       ON CONFLICT (tenant_id, code) DO NOTHING;`,
      [generateUuidV7(), tenantAId, generateUuidV7(), tenantBId]
    );
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.env.DATABASE_MIGRATOR_URL;
  if (!url) {
    console.error("DATABASE_MIGRATOR_URL is required for synthetic seeding.");
    process.exit(1);
  }
  seedSyntheticFixtures(url)
    .then(() => console.log("Seeded synthetic fixtures TEN-SYN-A and TEN-SYN-B."))
    .catch((err: unknown) => {
      console.error("Synthetic seed failed:", err);
      process.exit(1);
    });
}
