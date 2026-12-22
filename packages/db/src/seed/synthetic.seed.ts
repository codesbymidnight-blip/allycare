import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { assertSyntheticOnlyEnvironment, generateUuidV7, type RoleCode } from "@ap-care/shared";
import { hash } from "@node-rs/argon2";
import { Pool, type PoolClient } from "pg";

/**
 * 100% SYNTHETIC FIXTURE CONSTANTS (WNT-006).
 * Only `.invalid` domains and fabricated tenant codes (`TEN-SYN-A`, `TEN-SYN-B`).
 * NEVER real student data or production credentials.
 */
export const SYNTHETIC_TENANTS = {
  A: {
    id: "01950000-0000-7000-8000-000000000001",
    code: "TEN-SYN-A",
    displayName: "Synthetic Federal University Alpha",
    institutionType: "university",
    campusCode: "MAIN-SYN-A",
    campusName: "Alpha Main Campus (Synthetic)"
  },
  B: {
    id: "01950000-0000-7000-8000-000000000002",
    code: "TEN-SYN-B",
    displayName: "Synthetic State Polytechnic Beta",
    institutionType: "polytechnic",
    campusCode: "MAIN-SYN-B",
    campusName: "Beta Main Campus (Synthetic)"
  }
} as const;

export const SYNTHETIC_SEED_PASSWORD = "SyntheticPassphrase!2026";
export const SYNTHETIC_TOTP_SECRET = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
const BOOTSTRAP_ACTOR_ID = "01950000-0000-7000-8000-000000000090";

export interface SyntheticUserFixture {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: RoleCode;
  readonly tenantId: string | null;
  readonly mfaEnabled: boolean;
}

export const SYNTHETIC_USERS: readonly SyntheticUserFixture[] = [
  {
    id: "01950000-0000-7000-8000-000000000101",
    email: "syn.student.a@example.invalid",
    displayName: "Synthetic Student Alpha",
    role: "STUDENT",
    tenantId: SYNTHETIC_TENANTS.A.id,
    mfaEnabled: false
  },
  {
    id: "01950000-0000-7000-8000-000000000102",
    email: "syn.student.b@example.invalid",
    displayName: "Synthetic Student Beta",
    role: "STUDENT",
    tenantId: SYNTHETIC_TENANTS.B.id,
    mfaEnabled: false
  },
  {
    id: "01950000-0000-7000-8000-000000000103",
    email: "syn.admin.a@example.invalid",
    displayName: "Synthetic Programme Admin Alpha",
    role: "UNI_PROG_ADMIN",
    tenantId: SYNTHETIC_TENANTS.A.id,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000104",
    email: "syn.admin.b@example.invalid",
    displayName: "Synthetic Programme Admin Beta",
    role: "UNI_PROG_ADMIN",
    tenantId: SYNTHETIC_TENANTS.B.id,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000105",
    email: "syn.ops.admin@example.invalid",
    displayName: "Synthetic Ops Super Admin",
    role: "OPS_SUPER_ADMIN",
    tenantId: null,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000106",
    email: "syn.ops.onboard@example.invalid",
    displayName: "Synthetic Ops Onboarding",
    role: "OPS_ONBOARDING",
    tenantId: null,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000107",
    email: "syn.qa.auditor@example.invalid",
    displayName: "Synthetic QA Auditor",
    role: "QA_AUDITOR",
    tenantId: null,
    mfaEnabled: true
  }
];

async function withSeedTx(
  pool: Pool,
  ctx: { tenantId?: string | null; role: RoleCode; userId?: string | null },
  fn: (client: PoolClient) => Promise<void>
): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [ctx.tenantId ?? ""]);
    await client.query("SELECT set_config('app.current_user_id', $1, true)", [ctx.userId ?? ""]);
    await client.query("SELECT set_config('app.current_role', $1, true)", [ctx.role]);
    await fn(client);
    await client.query("COMMIT");
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // ignore rollback secondary failure
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function seedSyntheticFixtures(migratorUrl: string): Promise<{
  tenants: number;
  users: number;
}> {
  assertSyntheticOnlyEnvironment(
    process.env.APP_ENV ?? "development",
    process.env.NODE_ENV ?? "development"
  );

  const passwordHash = await hash(SYNTHETIC_SEED_PASSWORD, {
    algorithm: 2,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1
  });

  const pool = new Pool({ connectionString: migratorUrl, max: 1 });
  try {
    // 1. Seed global root tenants inside transaction-scoped OPS_ONBOARDING context.
    await withSeedTx(pool, { role: "OPS_ONBOARDING", userId: BOOTSTRAP_ACTOR_ID }, async (c) => {
      await c.query(
        `INSERT INTO tenants (id, code, display_name, institution_type, status, is_synthetic)
         VALUES
           ($1, $2, $3, $4, 'active', true),
           ($5, $6, $7, $8, 'active', true)
         ON CONFLICT (code) DO NOTHING;`,
        [
          SYNTHETIC_TENANTS.A.id,
          SYNTHETIC_TENANTS.A.code,
          SYNTHETIC_TENANTS.A.displayName,
          SYNTHETIC_TENANTS.A.institutionType,
          SYNTHETIC_TENANTS.B.id,
          SYNTHETIC_TENANTS.B.code,
          SYNTHETIC_TENANTS.B.displayName,
          SYNTHETIC_TENANTS.B.institutionType
        ]
      );
    });

    // 2. Seed each tenant's scoped config & org unit strictly under transaction-local tenant_id.
    for (const tenant of [SYNTHETIC_TENANTS.A, SYNTHETIC_TENANTS.B]) {
      await withSeedTx(
        pool,
        { tenantId: tenant.id, role: "OPS_ONBOARDING", userId: BOOTSTRAP_ACTOR_ID },
        async (c) => {
          await c.query(
            `INSERT INTO tenant_configs (id, tenant_id, version_number, suppression_floor_k, status)
             VALUES ($1, $2, 1, 5, 'active')
             ON CONFLICT (tenant_id, version_number) DO NOTHING;`,
            [generateUuidV7(), tenant.id]
          );
          await c.query(
            `INSERT INTO institution_org_units (id, tenant_id, unit_type, code, name, status)
             VALUES ($1, $2, 'campus', $3, $4, 'active')
             ON CONFLICT (tenant_id, code) DO NOTHING;`,
            [generateUuidV7(), tenant.id, tenant.campusCode, tenant.campusName]
          );
        }
      );
    }

    // 3. Seed synthetic users & memberships inside SYSTEM_WORKER bootstrap tx (distinct actor ID).
    for (const u of SYNTHETIC_USERS) {
      await withSeedTx(
        pool,
        { tenantId: u.tenantId, role: "SYSTEM_WORKER", userId: BOOTSTRAP_ACTOR_ID },
        async (c) => {
          await c.query(
            `INSERT INTO users (id, email_normalized, password_hash, display_name, status, mfa_enabled, mfa_secret_ref, is_synthetic)
             VALUES ($1, $2, $3, $4, 'active', $5, $6, true)
             ON CONFLICT (email_normalized) DO NOTHING;`,
            [
              u.id,
              u.email,
              passwordHash,
              u.displayName,
              u.mfaEnabled,
              u.mfaEnabled ? `synthetic:${SYNTHETIC_TOTP_SECRET}` : null
            ]
          );

          await c.query(
            `INSERT INTO tenant_memberships (id, user_id, tenant_id, role_code, status)
             VALUES ($1, $2, $3, $4, 'active')
             ON CONFLICT (user_id, tenant_id, role_code) DO NOTHING;`,
            [generateUuidV7(), u.id, u.tenantId, u.role]
          );
        }
      );
    }

    return { tenants: 2, users: SYNTHETIC_USERS.length };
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
    console.error("ERROR: DATABASE_MIGRATOR_URL is required for synthetic seeding.");
    process.exit(1);
  }
  seedSyntheticFixtures(url)
    .then((summary) => {
      console.log(
        `Seeded synthetic fixtures cleanly (${summary.tenants} tenants, ${summary.users} synthetic users; TEN-SYN-A & TEN-SYN-B).`
      );
    })
    .catch((err: unknown) => {
      console.error("Synthetic seed failed:", err);
      process.exit(1);
    });
}
