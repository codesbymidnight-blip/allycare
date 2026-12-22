# AP Care — Phase 4 Financial Security & RLS Matrix (All 37 Operational Tables)

**Migrations Covered:** `0001_phase1_foundations.sql` through `0006_phase4_finance_ledger.sql`  
**Verification Date:** `2026-12-22` (Live PostgreSQL 16 via Docker Compose `127.0.0.1:55432`)  
**Verified `FORCE RLS` Count:** **`37 / 37`** operational tables (`schema_migrations` excluded — zero runtime grants)  
**Monetary Representation:** Strict integer **`BIGINT` kobo (`NGN`)** everywhere — zero floats, zero negative signs, zero raw card fields

---

## 1. Phase 4 Tables, RLS Policies, Triggers & Grants (`0006`)

*(Phase 1/1b/2/3 tables #1–#27 remain active with `FORCE RLS` as documented in [`PHASE_2_SECURITY_AND_RLS_MATRIX.md`](PHASE_2_SECURITY_AND_RLS_MATRIX.md) and [`PHASE_3_CLINICAL_SECURITY_MATRIX.md`](PHASE_3_CLINICAL_SECURITY_MATRIX.md).)*

| # | Table | Classification | RLS / `FORCE RLS` | `ally_app_rw` Grants | Key Policy / Guard / DB Invariant |
|---|---|---|---|---|---|
| 28 | `chart_of_accounts` | Global reference (16 accounts) | `true` / `true` | **`SELECT` ONLY** | Authenticated read; write strictly `OPS_SUPER_ADMIN`/`SYSTEM_WORKER`. |
| 29 | `fee_schedules` | Tenant-scoped (versioned) | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | **`chk_fee_split_sum_10000`** (`lab + inst + ally + tax = 10000`). **`trg_fee_schedules_freeze_active`** prevents editing active numbers. ZERO outcome columns; ZERO hardcoded AE-FUNAI defaults. |
| 30 | `invoices` | Tenant-scoped + Student-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | **`chk_invoices_due_math`** (`total_due_kobo = gross - waiver`). Acyclic `student_user_id` ownership check; partial unique `idempotency_key`. |
| 31 | `payment_transactions` | Tenant-scoped + Student-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | ZERO PAN/CVV/PIN columns. Globally unique `provider_reference`. `pay_txns_select` allows narrow `SYSTEM_WORKER` lookup solely to resolve `tenant_id` during HMAC-verified webhook ingress; **`pay_txns_update` remains strictly tenant-scoped**. |
| 32 | `webhook_events` | Global/tenant (append-only) | `true` / `true` | **`SELECT, INSERT` ONLY** *(no `UPDATE`/`DELETE`)* | **`UNIQUE (provider_code, provider_event_id)`** + **`trg_webhook_events_immutable`** (`fn_reject_mutation`). Stores SHA-256 payload digest only. |
| 33 | `ledger_journals` | Tenant-scoped (immutable once `posted`) | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | `UNIQUE (tenant_id, source_event_type, source_event_id)`. **`trg_ledger_journals_immutable`** freezes posted journals permanently. **Deferred `CONSTRAINT TRIGGER trg_ledger_journals_balanced`** rejects `ERR_LEDGER_IMBALANCE` on commit. |
| 34 | `ledger_entries` | Tenant-scoped (append-only) | `true` / `true` | **`SELECT, INSERT` ONLY** *(no `UPDATE`/`DELETE`)* | `amount_kobo BIGINT > 0`, explicit `DEBIT`/`CREDIT`, 8 canonical component tags. **`trg_ledger_entries_immutable`** + **deferred `CONSTRAINT TRIGGER trg_ledger_entries_balanced`**. |
| 35 | `refund_requests` | Tenant-scoped (dual control) | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | **`trg_refund_requests_maker_checker_sod`** (`42501 DUAL_CONTROL_VIOLATION` when `checker_user_id = maker_user_id`). |
| 36 | `reconciliation_exceptions` | Tenant-scoped (dual control) | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | **`trg_recon_exceptions_sod`** enforces distinct Checker != Maker. |
| 37 | `settlement_batches` | Tenant-scoped (dual control + 0-kobo gate) | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | **`chk_settlement_zero_variance_to_approve`** (`status <> 'approved_payout' OR variance_kobo = 0`) + **`trg_settlement_batches_sod`**. |

---

## 2. Cryptographic, Anti-Fraud & Architectural Controls Verified Live

- **Exact Raw-Byte HMAC-SHA512 Verification:** `registerRawBodyJsonParser(app)` preserves exact request bytes for `timingSafeEqual` HMAC check; tampered signatures return `401 ERR_WEBHOOK_SIGNATURE_INVALID` and record `signature_valid = false` without touching invoices or ledger tables.
- **2-Step Tenant-Scoped Webhook Locking:** `FinanceRepository.processVerifiedWebhook` performs (1) atomic `webhook_events` claim (`ON CONFLICT DO NOTHING`), (2) plain `SELECT tenant_id` under `SYSTEM_WORKER`, (3) `SET LOCAL app.current_tenant_id`, and (4) strictly tenant-scoped `SELECT ... FOR UPDATE` on `payment_transactions`. Proven live against **5-way parallel identical replay** (`1` `settled`, `4` `duplicate`) + distinct `eventId` replay (`already_settled`).
- **Outcome-Independent Pricing (Rule 11 / `WNT-002`):** ESLint forbids `m09-finance` from importing `m08-results` (`GATE_LINT_EXIT=0`), `fee_schedules` has zero outcome columns, and API rejects outcome keys (`422 ERR_OUTCOME_PRICING_FORBIDDEN`).
- **PCI SAQ-A Hygiene (`WNT-005`):** Hosted checkout only; raw card keys (`pan`, `cardNumber`, `cvv`, `pin`, expiry) rejected recursively (`422 ERR_CARD_DATA_REJECTED`).
- **Server-Calculated Amounts Only:** Client-supplied monetary overrides rejected (`422 ERR_CLIENT_AMOUNT_REJECTED`).
- **Zero-Variance Double-Entry Trial Balance (`FR-043`):** Deferred DB trigger guarantees `SUM(DEBIT) == SUM(CREDIT)` (`>= 2` lines) on every posted journal; verified live `trialBalanceDeltaKobo === "0"` after collection, split accrual, and `500,000 kobo` proportional partial refund reversal.
