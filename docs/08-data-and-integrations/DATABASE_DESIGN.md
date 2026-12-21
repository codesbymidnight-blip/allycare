# Ally Care — PostgreSQL Database Design Specification

| Field | Value |
|---|---|
| **Document ID** | `DAT-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Architecture & Data Engineering Lead |
| **Source References** | `SRC-001` (Sections 3, 5–12, 14, 16) |
| **Dependencies** | [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`../04-user-experience/WORKFLOW_SPECIFICATIONS.md`](../04-user-experience/WORKFLOW_SPECIFICATIONS.md), [`../02-business-strategy/REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md) |

> **Documentation-Only Notice:** All DDL-style snippets below are **conceptual PostgreSQL blueprint patterns inside Markdown fences** intended for engineering review prior to implementation (`NFR-018`). No executable migration scripts, database credentials, or live schemas are created at this documentation stage. All data examples are strictly **SYNTHETIC**.

---

## 1. Architecture Goals & Core Database Principles

Ally Care runs on a **single shared PostgreSQL cluster** (version 16+ `PROPOSED`) backing a **modular monolith** with strict logical multi-tenancy (`FR-006`, `NFR-001`, `NFR-018`). Database design enforces clinical safety, financial accuracy, and privacy-by-design **at the storage engine layer**, so even an application-layer bug cannot corrupt clinical history, overbook slots, leak cross-tenant data, or unbalance the financial ledger.

| Principle | Architectural Rule | Enforced Mechanism | Requirement Link |
|---|---|---|---|
| **Strict Tenant Isolation** | Every tenant-owned record carries mandatory non-null `tenant_id` plus composite `(tenant_id, id)` foreign keys and PostgreSQL Row-Level Security (RLS). | Composite FKs + `ENABLE/FORCE ROW LEVEL SECURITY` + connection-scoped `SET LOCAL` | `FR-006`, `NFR-001` |
| **Non-Guessable Primary Keys** | Time-sortable **UUIDv7** primary keys (`uuid` column type, generated application-side or DB extension) prevent enumeration/IDOR guessing and preserve B-tree insert locality. | `uuid PRIMARY KEY` (fallback: `gen_random_uuid()` UUIDv4 if UUIDv7 unavailable) | `NFR-001`, `NFR-003` |
| **Unambiguous Timekeeping** | All timestamps stored strictly in **UTC** (`timestamptz`). Display conversion to `Africa/Lagos` (`WAT`, UTC+1) happens at the presentation/reporting boundary only. | `timestamptz NOT NULL DEFAULT now()` | `NFR-005`, `NFR-021` |
| **Exact Integer Money** | **Zero floating-point (`float`, `real`, `double`) or unscaled money types.** Every monetary value is stored in **integer minor units (NGN kobo)** using `BIGINT` paired with explicit ISO-4217 `currency_code` (`CHAR(3)`, default `'NGN'`). | `BIGINT` kobo + `CHECK` constraints (`>= 0` where unsigned) | `FR-040`, `NFR-017` |
| **Immutable Clinical & Financial History** | Authorised results, state transitions, custody logs, ledger journals/entries, webhooks, and audit events are **append-only**. Corrections append new linked versions or compensating reversal rows. | Revoked `UPDATE`/`DELETE` privileges for app DB role + immutable guard triggers | `FR-038`, `FR-043`, `FR-052` |
| **Database-Level Invariants** | Final-slot capacity limits, duplicate webhook prevention, balanced double-entry journals, and optimistic concurrency are enforced inside ACID transactions and DB constraints. | `CHECK`, `UNIQUE`, `FOR UPDATE`, deferred constraint trigger, `version` column | `FR-025`, `FR-042`, `NFR-010`, `NFR-011` |
| **Zero Card Data & Minimal PHI** | Zero PAN/CVV/PIN columns exist anywhere. Specimen identifiers are pseudonymised alphanumeric codes containing zero PII. Secrets store external KMS/Vault key references (`SECRET_REF`), never plaintext. | Schema exclusion + automated CI schema linter | `FR-030`, `NFR-002`, `NFR-004`, `NFR-017` |
| **No Outcome-Linked Pricing or Punitive Hooks** | Fee schedule tables contain zero references to clinical result enums; results tables contain zero disciplinary/expulsion status columns or triggers. | Schema boundary separation + code/architecture review | `FR-039`, `FR-040`, `NFR-022` |

---

## 2. Naming & Type Conventions (`PROPOSED`)

| Artifact | Convention | Example |
|---|---|---|
| **Tables** | `snake_case`, plural nouns | `screening_orders`, `result_versions`, `ledger_entries` |
| **Columns** | `snake_case`, singular, explicit units/suffixes | `gross_amount_kobo`, `booked_count`, `occurred_at_utc`, `expires_at_utc` |
| **Primary Keys** | `id` (`uuid`, UUIDv7) | `id UUID PRIMARY KEY` |
| **Foreign Keys** | `<singular_entity>_id` (always paired with `tenant_id` for tenant-owned tables) | `(tenant_id, student_id)` → `students(tenant_id, id)` |
| **Composite Tenant Unique Key** | `uq_<table>_tenant_id_id` on every tenant-owned parent table | `UNIQUE (tenant_id, id)` |
| **Check Constraints** | `chk_<table>_<rule>` | `chk_slots_no_overbook` |
| **Indexes** | `idx_<table>_<columns>` (or `uq_` for unique indexes) | `idx_screening_orders_tenant_status_created` |
| **Enums vs. `TEXT + CHECK`** | Prefer `TEXT` with named `CHECK (col IN (...))` constraints (or lookup tables for extensible values) over native PostgreSQL `ENUM` types to allow zero-downtime migrations (`PROPOSED`). | `status TEXT NOT NULL CHECK (status IN (...))` |
| **Booleans** | Positive `is_*` / `has_*` / `requires_*` prefix, `NOT NULL DEFAULT false` | `is_synthetic`, `requires_dual_control` |
| **Audit Columns (Mutable Tables)** | `created_at_utc`, `created_by_user_id`, `updated_at_utc`, `updated_by_user_id`, `version INT NOT NULL DEFAULT 1` | Standard optimistic-concurrency header |
| **Append-Only Columns** | `recorded_at_utc`, `actor_user_id`, `actor_role`, `correlation_id` (no `updated_at_utc`!) | Immutable forensic event header |
| **Extensions (`PROPOSED`)** | `pgcrypto` (hashes/UUIDv4 fallback), `btree_gist` (future exclusion ranges if needed), `citext` (or normalised `LOWER(email)` unique index) | Managed cloud PostgreSQL standard extensions |

---

## 3. Domain Module-to-Table Map (All 12 Modules — 44 Tables)

All 12 canonical domain modules (`SRC-001` §7) map cleanly onto **44 PostgreSQL tables** (grouped by logical ownership; cross-module writes go exclusively through domain services, never ad-hoc cross-module SQL):

| Module | Tables | Tenant Scope | Mutability Class |
|---|---|---|---|
| **M01 — Identity & Membership** | `users`, `auth_sessions`, `tenant_memberships` | Global (`users`, `auth_sessions`) / Tenant (`tenant_memberships`) | Mutable + soft-revoke |
| **M02 — Tenant & Institution** | `tenants`, `institution_org_units`, `tenant_configs` | Root / Tenant | Mutable (`tenant_configs` versioned) |
| **M03 — Programme Management** | `programmes`, `programme_versions`, `programme_lab_assignments` | Tenant | Versioned (immutable after publish) |
| **M04 — Student Onboarding** | `import_batches`, `students`, `privacy_notices`, `student_authorisations` | Tenant | Mixed (`student_authorisations` append-only) |
| **M05 — Provider Network** | `partner_labs`, `lab_locations`, `provider_credentials` | Global/Shared Pool (assigned to tenants via `programme_lab_assignments`) | Mutable + evidence archive |
| **M06 — Scheduling** | `slot_templates`, `appointment_slots`, `appointments` | Tenant (referencing assigned global `lab_location_id`) | Mutable + row-locked |
| **M07 — Screening Coordination** | `screening_orders`, `specimens`, `chain_of_custody_events`, `screening_state_events` | Tenant | Mixed (custody & state events append-only) |
| **M08 — Results** | `results`, `result_versions`, `result_releases` | Tenant | Strictly append-only (`result_versions`) |
| **M09 — Finance** | `chart_of_accounts`, `fee_schedules`, `invoices`, `payment_transactions`, `webhook_events`, `ledger_journals`, `ledger_entries`, `refund_requests`, `settlement_batches`, `reconciliation_exceptions` | Global COA + Tenant operational/ledger records | Strictly append-only (`webhook_events`, `ledger_journals`, `ledger_entries`) |
| **M10 — Communications** | `notification_templates`, `notification_deliveries` | Global/Tenant templates + Tenant deliveries | Versioned / Append-heavy status |
| **M11 — Dashboards & Reports** | `async_exports` | Tenant | Mutable job lifecycle |
| **M12 — Quality, Support & Audit** | `audit_events`, `outbox_events`, `support_tickets`, `quality_incidents_capas`, `break_glass_requests` | Tenant (nullable `tenant_id` for platform-level auth/ops events only) | Strictly append-only (`audit_events`, `outbox_events` payload immutable) |

> **Architectural Note on Shared Partner Labs (`M05`):** Independent Nigerian diagnostic laboratories may serve **multiple institutions** concurrently. Therefore `partner_labs`, `lab_locations`, and `provider_credentials` live in the **global provider pool** (no single `tenant_id`), while lab visibility into institutional students, orders, and queues is **strictly scoped by active `programme_lab_assignments(tenant_id, programme_version_id, lab_id)`**. A lab can never read any tenant's data unless explicitly assigned (`FR-023`).

---

## 4. Airtight Multi-Tenant Isolation Pattern

### 4.1 Composite `(tenant_id, id)` Foreign Key Blueprint

A plain foreign key `REFERENCES students(id)` permits a buggy query to insert an order in Tenant A pointing to a student in Tenant B. Ally Care prevents this **mathematically** by placing `UNIQUE (tenant_id, id)` on every tenant-owned parent table and enforcing composite foreign keys across every child table:

```sql
-- Conceptual PostgreSQL blueprint (documentation only — NOT an executable migration)
CREATE TABLE students (
    id                 UUID        NOT NULL,
    tenant_id          UUID        NOT NULL REFERENCES tenants(id),
    institutional_ref  TEXT        NOT NULL,
    -- ... other columns ...
    PRIMARY KEY (id),
    CONSTRAINT uq_students_tenant_id_id UNIQUE (tenant_id, id),
    CONSTRAINT uq_students_tenant_ref   UNIQUE (tenant_id, institutional_ref)
);

CREATE TABLE screening_orders (
    id                    UUID NOT NULL PRIMARY KEY,
    tenant_id             UUID NOT NULL REFERENCES tenants(id),
    student_id            UUID NOT NULL,
    programme_version_id  UUID NOT NULL,
    authorisation_id      UUID NOT NULL,
    -- Composite FKs mathematically forbid cross-tenant row linking:
    CONSTRAINT fk_orders_student
        FOREIGN KEY (tenant_id, student_id)
        REFERENCES students (tenant_id, id),
    CONSTRAINT fk_orders_prog_version
        FOREIGN KEY (tenant_id, programme_version_id)
        REFERENCES programme_versions (tenant_id, id),
    CONSTRAINT fk_orders_authorisation
        FOREIGN KEY (tenant_id, authorisation_id)
        REFERENCES student_authorisations (tenant_id, id),
    CONSTRAINT uq_orders_tenant_id_id UNIQUE (tenant_id, id)
);
```

### 4.2 Row-Level Security (RLS) Defence-in-Depth Blueprint

Even if application code omits a `WHERE tenant_id = $1` clause, PostgreSQL RLS blocks cross-tenant reads and writes (`NFR-001`):

1. **Least-Privilege Runtime DB Role:** The API connects as `ally_app_rw` (NOT table owner, `NOBYPASSRLS`). Schema migrations run under a separate CI-only `ally_migrator` role.
2. **Transaction-Scoped Context Binding:** At the start of **every** database transaction (never session-level `SET` across pooled PgBouncer connections!), middleware binds verified claims from the server-side session:
   - `SET LOCAL app.current_tenant_id = '<uuid>';`
   - `SET LOCAL app.current_user_id = '<uuid>';`
   - `SET LOCAL app.current_role = '<role_code>';`
   - `SET LOCAL app.current_lab_id = '<uuid_or_empty>';` (populated for partner-lab users)
   - `SET LOCAL app.break_glass_grant_id = '<uuid_or_empty>';` (populated ONLY during active approved `FR-055` TTL)
3. **Fail-Closed Default:** If `app.current_tenant_id` is missing/empty (`current_setting(..., true)` returns `NULL` or `''`), policies evaluate to `FALSE` (zero rows returned — never all rows!).
4. **Connection Pool Safety:** Because `SET LOCAL` automatically clears at `COMMIT`/`ROLLBACK`, pooled connections cannot leak Tenant A's context into Tenant B's request. Automated concurrency tests (`TC-SEC`) verify this explicitly.

```sql
-- Conceptual RLS Blueprint — Tenant-Scoped Table
ALTER TABLE screening_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE screening_orders FORCE ROW LEVEL SECURITY;

CREATE POLICY screening_orders_tenant_isolation ON screening_orders
    USING (
        tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    )
    WITH CHECK (
        tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    );

-- Additional Lab-Queue Restriction (combined via RESTRICTIVE policy):
CREATE POLICY screening_orders_lab_scope ON screening_orders
    AS RESTRICTIVE FOR SELECT
    USING (
        current_setting('app.current_role', true) NOT LIKE 'LAB_%'
        OR assigned_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
        OR confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
    );
```

### 4.3 Separation of Clinical Payloads & Ops/Admin Visibility

- `result_versions` enforces an additional `RESTRICTIVE` RLS policy allowing reads **only** when the session holds: (a) matching `STUDENT` ownership of a **released** result, (b) assigned `LAB_*` practitioner role (draft/auth/amendment), (c) authorised `UNI_CLINICAL_COUNSELLING` role with documented purpose header on a released policy-permitted result (`FR-050`), (d) `QA_AUDITOR` role under review scope, or (e) an active, unexpired, dual-approved `break_glass_grant_id` (`FR-055`).
- General `OPS_SUPPORT`, `OPS_FINANCE`, and `UNI_ADMIN` sessions receive **zero rows** from `result_versions` even if an API handler mistakenly queries the table.

---

## 5. Mutability Matrix: Soft-Delete vs. Immutable Append-Only

| Table Category | Tables | `DELETE` Allowed? | `UPDATE` Allowed? | Correction / Removal Pattern |
|---|---|---|---|---|
| **Immutable Append-Only (Hard Block)** | `screening_state_events`, `chain_of_custody_events`, `student_authorisations`, `result_versions`, `webhook_events`, `ledger_journals` *(post-status `posted`)*, `ledger_entries`, `audit_events` | **NEVER** (revoked + trigger) | **NEVER** (revoked + trigger) | Append new row referencing prior row (`parent_version_id`, `reversal_of_journal_id`). |
| **Transactional Outbox** | `outbox_events` | **Purge job only** (after confirmed delivery + archive TTL) | Status/attempt metadata columns ONLY (`payload_json` immutable) | Worker claims with `FOR UPDATE SKIP LOCKED`, updates `status`/`attempt_count`/`next_retry_at_utc`. |
| **Published Snapshot Tables** | `programme_versions`, `privacy_notices`, `fee_schedules`, `notification_templates` | **NEVER** | Metadata before publish only; **frozen after `status = 'published' / 'active'`** | Create new version row (`version_number + 1`). |
| **Soft-Delete / Archivable Entities** | `tenants`, `institution_org_units`, `students`, `partner_labs`, `lab_locations`, `tenant_memberships`, `support_tickets` | **No physical delete in normal ops** (subject to lawful NDPA erasure protocol) | Yes (optimistic lock `version` checked) | Set `status = 'archived' / 'suspended'` and `archived_at_utc`; retain audit linkage. |
| **Hard-Purge Eligible (Operational Ephemeral)** | Expired `auth_sessions`, temporary dry-run upload staging pointers | Yes (scheduled retention job) | Yes | Remove after short TTL; retain summary audit log. |

### 5.1 Conceptual Immutability Guard Trigger

```sql
-- Conceptual Blueprint: Append-Only Protection
CREATE FUNCTION fn_reject_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'IMMUTABLE_RECORD: % is append-only (attempted %)', TG_TABLE_NAME, TG_OP;
END;
$$ LANGUAGE plpgsql;

-- Applied BEFORE UPDATE OR DELETE on:
-- screening_state_events, chain_of_custody_events, student_authorisations,
-- result_versions, webhook_events, ledger_entries, audit_events
-- (plus GRANT SELECT, INSERT ONLY to runtime role ally_app_rw).
```

> **Note on `ledger_journals`:** A journal is inserted in `draft` inside a single DB transaction along with its `ledger_entries`, validated for `SUM(debits) == SUM(credits)` by a `DEFERRABLE INITIALLY DEFERRED` constraint trigger, and transitioned to `posted` before `COMMIT`. Once `status = 'posted'`, the guard trigger blocks all `UPDATE`/`DELETE` permanently. See [`FINANCIAL_LEDGER_DESIGN.md`](FINANCIAL_LEDGER_DESIGN.md) §4 for the full trigger design.

---

## 6. Concurrency, Integrity & Anti-Duplication Constraints

| Invariant | Table(s) | Database Constraint / Locking Pattern | Requirement Link |
|---|---|---|---|
| **Zero Appointment Overbooking** | `appointment_slots`, `appointments` | `CHECK (booked_count >= 0 AND booked_count <= capacity)` + transaction acquires `SELECT ... FOR UPDATE` on `appointment_slots` row before incrementing `booked_count` + partial unique index `uq_appointments_one_active_per_order ON appointments(tenant_id, screening_order_id) WHERE status IN ('booked', 'rescheduled', 'attended')`. | `FR-025`, `NFR-010` |
| **Atomic Slot Rescheduling** | `appointment_slots`, `appointments` | Single ACID tx locks old & new slot rows in **deterministic UUID ascending order** (prevents deadlocks!), decrements old `booked_count`, increments new `booked_count`, marks old appointment `rescheduled`, inserts new appointment linked by `rescheduled_from_id`. | `FR-026` |
| **Zero Duplicate Webhook Processing** | `webhook_events` | `UNIQUE (provider_code, provider_event_id)` + `INSERT ... ON CONFLICT DO NOTHING RETURNING id` claims event exactly once; concurrent duplicate delivery receives `200 OK` no-op acknowledgment. | `FR-042`, `NFR-011` |
| **Zero Duplicate Checkout / Ledger Posting** | `payment_transactions`, `ledger_journals` | `UNIQUE (tenant_id, idempotency_key)` on `payment_transactions` + `UNIQUE (provider_code, provider_reference)` + `UNIQUE (tenant_id, source_event_type, source_event_id)` on `ledger_journals` guarantees strictly one posted journal per settled payment. | `FR-041`, `FR-042`, `NFR-011` |
| **No Duplicate Cohort Student** | `students` | `UNIQUE (tenant_id, institutional_ref)` and partial unique index on normalised `LOWER(email)` where active inside tenant. | `FR-015`, `FR-016` |
| **No Duplicate Specimen Barcode** | `specimens` | Global `UNIQUE (specimen_code)` using cryptographically random non-PII Crockford Base32 alphanumeric format (e.g., `AC-7K4M-9X2P`, never name/matric). | `FR-030` |
| **Prevent Outcome-Linked Fee Splits** | `fee_schedules` | Split columns are explicit fixed/basis-point allocations (`CHECK (lab_share_bps + ally_share_bps + institution_share_bps = 10000)` when `%`-based); zero foreign key or condition referencing `results`. | `FR-040`, `WNT-002` |
| **Balanced Double-Entry Ledger** | `ledger_journals`, `ledger_entries` | `CHECK (amount_kobo > 0)` + `CHECK (entry_side IN ('DEBIT', 'CREDIT'))` + deferred `CONSTRAINT TRIGGER` verifying `SUM(debit) = SUM(credit)` and `COUNT(*) >= 2` per `journal_id` at `COMMIT`. | `FR-043`, `NFR-017` |
| **Single Active Confirmatory Link** | `results` | `UNIQUE (tenant_id, parent_result_id, result_stage) WHERE result_stage = 'confirmatory'` prevents duplicate competing confirmatory result threads for one preliminary positive. | `FR-033`, `FR-037` |
| **Self-Authorisation Prevention** | `result_versions` | `CHECK (NOT requires_dual_control OR secondary_authoriser_user_id IS DISTINCT FROM entered_by_user_id)` plus service-layer check verifying active credential expiry > `now()`. | `FR-036`, `FR-022` |
| **Optimistic Concurrency Control** | Mutable entities (`tenants`, `programmes`, `students`, `partner_labs`, `appointments`, `screening_orders`, `invoices`, `support_tickets`, `quality_incidents_capas`) | Integer `version NOT NULL DEFAULT 1`. Updates execute `WHERE tenant_id = $1 AND id = $2 AND version = $expected_version` setting `version = version + 1`; `0` rows updated triggers `HTTP 409 CONFLICT` (`ERR_CONCURRENCY_STALE`). | `NFR-010`, `NFR-020` |

---

## 7. Indexing Strategy (Mapped to Real Query Patterns)

All indexes lead with `tenant_id` (leftmost prefix rule) on tenant-scoped tables so RLS filters and app queries hit tight B-tree slices (`NFR-009` target: 10,000+ student records per cohort without sequential scans).

| Query Pattern / Screen | Table | Recommended Index (`PROPOSED`) |
|---|---|---|
| Student Portal dashboard lookup | `screening_orders` | `(tenant_id, student_id, created_at_utc DESC)` |
| Lab Workbench queue by assigned lab & stage | `screening_orders` | `(tenant_id, assigned_lab_id, current_stage, created_at_utc ASC)` |
| Confirmatory Lab incoming referrals | `screening_orders` | `(tenant_id, confirmatory_lab_id, current_stage) WHERE current_stage IN ('confirmatory_required', 'referred_in_progress')` |
| Slot calendar availability lookup | `appointment_slots` | `(tenant_id, lab_location_id, slot_start_utc) WHERE status = 'open' AND booked_count < capacity` |
| Student upcoming appointments | `appointments` | `(tenant_id, student_id, scheduled_start_utc DESC)` |
| Specimen barcode desk scan | `specimens` | `UNIQUE (specimen_code)` + `(tenant_id, screening_order_id)` |
| Latest authorised result version | `result_versions` | `(tenant_id, result_id, version_number DESC)` |
| University aggregate dashboard rollups | `screening_orders` | `(tenant_id, programme_version_id, org_unit_id, current_stage)` + covering counts (backed by periodic refreshed aggregate view/table with `last_updated_at_utc`) |
| Cohort search & pagination (cursor) | `students` | `(tenant_id, org_unit_id, eligibility_status, id)` |
| Expiring MLSCN provider credentials alert job | `provider_credentials` | `(verification_status, expires_at_utc) WHERE verification_status = 'verified'` |
| Finance reconciliation by date/PSP | `payment_transactions` | `(tenant_id, status, settled_at_utc DESC)` + `UNIQUE (provider_code, provider_reference)` |
| Account balance / running statement | `ledger_entries` | `(tenant_id, account_id, posted_at_utc ASC, id ASC)` |
| Journal entry lookup | `ledger_entries` | `(tenant_id, journal_id)` |
| Open reconciliation exceptions | `reconciliation_exceptions` | `(tenant_id, status, severity, detected_at_utc ASC) WHERE status <> 'resolved'` |
| Transactional outbox worker poll | `outbox_events` | `(status, next_retry_at_utc ASC) WHERE status IN ('pending', 'retry_scheduled')` |
| Audit log forensic search (cursor) | `audit_events` | `(tenant_id, occurred_at_utc DESC, id DESC)` + `(tenant_id, entity_type, entity_id, occurred_at_utc DESC)` |
| Support / appeal ticket queue | `support_tickets` | `(tenant_id, category, status, sla_due_at_utc ASC)` |
| Open CAPA register | `quality_incidents_capas` | `(tenant_id, status, due_date) WHERE status <> 'closed'` |

> **Partitioning Guidance (`PROPOSED` — Post-Pilot Scale Trigger):** Do **not** over-engineer premature partitioning during Phase 1 pilot (< 100k rows/table). Prepare `audit_events`, `screening_state_events`, `outbox_events`, and `ledger_entries` for future **monthly/quarterly range partitioning on `occurred_at_utc` / `posted_at_utc`** once any single table exceeds ~20–50 million rows or vacuum latency degrades.

---

## 8. Data Retention & Disposal Tags (`PROPOSED` — Pending NDPA/Legal Sign-Off)

Every table in [`DATA_DICTIONARY.md`](DATA_DICTIONARY.md) carries one of these **6 retention classes**. **Exact statutory years are flagged as `PENDING LEGAL REVIEW`** (Nigerian tax, corporate, medical-laboratory, and NDPA 2023 / GAID retention periods must be confirmed in writing by Nigerian legal, tax, and clinical counsel before go-live).

| Retention Class | Applies To | Target Policy Direction (`PROPOSED`) | Legal/Tax Review Status |
|---|---|---|---|
| `RET-EPHEMERAL` | `auth_sessions`, OTP/invite caches, dry-run staging blobs | Short TTL purge (hours to 30 days post-expiry) | Engineering standard |
| `RET-OPERATIONAL` | `appointments`, `slot_templates`, `notification_deliveries`, `async_exports` (file blobs expire fast; metadata kept longer) | Purge downloadable export files quickly (e.g., 24h–7d); retain operational metadata per institutional contract | `PENDING LEGAL REVIEW` |
| `RET-CLINICAL` | `screening_orders`, `specimens`, `chain_of_custody_events`, `results`, `result_versions`, `result_releases`, `student_authorisations`, `provider_credentials` | Long-term restricted archive aligning with MLSCN/medical-record & institutional contract requirements; **no silent erasure during dispute/hold** | `PENDING CLINICAL & LEGAL REVIEW` |
| `RET-FINANCIAL` | `fee_schedules`, `invoices`, `payment_transactions`, `webhook_events`, `ledger_journals`, `ledger_entries`, `refund_requests`, `settlement_batches`, `reconciliation_exceptions` | Multi-year immutable statutory archive complying with Nigerian tax (FIRS) & corporate (CAMA) record-keeping obligations (typically ≥ 6–7+ years — confirm exact period) | `PENDING TAX & LEGAL REVIEW` |
| `RET-AUDIT` | `audit_events`, `screening_state_events`, `break_glass_requests`, `quality_incidents_capas` | Long-term tamper-evident WORM/archive retention matching strictest clinical/financial baseline; export to cold encrypted object storage after hot window | `PENDING LEGAL & NDPA REVIEW` |
| `RET-ACCOUNT` | `users`, `tenant_memberships`, `students`, `tenants`, `institution_org_units`, `programmes` | Active duration of relationship + contractual/statutory tail; NDPA erasure requests evaluated against overriding legal retention obligations (anonymise non-mandatory identifiers while preserving immutable ledger/clinical refs) | `PENDING NDPA/DPCO REVIEW` |

**Legal Hold Flag (`PROPOSED`):** Any dispute, appeal, regulatory inquiry, or litigation hold overrides automated retention archival/disposal on linked records until QA + Legal formally clears the hold.

---

## 9. Backup, Recovery & Synthetic Environment Isolation (`NFR-013`, `NFR-004`)

- **Encryption at Rest & in Transit:** Managed cloud PostgreSQL AES-256 volume encryption (KMS-managed keys), TLS 1.2+/1.3 enforced (`sslmode=verify-full`), encrypted WAL/PITR archives stored in separate region/bucket with restricted IAM (`NFR-002`).
- **Point-in-Time Recovery (PITR):** Continuous WAL archiving enabling targeted recovery; exact **RPO/RTO targets are `OPEN DECISION`** awaiting founder budget and hosting selection (see `NFR-013`).
- **Environment Separation:** Production, Staging, and Development run on **separate DB instances and separate KMS keys**. Non-production rows carry `is_synthetic = true` on `tenants` and `screening_orders` and use exclusively fabricated names, dummy phone ranges, and sandbox PSP credentials (`WNT-006`).
- **Restore Drills:** Scheduled restore verification into an isolated clean database validates row counts, composite FK integrity, `SUM(debits) == SUM(credits)` ledger balance across all journals, and decryption before Pilot Gate B.

---

## 10. Cross-References

- Visual ER diagrams: [`ENTITY_RELATIONSHIP_DIAGRAM.md`](ENTITY_RELATIONSHIP_DIAGRAM.md)
- Full column-level dictionary: [`DATA_DICTIONARY.md`](DATA_DICTIONARY.md)
- API contracts over this schema: [`API_SPECIFICATION.md`](API_SPECIFICATION.md)
- Double-entry accounting rules & worked example: [`FINANCIAL_LEDGER_DESIGN.md`](FINANCIAL_LEDGER_DESIGN.md)
- Reconciliation exception workflows: [`FINANCIAL_RECONCILIATION.md`](FINANCIAL_RECONCILIATION.md)
