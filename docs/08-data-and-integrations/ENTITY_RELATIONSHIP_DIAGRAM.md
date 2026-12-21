# Ally Care — Entity Relationship Diagrams (`DAT-002`)

| Field | Value |
|---|---|
| **Document ID** | `DAT-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Architecture & Data Engineering Lead |
| **Source References** | `SRC-001` (Sections 6–9) |
| **Dependencies** | [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md), [`DATA_DICTIONARY.md`](DATA_DICTIONARY.md) |

> **Diagram Reading Note:** All 44 PostgreSQL tables are split into **3 focused Mermaid `erDiagram` views** for legibility. Every tenant-owned entity enforces composite `(tenant_id, id)` foreign keys (abbreviated as `tenant_id` FK in diagrams for visual clarity; full constraint specs live in [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) §4 and [`DATA_DICTIONARY.md`](DATA_DICTIONARY.md)).

---

## 1. Diagram A — Core Tenancy, Identity, Programme & Student Onboarding (`M01`–`M04`)

Covers **13 tables**: `tenants`, `institution_org_units`, `tenant_configs`, `users`, `auth_sessions`, `tenant_memberships`, `programmes`, `programme_versions`, `programme_lab_assignments`, `import_batches`, `students`, `privacy_notices`, `student_authorisations`.

```mermaid
erDiagram
    tenants ||--o{ institution_org_units : "organises"
    tenants ||--o{ tenant_configs : "configures"
    tenants ||--o{ tenant_memberships : "scopes"
    tenants ||--o{ programmes : "owns"
    tenants ||--o{ import_batches : "imports"
    tenants ||--o{ students : "enrols"
    tenants ||--o{ privacy_notices : "publishes"

    institution_org_units ||--o{ institution_org_units : "parent_child"
    institution_org_units ||--o{ students : "groups"

    users ||--o{ auth_sessions : "opens"
    users ||--o{ tenant_memberships : "holds"
    users ||--o| students : "links_account"

    programmes ||--o{ programme_versions : "versions"
    programme_versions ||--o{ programme_lab_assignments : "assigns_lab"
    programme_versions ||--o{ students : "targets_cohort"
    privacy_notices ||--o{ programme_versions : "bound_to"

    import_batches ||--o{ students : "loads"
    students ||--o{ student_authorisations : "grants"
    privacy_notices ||--o{ student_authorisations : "evidences"

    tenants {
        uuid id PK
        text slug UK
        text institution_type
        text status
        bool is_synthetic
    }
    institution_org_units {
        uuid id PK
        uuid tenant_id FK
        uuid parent_id FK
        text unit_type
        text code UK
        text name
    }
    tenant_configs {
        uuid id PK
        uuid tenant_id FK
        int version_number
        int suppression_floor_k
        text timezone
    }
    users {
        uuid id PK
        text email UK
        text phone_e164
        text password_hash
        bool mfa_enabled
        text status
    }
    auth_sessions {
        uuid id PK
        uuid user_id FK
        uuid active_tenant_id FK
        text refresh_family_hash
        timestamptz revoked_at_utc
    }
    tenant_memberships {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        text role_code
        uuid scoped_lab_id FK
        text status
    }
    programmes {
        uuid id PK
        uuid tenant_id FK
        text code UK
        text programme_type
        text status
    }
    programme_versions {
        uuid id PK
        uuid tenant_id FK
        uuid programme_id FK
        uuid privacy_notice_id FK
        int version_number
        text lifecycle_state
        bool requires_dual_control
    }
    programme_lab_assignments {
        uuid id PK
        uuid tenant_id FK
        uuid programme_version_id FK
        uuid lab_id FK
        text service_role
    }
    import_batches {
        uuid id PK
        uuid tenant_id FK
        uuid uploaded_by_user_id FK
        text mode
        text status
        int error_count
    }
    students {
        uuid id PK
        uuid tenant_id FK
        uuid org_unit_id FK
        uuid user_id FK
        text institutional_ref UK
        text eligibility_status
    }
    privacy_notices {
        uuid id PK
        uuid tenant_id FK
        int version_number
        text title
        text status
    }
    student_authorisations {
        uuid id PK
        uuid tenant_id FK
        uuid student_id FK
        uuid privacy_notice_id FK
        text lawful_basis
        timestamptz captured_at_utc
    }
```

---

## 2. Diagram B — Provider Network, Scheduling, Screening, Results & Quality (`M05`–`M08`, `M12`)

Covers **16 core tables** (`partner_labs`, `lab_locations`, `provider_credentials`, `slot_templates`, `appointment_slots`, `appointments`, `screening_orders`, `specimens`, `chain_of_custody_events`, `screening_state_events`, `results`, `result_versions`, `result_releases`, `support_tickets`, `quality_incidents_capas`, `break_glass_requests`) plus contextual references to `tenants`, `students`, `programme_versions`, `student_authorisations`, and `users`.

```mermaid
erDiagram
    partner_labs ||--o{ lab_locations : "operates"
    partner_labs ||--o{ provider_credentials : "holds"
    partner_labs ||--o{ programme_lab_assignments : "assigned_via"

    lab_locations ||--o{ slot_templates : "defines"
    slot_templates ||--o{ appointment_slots : "generates"
    appointment_slots ||--o{ appointments : "reserves"
    appointments ||--o| appointments : "rescheduled_from"

    students ||--o{ screening_orders : "initiates"
    programme_versions ||--o{ screening_orders : "pins_rules"
    student_authorisations ||--o{ screening_orders : "authorises"
    appointments ||--o| screening_orders : "schedules"
    screening_orders ||--o{ appointments : "tracks_attempts"

    screening_orders ||--o{ specimens : "collects"
    specimens ||--o{ chain_of_custody_events : "records_handoff"
    screening_orders ||--o{ screening_state_events : "logs_transition"

    screening_orders ||--o{ results : "produces"
    results ||--o| results : "parent_preliminary"
    results ||--o{ result_versions : "versions_immutable"
    result_versions ||--o| result_versions : "amends"
    result_versions ||--o{ result_releases : "releases_to"

    screening_orders ||--o{ support_tickets : "links_appeal"
    partner_labs ||--o{ quality_incidents_capas : "tracks_capa"
    users ||--o{ break_glass_requests : "requests_approves"

    partner_labs {
        uuid id PK
        text legal_name
        text scope_flags
        text status
    }
    lab_locations {
        uuid id PK
        uuid lab_id FK
        text branch_code
        text state_region
        text status
    }
    provider_credentials {
        uuid id PK
        uuid lab_id FK
        text credential_type
        text licence_ref
        date expires_on
        text verification_status
    }
    slot_templates {
        uuid id PK
        uuid tenant_id FK
        uuid lab_location_id FK
        int slot_duration_min
        int default_capacity
    }
    appointment_slots {
        uuid id PK
        uuid tenant_id FK
        uuid slot_template_id FK
        timestamptz slot_start_utc
        int capacity
        int booked_count
    }
    appointments {
        uuid id PK
        uuid tenant_id FK
        uuid slot_id FK
        uuid student_id FK
        uuid screening_order_id FK
        text status
    }
    screening_orders {
        uuid id PK
        uuid tenant_id FK
        uuid student_id FK
        uuid programme_version_id FK
        uuid assigned_lab_id FK
        uuid confirmatory_lab_id FK
        text current_stage
    }
    specimens {
        uuid id PK
        uuid tenant_id FK
        uuid screening_order_id FK
        text specimen_code UK
        text collection_status
    }
    chain_of_custody_events {
        uuid id PK
        uuid tenant_id FK
        uuid specimen_id FK
        uuid from_lab_id FK
        uuid to_lab_id FK
        text event_type
    }
    screening_state_events {
        uuid id PK
        uuid tenant_id FK
        uuid screening_order_id FK
        text prior_state
        text new_state
        uuid correlation_id
    }
    results {
        uuid id PK
        uuid tenant_id FK
        uuid screening_order_id FK
        uuid parent_result_id FK
        text result_stage
        uuid lab_id FK
    }
    result_versions {
        uuid id PK
        uuid tenant_id FK
        uuid result_id FK
        int version_number
        text outcome_code
        uuid entered_by_user_id FK
        uuid authoriser_user_id FK
        bool is_current
    }
    result_releases {
        uuid id PK
        uuid tenant_id FK
        uuid result_version_id FK
        text recipient_type
        uuid recipient_user_id FK
        timestamptz released_at_utc
    }
    support_tickets {
        uuid id PK
        uuid tenant_id FK
        uuid screening_order_id FK
        text category
        text status
        timestamptz sla_due_at_utc
    }
    quality_incidents_capas {
        uuid id PK
        uuid tenant_id FK
        uuid lab_id FK
        text severity
        text status
        date due_date
    }
    break_glass_requests {
        uuid id PK
        uuid tenant_id FK
        uuid requester_user_id FK
        uuid approver_user_id FK
        timestamptz expires_at_utc
        text status
    }
```

---

## 3. Diagram C — Finance, Immutable Ledger, Communications, Exports & Platform Audit (`M09`–`M12`)

Covers **15 tables**: `chart_of_accounts`, `fee_schedules`, `invoices`, `payment_transactions`, `webhook_events`, `ledger_journals`, `ledger_entries`, `refund_requests`, `settlement_batches`, `reconciliation_exceptions`, `notification_templates`, `notification_deliveries`, `async_exports`, `audit_events`, `outbox_events`.

```mermaid
erDiagram
    programme_versions ||--o{ fee_schedules : "prices_via"
    fee_schedules ||--o{ invoices : "pins_snapshot"
    students ||--o{ invoices : "billed_to"
    invoices ||--o| screening_orders : "unlocks"

    invoices ||--o{ payment_transactions : "settled_by"
    webhook_events ||--o{ payment_transactions : "verifies"
    payment_transactions ||--o{ refund_requests : "refunded_via"

    ledger_journals ||--|{ ledger_entries : "contains_balanced"
    ledger_journals ||--o| ledger_journals : "reverses"
    chart_of_accounts ||--o{ ledger_entries : "classifies"
    settlement_batches ||--o{ ledger_entries : "clears"
    settlement_batches ||--o{ reconciliation_exceptions : "surfaces"
    payment_transactions ||--o{ reconciliation_exceptions : "flags"

    notification_templates ||--o{ notification_deliveries : "renders"
    tenants ||--o{ async_exports : "exports"
    tenants ||--o{ audit_events : "audits"
    tenants ||--o{ outbox_events : "emits"

    chart_of_accounts {
        uuid id PK
        text account_code UK
        text account_type
        text normal_balance
        bool is_pass_through
    }
    fee_schedules {
        uuid id PK
        uuid tenant_id FK
        uuid programme_version_id FK
        int version_number
        bigint gross_amount_kobo
        text split_mode
        text status
    }
    invoices {
        uuid id PK
        uuid tenant_id FK
        uuid student_id FK
        uuid fee_schedule_id FK
        bigint total_due_kobo
        bigint waiver_amount_kobo
        text status
    }
    payment_transactions {
        uuid id PK
        uuid tenant_id FK
        uuid invoice_id FK
        text provider_code
        text provider_reference UK
        text idempotency_key UK
        bigint amount_kobo
        text status
    }
    webhook_events {
        uuid id PK
        text provider_code
        text provider_event_id UK
        bool signature_valid
        text processing_status
    }
    ledger_journals {
        uuid id PK
        uuid tenant_id FK
        uuid reversal_of_journal_id FK
        text source_event_type
        uuid source_event_id
        text status
    }
    ledger_entries {
        uuid id PK
        uuid tenant_id FK
        uuid journal_id FK
        uuid account_id FK
        text entry_side
        bigint amount_kobo
        text component_code
    }
    refund_requests {
        uuid id PK
        uuid tenant_id FK
        uuid payment_transaction_id FK
        uuid maker_user_id FK
        uuid checker_user_id FK
        bigint refund_amount_kobo
        text status
    }
    settlement_batches {
        uuid id PK
        uuid tenant_id FK
        text counterparty_type
        text provider_code
        bigint net_settlement_kobo
        text status
    }
    reconciliation_exceptions {
        uuid id PK
        uuid tenant_id FK
        uuid settlement_batch_id FK
        uuid payment_transaction_id FK
        text exception_category
        bigint variance_kobo
        text status
    }
    notification_templates {
        uuid id PK
        uuid tenant_id FK
        text template_key
        text channel
        int version_number
    }
    notification_deliveries {
        uuid id PK
        uuid tenant_id FK
        uuid template_id FK
        uuid recipient_user_id FK
        text status
        int attempt_count
    }
    async_exports {
        uuid id PK
        uuid tenant_id FK
        uuid requested_by_user_id FK
        text export_type
        int suppression_floor_k
        text status
    }
    audit_events {
        uuid id PK
        uuid tenant_id FK
        uuid actor_user_id FK
        text action_code
        text entity_type
        uuid entity_id
        timestamptz occurred_at_utc
    }
    outbox_events {
        uuid id PK
        uuid tenant_id FK
        text event_type
        text status
        int attempt_count
        timestamptz next_retry_at_utc
    }
```

---

## 4. Relationship Cardinality Summary Table

| Parent Entity | Child Entity | Cardinality | Optionality / Governance Note |
|---|---|---|---|
| `tenants` | `institution_org_units` / `students` / `programmes` / `screening_orders` | `1 : N` | Strict composite `(tenant_id, id)` FK on every child table. |
| `users` | `tenant_memberships` | `1 : N` | Supports multi-tenant / multi-role staff (`FR-003`) with explicit context switching. |
| `users` | `students` | `1 : 0..1` | Pre-imported cohort student row exists before account activation (`FR-015`, `FR-016`). |
| `programmes` | `programme_versions` | `1 : N` | Only one active published version at a time; prior versions stay immutable & pinned. |
| `programme_versions` | `programme_lab_assignments` | `1 : N` | Must include >= 1 primary lab and >= 1 confirmatory pathway lab before publishing (`FR-012`). |
| `partner_labs` | `lab_locations` / `provider_credentials` | `1 : N` | Shared global pool; no direct tenant FK until bound via `programme_lab_assignments`. |
| `students` | `student_authorisations` | `1 : N` | New row per notice version; prior signed rows never overwritten (`FR-018`). |
| `slot_templates` | `appointment_slots` | `1 : N` | Materialised discrete time windows carrying `capacity` & `booked_count`. |
| `appointment_slots` | `appointments` | `1 : N` | Bounded by `SUM(active) == booked_count <= capacity` (`FR-025`). |
| `screening_orders` | `appointments` | `1 : N` | History preserved across reschedules/no-shows/recollections; at most **1 active** via partial unique index. |
| `screening_orders` | `specimens` | `1 : N` | Usually `1`; `> 1` only when rejected specimen requires recollection (`FR-031`). |
| `specimens` | `chain_of_custody_events` | `1 : N` | Strictly append-only from collection through referral receipt (`FR-032`). |
| `screening_orders` | `results` | `1 : N` | Preliminary screening + linked confirmatory record (`parent_result_id`) (`FR-037`). |
| `results` | `result_versions` | `1 : N` | Immutable append-only versions supporting amendments (`FR-038`). |
| `result_versions` | `result_releases` | `1 : N` | Student-first + policy-permitted recipients only (`FR-039`). |
| `fee_schedules` | `invoices` | `1 : N` | Invoice pins exact `fee_schedule_id` snapshot at creation (`FR-041`). |
| `invoices` | `payment_transactions` | `1 : N` | Supports failed retry attempts; strictly 1 settled capture per invoice. |
| `ledger_journals` | `ledger_entries` | `1 : 2..N` | Deferred trigger enforces `COUNT(*) >= 2` and `SUM(DEBIT) == SUM(CREDIT)` (`FR-043`). |
| `ledger_journals` | `ledger_journals` (`reversal_of`) | `0..1 : 0..N` | Original posted journal untouched; partial/full refunds post offsetting journals. |
| `settlement_batches` | `reconciliation_exceptions` | `1 : N` | Tracks unmatched webhooks, variances, and disputes until dual-control closure. |
