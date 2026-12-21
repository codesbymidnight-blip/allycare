# Ally Care — Database Architecture (PostgreSQL 16)

| Field | Value |
|---|---|
| **Document ID** | `ARC-006` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Backend & Data Architecture Lead |
| **Source References** | `SRC-001` (Sections 5–6, 8–12, 14, 16) |
| **Dependencies** | [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md), [`ARCHITECTURE_DECISION_RECORDS.md`](ARCHITECTURE_DECISION_RECORDS.md), [`BACKEND_ARCHITECTURE.md`](BACKEND_ARCHITECTURE.md) |

> **Documentation Boundary:** No `.sql` migration files are created in this phase. Schema concepts describe architectural patterns, invariants, and operational budgets to implement later during Phase 2.

---

## 1. Engine Strategy & Security Roles (`ADR-002`)

**Primary Engine:** Managed **PostgreSQL 16** with strict ACID guarantees, UTF-8 encoding, `UTC` session timezone default, TLS-enforced client connections, and AES-256/KMS encryption at rest.

**Strict Database Role Separation (Least Privilege):**

| DB Role | Permissions | Used By |
|---|---|---|
| `ally_migrator` | DDL owner (`CREATE`/`ALTER`/`DROP`), manages tables, indexes, RLS policies, triggers. **Never used at runtime.** | CI/CD migration job only |
| `ally_app_rw` | `SELECT`/`INSERT`/`UPDATE` on operational tables; **`INSERT` + `SELECT` ONLY** (zero `UPDATE`/`DELETE`) on `audit_logs`, `result_versions` (authorised), `ledger_journals`, `ledger_lines`, `chain_of_custody_events`, `workflow_transitions`. **`NOBYPASSRLS` enforced.** | API & Worker runtimes |
| `ally_readonly_ops` | Scoped `SELECT` only (redacted/diagnostic views, `EXPLAIN`, backups monitoring). | Break-glass DBA ops |

Additional Defence: **Triggers** on append-only tables (`audit_logs`, `ledger_journals`, `ledger_lines`, authorised `result_versions`) actively raise an exception on any attempted `UPDATE` or `DELETE`—protecting history even if a role grant is accidentally broadened.

---

## 2. Connection-Pool Budget & PgBouncer Option (`NFR-006` – `NFR-008`)

Unmanaged connection pools crash PostgreSQL rapidly during campus spikes. Configure **explicit pool budgets** sized below the managed PostgreSQL `max_connections` ceiling (reserving headroom for migrations, monitoring, and failover):

| Process Type | Provisional Replicas | Pool Size / Replica | Max Connections | Notes |
|---|---:|---:|---:|---|
| API Containers | `2` (pilot) → `4` (scale) | `10` | `20` → `40` | Short transactions only; **never** hold DB connection open during PSP/SMS HTTP calls! |
| Worker Containers | `1`–`2` | `6` | `6` → `12` | Bounded BullMQ concurrency matches pool budget |
| Outbox Publisher | `1` | `2` | `2` | Lightweight poll loop |
| Admin / Migrations / Monitoring | — | — | `10` | Reserved operational headroom |
| **Total Peak Budget** | — | — | **`38` → `64`** | Fits comfortably inside small managed PG instances (`~80–100 max_connections`) |

**When to Add PgBouncer (`PROPOSED`):** Enable **PgBouncer in Transaction Pooling Mode** when total API + Worker replicas push planned direct connections above **~70% of DB `max_connections`** (or immediately if provided natively by the managed PG host).

### Critical RLS + Connection Pooling Rule
- **NEVER** use session-level `SET app.current_tenant_id = ...` (leaks context to the next borrower of a pooled connection!).
- **ALWAYS** wrap queries inside a transaction and run **`SET LOCAL app.current_tenant_id = $1`** (plus `app.current_provider_id`, `app.current_actor_id`, `app.access_mode`), which PostgreSQL resets **automatically on `COMMIT` or `ROLLBACK`**.
- Connection pool recycle checks verify zero leaked context variables between transactions (verified by automated concurrency test `TC-SEC`).

---

## 3. Statement, Lock & Idle-Transaction Timeouts

Prevent runaway queries or stalled workers from exhausting the pool:

| Parameter | API Runtime (`PROPOSED`) | Worker / Report Runtime (`PROPOSED`) | Purpose |
|---|---:|---:|---|
| `statement_timeout` | `5,000 ms` (`5s`) | `30,000 ms` (`30s` export job) | Kills accidental unindexed scans fast |
| `lock_timeout` | `2,000 ms` (`2s`) | `5,000 ms` (`5s`) | Prevents booking/ledger lock pile-ups |
| `idle_in_transaction_session_timeout` | `5,000 ms` (`5s`) | `10,000 ms` (`10s`) | Reaps abandoned transactions holding locks |
| Pool acquire timeout | `3,000 ms` (`3s`) | `5,000 ms` (`5s`) | Fails fast (`HTTP 503`) under saturation instead of hanging |

---

## 4. Concurrency Control: Final-Slot Booking & Ledger Safety

### 4.1 Appointment Slot Booking (`FR-025`, `NFR-010`)
Double defence combining **pessimistic row locking** + **database `CHECK` invariant**:
1. Inside one short transaction: `SELECT id, capacity, booked_count FROM appointment_slots WHERE id = $1 AND tenant_id = $2 FOR UPDATE`.
2. Verify status = `open`, `booked_count < capacity`, and student has `authorisation_recorded` + (`verified_payment` or `waived`).
3. Insert `appointments` row (with partial `UNIQUE` index preventing duplicate active booking for same student + programme).
4. `UPDATE appointment_slots SET booked_count = booked_count + 1 WHERE id = $1 AND booked_count < capacity`.
5. Table-level **`CHECK (booked_count >= 0 AND booked_count <= capacity)`** guarantees mathematically impossible overbooking even if app code regresses.
6. Rescheduling (`FR-026`) locks **both** old and new slot rows in **deterministic ascending UUID order** to eliminate deadlocks!

### 4.2 Immutable Double-Entry Ledger (`FR-043`, `NFR-011`, `NFR-017`)
- All money stored as **`BIGINT`** integer minor units (kobo). Splits stored as `INTEGER` basis points (`bps`) with `CHECK (bps >= 0 AND bps <= 10000)` and transaction verification summing to exactly `10000`.
- `ledger_journals` carries `UNIQUE (idempotency_key)` and `UNIQUE (source_event_type, source_event_id)` to block duplicate posting under webhook replays.
- Deferred **`CONSTRAINT TRIGGER`** at transaction `COMMIT` verifies **`SUM(debit_kobo) = SUM(credit_kobo)`** and `line_count >= 2` for every posted journal—guaranteeing an unbalanced journal can *never* commit.

### 4.3 Optimistic Concurrency on Editable Records
Mutable administrative records (draft programmes, slot templates, support tickets, provider profiles) carry an integer **`version`** column (`UPDATE ... WHERE id = $1 AND version = $2`), returning `HTTP 409 Conflict` if a concurrent editor modified the record first.

---

## 5. Indexing Strategy (`NFR-009`)

- **Composite Tenant-First B-Tree Indexes:** Lead operational indexes with `(tenant_id, ...)` to accelerate RLS filtering and prevent cross-tenant scans (e.g., `(tenant_id, programme_id, status, created_at DESC)`).
- **Cursor Pagination Indexes:** Keyset indexes on `(created_at DESC, id DESC)` or `(scheduled_start_at ASC, id ASC)` — **never** deep `OFFSET` scans.
- **Partial Indexes for Active Queues:** Small fast indexes on hot sparse states (`WHERE status = 'pending'` on `outbox_events`, `WHERE state IN ('booked', 'attended')` on `appointments`, `WHERE status = 'awaiting_authorisation'` on `result_entries`).
- **Unique Functional / Integrity Indexes:** `UNIQUE(provider_code, provider_event_id)` on webhooks, `UNIQUE(specimen_code)` globally non-PII, `UNIQUE(tenant_id, institutional_id_hash)` for student matching.
- **JSONB Indexes:** Use `GIN` indexes *only* where verified filter queries demand it (keep core filterable fields strictly typed SQL columns!).
- **CI Verification:** Representative load/scale test (`10,000` synthetic students, `NFR-009`) inspects `EXPLAIN (ANALYZE, BUFFERS)` on all dashboard/queue queries to catch accidental `Seq Scan` regressions.

---

## 6. Identifiers, Timestamps & Composite Foreign Keys

- **Primary Keys:** **UUIDv7** (time-ordered opaque 128-bit IDs — avoids sequential integer enumeration in APIs while preserving B-tree index locality better than random UUIDv4!).
- **Specimen Codes:** Separately generated random non-PII alphanumeric codes (`AC-SP-XXXX-XXXX`, excluding confusable chars `0/O/1/I`) containing **zero** name, matric, or phone data (`FR-030`).
- **Timestamps:** Strictly **`TIMESTAMPTZ`** stored in **UTC**; rendered to users in `Africa/Lagos` (`WAT`, `UTC+1`) (`NFR-021`).
- **Composite Foreign Keys:** Tenant-scoped tables include `UNIQUE (tenant_id, id)` so child tables reference **`FOREIGN KEY (tenant_id, parent_id) REFERENCES parent(tenant_id, id)`**, mathematically blocking cross-tenant FK links inside PostgreSQL itself (`ADR-006`).

---

## 7. Partitioning Outlook (`ADR-012`)

**MVP / Pilot:** **Do not prematurely partition.** PostgreSQL 16 comfortably indexes tens of millions of rows on modest hardware with proper B-tree/partial indexes.

**Future Partitioning Triggers (`PROPOSED`):** Introduce **monthly/quarterly range partitioning** on `audit_logs`, `outbox_events` (archived/purged after retention), `notification_jobs`, or `chain_of_custody_events` only when:
- Any single table exceeds **~25–50 million rows** or **~20–50 GB**, OR
- Vacuum/backup maintenance windows degrade measurably, OR
- Regulatory retention policies require fast partition drop/cold archival (`S3 Glacier`-style archive after signed retention window approval).

---

## 8. Backup, PITR, Restore Drills & RPO/RTO Targets (`NFR-013`)

> **Status Note:** Targets below are **`PROPOSED`** planning baselines requiring Founder & Institutional SLA confirmation prior to Gate B live pilot.

| Target / Control | `PROPOSED` Pilot Value | Notes |
|---|---|---|
| **RPO (Recovery Point Objective)** | **`≤ 5 minutes`** (via continuous WAL archiving / PITR) | Prevents loss of verified payment ledger rows or clinical authorisations |
| **RTO (Recovery Time Objective)** | **`≤ 4 hours`** (restore into clean instance + DNS cutover) | Bootstrapped single-region managed target; tighter HA requires multi-AZ upgrade |
| **Automated Daily Snapshots** | Daily encrypted full snapshot retained **`30–35 days`** | Stored separately from primary DB instance (`AES-256` / KMS) |
| **Point-In-Time Recovery (PITR)** | Continuous WAL archiving (`7–14 days` window) | Recovers from accidental bad migration or operator error |
| **Long-Term Retention Archive** | Per NDPA/clinical/financial legal schedule (`DEC-017` / legal review) | **Pending qualified Nigerian legal & clinical sign-off** |
| **Mandatory Restore Drills** | **Before Gate B live pilot**, then **quarterly** | Restore snapshot/PITR to isolated clean DB → verify row counts, `SUM(debits)=SUM(credits)` across all ledger journals, latest `audit_logs` chain integrity, and document elapsed RTO |

*(High-availability standby / multi-AZ automated failover is recommended once multi-institution production revenue justifies the extra managed DB tier.)*
