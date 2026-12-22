# AP Care — Phase 4 Delivery Report (Financial Integrity & Double-Entry Ledger: M09)

**Status:** COMPLETE — VERIFIED LOCALLY AGAINST LIVE POSTGRESQL 16 (PENDING REMOTE CI & FOUNDER APPROVAL)  
**Branch:** `phase-4-finance-ledger` (branched off `main` @ `65f7cad` after merging Phase 3 + updated `README.md` @ `4c937a4`)  
**Preserved Ancestor Checkpoints:**
- Original Phase 1 checkpoint: `3fba277a50c7462d6fd175a9597547db5271ddec` (intact in `main` ancestry)
- Phase 1b merged into `main`: `fbcc9b7`
- Phase 2 merged into `main`: `ddbe4bc`
- Phase 3 + updated `README.md` merged into `main`: `4c937a4` (`4c937a42196c17dd3e37ccd8b5656046577a8878`)
- Central Hub + Phase 4 CI trigger on `main`: `65f7cad`

**Synthetic-Data Compliance (`WNT-006`):** 100% synthetic sandbox fixtures (`TEN-SYN-A`, `TEN-SYN-B`, `sandbox_paystack`, `sandbox_monnify`, `sandbox_flutterwave`, `sandbox_remita`, `https://sandbox-checkout.apcare.invalid/...`). Zero live PSP credentials, zero real card data (PAN/CVV/PIN strictly rejected), zero hardcoded AE-FUNAI `₦30,000` or `30/70` splits (`DEC-004`, `WNT-003`), and zero outcome-linked pricing (`WNT-002`, ESLint-enforced zero imports from `m08-results`).

---

## 1. Scope Delivered

### 1.1 Shared Error Codes, Policy Engine & Raw-Body HMAC Parser
- Added 9 canonical Phase 4 error codes (`packages/shared/src/errors/error-codes.ts`):
  - `ERR_CARD_DATA_REJECTED`, `ERR_CLIENT_AMOUNT_REJECTED`, `ERR_OUTCOME_PRICING_FORBIDDEN`, `ERR_FEE_SPLIT_IMBALANCE`, `ERR_LEDGER_IMBALANCE`, `ERR_LEDGER_IMMUTABLE`, `ERR_WEBHOOK_SIGNATURE_INVALID`, `ERR_REFUND_EXCEEDS_ORIGINAL`, `ERR_RECON_VARIANCE_UNRESOLVED`.
- Extended `PolicyEngine` (`apps/api/src/shared/security/policy.engine.ts`) with `finance:fee_schedule_manage`, `finance:fee_schedule_read`, `finance:invoice_create`, `finance:payment_initiate`, `finance:payment_read`, `finance:ledger_read`, `finance:refund_request`, `finance:refund_decide`, and `finance:reconcile`.
- Added `apps/api/src/shared/http/raw-body.ts` (`registerRawBodyJsonParser`) wired in `apps/api/src/main.ts` after `app.init()` so `PaymentWebhookController` verifies constant-time HMAC-SHA512 over exact raw request bytes without affecting normal JSON parsing.

### 1.2 Database Migration `0006_phase4_finance_ledger.sql` & Drizzle Schema
- Added **10 new operational tables** bringing **`FORCE ROW LEVEL SECURITY` to `37 / 37`** operational tables (zero `DELETE`/`TRUNCATE` grants on `ally_app_rw`):
  1. `chart_of_accounts` (seeded idempotently with all 16 canonical accounts from `FINANCIAL_LEDGER_DESIGN.md` §2)
  2. `fee_schedules` (`gross_amount_kobo BIGINT`, `CHECK (sum of *_bps = 10000)`, `trg_fee_schedules_freeze_active`)
  3. `invoices` (server-calculated kobo, `student_user_id` acyclic RLS, idempotency unique index)
  4. `payment_transactions` (hosted checkout only, zero PAN/CVV/PIN columns, globally unique `provider_reference`)
  5. `webhook_events` (strictly append-only, `UNIQUE (provider_code, provider_event_id)`, `trg_webhook_events_immutable`)
  6. `ledger_journals` (immutable once `posted`, `UNIQUE (tenant_id, source_event_type, source_event_id)`, **deferred `CONSTRAINT TRIGGER trg_ledger_journals_balanced`**)
  7. `ledger_entries` (strictly append-only, `amount_kobo BIGINT > 0`, **deferred `CONSTRAINT TRIGGER trg_ledger_entries_balanced`**)
  8. `refund_requests` (Maker/Checker SoD trigger `trg_refund_requests_maker_checker_sod`)
  9. `reconciliation_exceptions` (Maker/Checker SoD trigger `trg_recon_exceptions_sod`)
  10. `settlement_batches` (`CHECK (status <> 'approved_payout' OR variance_kobo = 0)` + Maker/Checker SoD trigger `trg_settlement_batches_sod`)
- Created `packages/db/src/schema/m09-finance.ts` using `bigint(..., { mode: "bigint" })` for all `*_kobo` columns.
- Extended `packages/db/src/seed/synthetic.seed.ts` idempotently from `14` → **`17` synthetic users** (`syn.ops.fin1`, `syn.ops.fin2`, `syn.uni.finance`).

### 1.3 `M09` Finance Module (`apps/api/src/modules/m09-finance/`)
- **Strict ESLint Boundary Confirmed:** Zero imports from `m08-results` (`GATE_LINT_EXIT=0`). Pure `domain/finance.policy.ts` has zero NestJS/Drizzle imports.
- **Vendor-Neutral PSP Layer:** `PaymentGatewayPort` + `SandboxPspAdapter` (refuses to activate if `APP_ENV === "production"`).
- **12 New Canonical OpenAPI 3.1 Endpoints** (total **`64` canonical paths**, zero legacy `/api/v1/university/*` paths, zero drift):
  - `GET` / `POST /api/v1/ops/finance/fee-schedules`
  - `POST /api/v1/student/invoices`
  - `POST /api/v1/student/payments/initiate`
  - `GET /api/v1/student/payments/{txnId}/status`
  - `POST /api/v1/webhooks/payments/{provider}` *(HMAC-SHA512 raw-body auth — no browser AuthGuard/CSRF)*
  - `GET /api/v1/ops/finance/ledger/journals` *(includes tenant trial balance delta)*
  - `POST /api/v1/ops/finance/refunds` *(Maker)* & `POST /api/v1/ops/finance/refunds/{id}/decision` *(Checker != Maker)*
  - `POST /api/v1/ops/finance/reconciliation/runs`, `GET /api/v1/ops/finance/reconciliation/exceptions`, `PATCH /api/v1/ops/finance/reconciliation/exceptions/{id}`
  - `POST /api/v1/ops/finance/settlement-batches/{id}/approve` *(0 kobo variance + Checker != Maker)*

---

## 2. Local Verification Gate Results (Live PostgreSQL 16 + Redis)

Command run: `run-phase4-verify.ps1` (Docker Compose PostgreSQL 16 on `127.0.0.1:55432`, `REQUIRE_DB_TESTS=true`, clean `.next` build).

| Gate | Command / Check | Result | Exit Code |
|---|---|---|---|
| Production Build | `pnpm -r --sort build` (`shared`, `db`, `web`, `api`) | PASS | `0` |
| OpenAPI Generate | `node ./apps/api/dist/openapi/generate.js --write` | PASS (`64` paths) | `0` |
| Docker Health | `docker compose up -d postgres redis` | PASS (`postgres=healthy, redis=healthy` in `6s`) | `0` |
| Fresh Migration | `pnpm db:migrate` (`0001..0006`) | PASS (6 applied) | `0` |
| Migration Idempotency | `pnpm db:migrate` (rerun) | PASS (0 new applied) | `0` |
| Synthetic Seed | `pnpm db:seed:synthetic` | PASS (`2` tenants, `17` users, `3` labs) | `0` |
| Seed Idempotency | `pnpm db:seed:synthetic` (rerun) | PASS (idempotent) | `0` |
| Full Test Suite (`REQUIRE_DB_TESTS=true`) | `pnpm -r test` | PASS (`63/63`, `0` skipped) | `0` |
| `FORCE RLS` Inventory | `pg_class` check excluding `schema_migrations` | PASS (`37 / 37`) | `0` |
| Teardown | `docker compose down -v` | PASS | `0` |
| ESLint | `pnpm lint` *(incl. `m09-finance` ↛ `m08-results` rule)* | PASS | `0` |
| TypeScript Strict Check | `pnpm typecheck` | PASS | `0` |
| OpenAPI Drift Check | `pnpm openapi:check` | PASS (zero drift) | `0` |
| Production Dependency Audit | `pnpm audit --prod --audit-level=high` | PASS (`0` high/critical; `2` moderate) | `0` |

### Test Breakdown (`63/63 PASS`, `0` failed, `0` skipped)
- `@ap-care/shared`: `5/5`
- `@ap-care/web`: `4/4`
- `@ap-care/db`: `11/11` (live PG16 — **`37/37 FORCE RLS`**, deferred balance trigger rejecting unbalanced posted journal with `ERR_LEDGER_IMBALANCE`, `fee_schedules` `10,000 bps` `CHECK`, `settlement_batches` zero-variance `CHECK`, Maker/Checker SoD trigger, append-only `webhook_events`/`ledger_entries` denials)
- `@ap-care/api`: `43/43` across 13 test files:
  - `phase4-finance-domain.test.ts`: `5/5`
  - `phase4-finance.integration.test.ts`: `1/1` (`2377ms`) — verifies `422 ERR_OUTCOME_PRICING_FORBIDDEN`, `422 ERR_FEE_SPLIT_IMBALANCE`, `422 ERR_CLIENT_AMOUNT_REJECTED`, `422 ERR_CARD_DATA_REJECTED`, `401 ERR_WEBHOOK_SIGNATURE_INVALID` on tampered HMAC, **5-way parallel identical webhook replay (`1` `settled`, `4` `duplicate`)**, distinct `eventId` replay (`already_settled`), `422 ERR_REFUND_EXCEEDS_ORIGINAL`, Maker self-approval block (`403 ERR_DUAL_CONTROL_VIOLATION`), distinct Checker `500,000 kobo` proportional partial refund reversal journal, **`trialBalanceDeltaKobo === "0"`** across `3` immutable journals, amount-mismatch webhook creating `reconciliation_exceptions`, non-zero variance settlement approval block (`409 ERR_RECON_VARIANCE_UNRESOLVED`), and balanced zero-variance payout approval!
  - `phase3-clinical-workflows.integration.test.ts`: `1/1` (`4100ms`) — zero regression
  - `phase2-workflows.integration.test.ts`: `1/1` (`4856ms`) — zero regression
  - `api-security-persistence.integration.test.ts`: `5/5` + 8 remaining unit/contract suites (`30/30`)

---

## 3. Defects Caught & Fixed During Verification

1. `apps/api/src/shared/http/raw-body.ts:18` & `apps/api/src/main.ts:68-70`: Fixed Fastify request cast and moved `registerRawBodyJsonParser(app)` immediately after `await app.init()` (avoiding Fastify's duplicate `application/json` parser error during Nest initialization).
2. `apps/api/src/modules/m09-finance/domain/finance.policy.ts:147`: Switched `let labKobo` → `const labKobo` (`prefer-const`).
3. **`packages/db/drizzle/migrations/0006_phase4_finance_ledger.sql:506-520` & `apps/api/src/modules/m09-finance/infrastructure/finance.repository.ts:364-398`:** Real PostgreSQL RLS webhook ingress fix — PostgreSQL evaluates both `SELECT` and `UPDATE` `USING` policies on `SELECT ... FOR UPDATE`. Split webhook lookup into (a) plain `SELECT tenant_id` under internal `SYSTEM_WORKER`, (b) `SET LOCAL app.current_tenant_id`, and (c) strictly tenant-scoped `SELECT ... FOR UPDATE` — keeping `pay_txns_update` locked strictly to `tenant_id`!

---

## 4. Residual Notes & Next Steps

- **Webhook `processing_status` audit note:** `webhook_events` records `processing_status: 'processed'` on initial claim because the table is strictly append-only; actual resolution outcome (`settled`, `already_settled`, `amount_mismatch`, `failed`, `unknown_reference`) is logged immutably in `audit_events` and returned to the caller.
- **No Phase 5+ scope started:** `M10` (Comms/DLQ), `M11` (`k`-Suppressed Dashboards/Exports), `M12` (Support/CAPA/Break-Glass UI), Redis-backed rate limits (`R-01`), `worker.ts` BullMQ relay (`R-03`), Next.js session middleware (`R-04`), and full 50-screen UI remain pending explicit founder approval.
- **Stop condition respected:** Do **not** merge `phase-4-finance-ledger` into `main` or begin Phase 5 until remote CI passes and explicit founder approval is granted.
