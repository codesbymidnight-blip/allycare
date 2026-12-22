import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { assertSyntheticOnlyEnvironment, generateUuidV7, type RoleCode } from "@ap-care/shared";
import { hash } from "@node-rs/argon2";
import { Pool, type PoolClient } from "pg";

/**
 * 100% SYNTHETIC FIXTURE CONSTANTS (WNT-006).
 * Only `.invalid` domains and fabricated codes (`TEN-SYN-*`, `LAB-SYN-*`).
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

export const SYNTHETIC_LABS = {
  PRIMARY: {
    id: "01950000-0000-7000-8000-000000000201",
    code: "LAB-SYN-PRI",
    legalName: "Synthetic Alpha Diagnostics Ltd",
    displayName: "Alpha Primary Lab (Synthetic)",
    locationId: "01950000-0000-7000-8000-000000000211",
    locationCode: "LOC-SYN-PRI-1",
    locationName: "Alpha Main Collection Centre (Synthetic)",
    supportsPrimary: true,
    supportsConfirmatory: false
  },
  CONFIRMATORY: {
    id: "01950000-0000-7000-8000-000000000202",
    code: "LAB-SYN-CONF",
    legalName: "Synthetic Beta Reference Toxicology Ltd",
    displayName: "Beta Confirmatory Reference Lab (Synthetic)",
    locationId: "01950000-0000-7000-8000-000000000212",
    locationCode: "LOC-SYN-CONF-1",
    locationName: "Beta Reference GC-MS Hub (Synthetic)",
    supportsPrimary: false,
    supportsConfirmatory: true
  },
  EXPIRED: {
    id: "01950000-0000-7000-8000-000000000203",
    code: "LAB-SYN-EXP",
    legalName: "Synthetic Expired Lab Ltd",
    displayName: "Expired Credential Lab (Synthetic)",
    locationId: "01950000-0000-7000-8000-000000000213",
    locationCode: "LOC-SYN-EXP-1",
    locationName: "Expired Branch (Synthetic)",
    supportsPrimary: true,
    supportsConfirmatory: false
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
  readonly providerLabId?: string | null;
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
  },
  {
    id: "01950000-0000-7000-8000-000000000108",
    email: "syn.lab.reception@example.invalid",
    displayName: "Synthetic Lab Reception Primary",
    role: "LAB_RECEPTION",
    tenantId: SYNTHETIC_TENANTS.A.id,
    providerLabId: SYNTHETIC_LABS.PRIMARY.id,
    mfaEnabled: false
  },
  {
    id: "01950000-0000-7000-8000-000000000109",
    email: "syn.lab.director@example.invalid",
    displayName: "Synthetic Lab Director Primary",
    role: "LAB_DIRECTOR_AUTH",
    tenantId: SYNTHETIC_TENANTS.A.id,
    providerLabId: SYNTHETIC_LABS.PRIMARY.id,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000110",
    email: "syn.lab.other@example.invalid",
    displayName: "Synthetic Lab Director Confirmatory",
    role: "LAB_DIRECTOR_AUTH",
    tenantId: SYNTHETIC_TENANTS.A.id,
    providerLabId: SYNTHETIC_LABS.CONFIRMATORY.id,
    mfaEnabled: true
  },
  // Phase 3 synthetic clinical roles (MLS dual-control + confirmatory MLS + Uni clinical viewer)
  {
    id: "01950000-0000-7000-8000-000000000111",
    email: "syn.lab.mls1@example.invalid",
    displayName: "Synthetic Lab Scientist One Primary",
    role: "LAB_SCIENTIST_MLS",
    tenantId: SYNTHETIC_TENANTS.A.id,
    providerLabId: SYNTHETIC_LABS.PRIMARY.id,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000112",
    email: "syn.lab.mls2@example.invalid",
    displayName: "Synthetic Lab Scientist Two Primary",
    role: "LAB_SCIENTIST_MLS",
    tenantId: SYNTHETIC_TENANTS.A.id,
    providerLabId: SYNTHETIC_LABS.PRIMARY.id,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000113",
    email: "syn.lab.conf.mls@example.invalid",
    displayName: "Synthetic Lab Scientist Confirmatory",
    role: "LAB_SCIENTIST_MLS",
    tenantId: SYNTHETIC_TENANTS.A.id,
    providerLabId: SYNTHETIC_LABS.CONFIRMATORY.id,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000114",
    email: "syn.uni.clinical@example.invalid",
    displayName: "Synthetic University Clinical Viewer",
    role: "UNI_CLINICAL_AUTH_VIEWER",
    tenantId: SYNTHETIC_TENANTS.A.id,
    mfaEnabled: true
  },
  // Phase 4 synthetic finance roles (Maker/Checker OPS_FINANCE + read-only UNI_FINANCE_OBSERVER)
  {
    id: "01950000-0000-7000-8000-000000000115",
    email: "syn.ops.fin1@example.invalid",
    displayName: "Synthetic Ops Finance Maker",
    role: "OPS_FINANCE",
    tenantId: SYNTHETIC_TENANTS.A.id,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000116",
    email: "syn.ops.fin2@example.invalid",
    displayName: "Synthetic Ops Finance Checker",
    role: "OPS_FINANCE",
    tenantId: SYNTHETIC_TENANTS.A.id,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000117",
    email: "syn.uni.finance@example.invalid",
    displayName: "Synthetic University Finance Observer",
    role: "UNI_FINANCE_OBSERVER",
    tenantId: SYNTHETIC_TENANTS.A.id,
    mfaEnabled: true
  },
  // Phase 5 synthetic roles (QA verifier for CAPA/Break-Glass SoD + Ops Support desk)
  {
    id: "01950000-0000-7000-8000-000000000118",
    email: "syn.qa.verifier@example.invalid",
    displayName: "Synthetic QA Verifier",
    role: "QA_AUDITOR",
    tenantId: null,
    mfaEnabled: true
  },
  {
    id: "01950000-0000-7000-8000-000000000119",
    email: "syn.ops.support@example.invalid",
    displayName: "Synthetic Ops Support Agent",
    role: "OPS_SUPPORT",
    tenantId: SYNTHETIC_TENANTS.A.id,
    mfaEnabled: true
  }
];

async function withSeedTx(
  pool: Pool,
  ctx: { tenantId?: string | null; role: RoleCode; userId?: string | null; labId?: string | null },
  fn: (client: PoolClient) => Promise<void>
): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [ctx.tenantId ?? ""]);
    await client.query("SELECT set_config('app.current_user_id', $1, true)", [ctx.userId ?? ""]);
    await client.query("SELECT set_config('app.current_role', $1, true)", [ctx.role]);
    await client.query("SELECT set_config('app.current_lab_id', $1, true)", [ctx.labId ?? ""]);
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
  labs: number;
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

    // 3. Seed synthetic users & memberships inside SYSTEM_WORKER bootstrap tx.
    for (const u of SYNTHETIC_USERS) {
      await withSeedTx(
        pool,
        { tenantId: u.tenantId, role: "SYSTEM_WORKER", userId: BOOTSTRAP_ACTOR_ID, labId: u.providerLabId ?? null },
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
            `INSERT INTO tenant_memberships (id, user_id, tenant_id, provider_lab_id, role_code, status)
             VALUES ($1, $2, $3, $4, $5, 'active')
             ON CONFLICT (user_id, tenant_id, role_code) DO NOTHING;`,
            [generateUuidV7(), u.id, u.tenantId, u.providerLabId ?? null, u.role]
          );
        }
      );
    }

    // Also grant synthetic OPS_ONBOARDING, OPS_SUPER_ADMIN, QA_AUDITOR, and QA_VERIFIER explicit tenant-scoped
    // assignments for TEN-SYN-A so multi-role context-switching into an institution tenant can be exercised cleanly.
    for (const [uid, role] of [
      ["01950000-0000-7000-8000-000000000106", "OPS_ONBOARDING"],
      ["01950000-0000-7000-8000-000000000105", "OPS_SUPER_ADMIN"],
      ["01950000-0000-7000-8000-000000000107", "QA_AUDITOR"],
      ["01950000-0000-7000-8000-000000000118", "QA_AUDITOR"]
    ] as const) {
      await withSeedTx(
        pool,
        { tenantId: SYNTHETIC_TENANTS.A.id, role: "SYSTEM_WORKER", userId: BOOTSTRAP_ACTOR_ID },
        async (c) => {
          await c.query(
            `INSERT INTO tenant_memberships (id, user_id, tenant_id, role_code, status)
             VALUES ($1, $2, $3, $4, 'active')
             ON CONFLICT (user_id, tenant_id, role_code) DO NOTHING;`,
            [generateUuidV7(), uid, SYNTHETIC_TENANTS.A.id, role]
          );
        }
      );
    }

    // 4. Seed synthetic partner laboratories, locations & credentials (M05 — guarded if 0004 applied).
    const labTableCheck = await pool.query(`SELECT to_regclass('public.partner_labs') AS tbl`);
    if (labTableCheck.rows[0]?.tbl) {
      const submitterId = "01950000-0000-7000-8000-000000000106"; // OPS_ONBOARDING
      const verifierId = "01950000-0000-7000-8000-000000000107"; // QA_AUDITOR (distinct from submitter!)
      const futureExpiry = "2028-12-31T23:59:59Z";
      const pastExpiry = "2025-01-01T00:00:00Z";

      await withSeedTx(pool, { role: "SYSTEM_WORKER", userId: BOOTSTRAP_ACTOR_ID }, async (c) => {
        for (const lab of [SYNTHETIC_LABS.PRIMARY, SYNTHETIC_LABS.CONFIRMATORY, SYNTHETIC_LABS.EXPIRED]) {
          await c.query(
            `INSERT INTO partner_labs (id, code, legal_name, display_name, status, supports_primary, supports_confirmatory, is_synthetic)
             VALUES ($1, $2, $3, $4, 'active', $5, $6, true)
             ON CONFLICT (code) DO NOTHING;`,
            [lab.id, lab.code, lab.legalName, lab.displayName, lab.supportsPrimary, lab.supportsConfirmatory]
          );
          await c.query(
            `INSERT INTO lab_locations (id, partner_lab_id, code, name, address_line, state_code, status)
             VALUES ($1, $2, $3, $4, '1 Synthetic Way (Test Fixture)', 'FC', 'active')
             ON CONFLICT (code) DO NOTHING;`,
            [lab.locationId, lab.id, lab.locationCode, lab.locationName]
          );
        }

        // Non-expired verified credentials for PRIMARY & CONFIRMATORY; expired credential for EXPIRED lab.
        const creds: Array<[string, string, string, string, string, string]> = [
          ["01950000-0000-7000-8000-000000000221", SYNTHETIC_LABS.PRIMARY.id, "mlscn_facility_licence", "SYN-MLSCN-PRI-001", "verified", futureExpiry],
          ["01950000-0000-7000-8000-000000000222", SYNTHETIC_LABS.CONFIRMATORY.id, "mlscn_facility_licence", "SYN-MLSCN-CONF-001", "verified", futureExpiry],
          ["01950000-0000-7000-8000-000000000223", SYNTHETIC_LABS.CONFIRMATORY.id, "confirmatory_method_accreditation", "SYN-ISO-GCMS-001", "verified", futureExpiry],
          ["01950000-0000-7000-8000-000000000224", SYNTHETIC_LABS.EXPIRED.id, "mlscn_facility_licence", "SYN-MLSCN-EXP-001", "verified", pastExpiry]
        ];
        for (const [id, labId, cType, licNo, status, exp] of creds) {
          await c.query(
            `INSERT INTO provider_credentials (id, partner_lab_id, credential_type, licence_number, verification_status, submitted_by_user_id, verified_by_user_id, verified_at_utc, expires_at_utc)
             VALUES ($1, $2, $3, $4, $5, $6, $7, now(), $8)
             ON CONFLICT (id) DO NOTHING;`,
            [id, labId, cType, licNo, status, submitterId, verifierId, exp]
          );
        }
      });
    }

    // 5. Seed privacy-safe notification templates & sample student notifications (M10 — guarded if 0007 applied).
    const notifTemplateCheck = await pool.query(`SELECT to_regclass('public.notification_templates') AS tbl`);
    if (notifTemplateCheck.rows[0]?.tbl) {
      await withSeedTx(pool, { role: "SYSTEM_WORKER", userId: BOOTSTRAP_ACTOR_ID }, async (c) => {
        const templates: Array<[string, string, string, string, string, string]> = [
          [
            "01950000-0000-7000-8000-000000000501",
            "RESULT_READY_IN_APP",
            "in_app",
            "result_ready",
            "Your AP Care update is ready",
            "Your AP Care programme status has been updated. Sign in to view details securely."
          ],
          [
            "01950000-0000-7000-8000-000000000502",
            "APPOINTMENT_REMINDER_SMS",
            "sms",
            "appointment",
            "Appointment reminder",
            "AP Care reminder: please check your portal for your upcoming programme appointment window."
          ],
          [
            "01950000-0000-7000-8000-000000000503",
            "PAYMENT_CONFIRMED_EMAIL",
            "email",
            "payment",
            "Payment confirmation",
            "Your AP Care payment transaction has been confirmed. Sign in to view your receipt."
          ]
        ];
        for (const [id, code, channel, category, subject, body] of templates) {
          await c.query(
            `INSERT INTO notification_templates (id, template_code, version, channel, category, subject_template, body_template, status, created_by_user_id)
             VALUES ($1, $2, 1, $3, $4, $5, $6, 'active', $7)
             ON CONFLICT (template_code, version) DO NOTHING;`,
            [id, code, channel, category, subject, body, "01950000-0000-7000-8000-000000000105"]
          );
        }
      });

      for (const [nid, tid, uid] of [
        ["01950000-0000-7000-8000-000000000511", SYNTHETIC_TENANTS.A.id, "01950000-0000-7000-8000-000000000101"],
        ["01950000-0000-7000-8000-000000000512", SYNTHETIC_TENANTS.B.id, "01950000-0000-7000-8000-000000000102"]
      ] as const) {
        await withSeedTx(pool, { tenantId: tid, role: "SYSTEM_WORKER", userId: BOOTSTRAP_ACTOR_ID }, async (c) => {
          await c.query(
            `INSERT INTO notifications (id, tenant_id, recipient_user_id, template_id, channel, category, subject, body, status, sent_at_utc)
             VALUES ($1, $2, $3, '01950000-0000-7000-8000-000000000501', 'in_app', 'result_ready', 'Your AP Care update is ready', 'Your AP Care programme update is ready. Sign in to view.', 'delivered', now())
             ON CONFLICT (id) DO NOTHING;`,
            [nid, tid, uid]
          );
        });
      }
    }

    return { tenants: 2, users: SYNTHETIC_USERS.length, labs: 3 };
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
        `Seeded synthetic fixtures cleanly (${summary.tenants} tenants, ${summary.users} synthetic users, ${summary.labs} synthetic partner labs; TEN-SYN-A & TEN-SYN-B).`
      );
    })
    .catch((err: unknown) => {
      console.error("Synthetic seed failed:", err);
      process.exit(1);
    });
}
