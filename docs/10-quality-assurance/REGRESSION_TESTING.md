# Ally Care — Regression Testing Strategy

| Field | Value |
|---|---|
| **Document ID** | `QA-007` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Tech Lead & QA Lead |
| **Source References** | `SRC-001` (Sections 3, 5–6, 8–16) |
| **Dependencies** | [`QA_STRATEGY.md`](QA_STRATEGY.md), [`TEST_STRATEGY.md`](TEST_STRATEGY.md), [`TEST_CASE_CATALOG.md`](TEST_CASE_CATALOG.md), [`SECURITY_TEST_CASES.md`](SECURITY_TEST_CASES.md), [`ACCESSIBILITY_TESTING.md`](ACCESSIBILITY_TESTING.md), [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](PERFORMANCE_AND_LOAD_TEST_STRATEGY.md) |

---

## 1. Purpose

Healthcare coordination platforms fail catastrophically when a routine refactor silently loosens a tenant filter, breaks a double-entry rounding rule, drops an audit emit, or lets a preliminary positive render like a final diagnosis. This document defines **risk-tiered regression suites**, the **always-on invariants** that run on every change, **OpenAPI contract-drift guards**, and **expand/contract database migration verification**.

---

## 2. Risk-Tiered Regression Suites

| Suite Tier | Trigger | Runtime Target (`PROPOSED`) | Included Scope | Blocking Behaviour |
|---|---|---|---|---|
| **Tier 0 — Smoke Suite** | Post-deploy check on Staging / Pilot canary; rapid hotfix check | `< 3 min` | `/health/live`, `/health/ready`, auth sign-in/MFA challenge, `SYNTHETIC` banner check (non-prod), role workspace bootstrap (`STU`, `LAB`, `UNI`, `OPS`, `QA`), read-only DB/ledger balance probe, `TC-SEC-03` spot check. | Fails deploy automatically; triggers rollback alert. |
| **Tier 1 — PR Gate** | Every pull request targeting `main` / release branch | `5–10 min` | Static hygiene (secrets, lint, module boundary, hardcoded fee/enum guard) + all **Always-On Invariants** (Section 3) + affected module unit/integration tests + OpenAPI contract lint + migration expand/rollback test (if schema touched) + Playwright smoke + `axe-core` on changed routes. | **Hard merge block** (0 bypasses on Tier 1 invariants). |
| **Tier 2 — Nightly Full** | Scheduled nightly against `main` + Staging | `20–35 min` | Full `TC-DOM-01`–`25`, full `TC-FIN-01`–`12`, full `TC-SEC-01`–`22`, full 50-screen `axe-core` sweep, complete Playwright desktop + 360px/3G mobile E2E matrix, OWASP ZAP baseline scan, flaky-test tracker update. | Alerts engineering channel on failure; `P0/P1` failure must be triaged before next business day cut. |
| **Tier 3 — Pre-Release** | Every release candidate tag (Gate A / Production Pilot Gate B / major releases) | `1–2 days` (incl. manual checks) | Tier 2 clean run + full manual exploratory sweep + `TC-ACC-03`–`10` (keyboard, NVDA, Android TalkBack, reflow, non-colour) + `TC-PERF-01`–`07` (load/burst/contention/replay/isolation) + DR restore drill (Gate B / quarterly) + independent pentest verification (Gate B). | Blocks Go/No-Go sign-off in [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md). |
| **Tier 4 — Post-Incident** | Immediately after any `P0`/`P1` production or staging incident fix | `< 4 hrs` post-fix | Incident-reproducing **new permanent regression test** added to Tier 1/Tier 2 + targeted blast-radius tests across adjacent modules + `TC-SEC` / `TC-FIN` full re-run if auth, tenancy, clinical, or ledger touched. | Incident cannot transition to *Closed / Resolved* without a committed failing-then-passing regression test. |

---

## 3. Always-On Invariant Suite (Runs on Every PR — Non-Negotiable)

Regardless of which folder or feature a PR touches, the following **6 core invariant suites** execute unconditionally because regressions in these areas frequently originate from seemingly unrelated shared helpers, ORM upgrades, middleware ordering changes, or cache refactors:

| # | Invariant Suite | What It Guarantees | Core Test Refs |
|---:|---|---|---|
| **1** | **Multi-Tenant Isolation & RLS Pool Safety** | Every tenant-scoped API, filter, export, cache key, and pooled DB connection isolates `TEN-SYN-A` from `TEN-SYN-B`; zero cross-tenant leakage after connection reuse. | `TC-SEC-01`, `TC-SEC-02`, `TC-SEC-03` |
| **2** | **RBAC / ABAC, MFA & Clinical Boundary** | Server enforces role, active MFA, credential expiry, Break-Glass separation, University aggregate default, and Ops no-blanket-clinical-access independently of UI. | `TC-SEC-04`–`07`, `TC-SEC-10`, `TC-DOM-12`, `TC-DOM-16` |
| **3** | **Immutable Balanced Double-Entry Ledger** | `SUM(debits) == SUM(credits)` (0 kobo variance), immutable journals (no `UPDATE`/`DELETE`), exact `10,000 bps` splits, zero hardcoded `₦30,000` / `30/70`, outcome-neutral fees, zero PAN/CVV. | `TC-FIN-01`, `TC-FIN-10`, `TC-FIN-11`, `TC-FIN-12` |
| **4** | **9-Stage Screening State Machine & Safety** | Rejects illegal transitions, blocks definitive labels on preliminary screens, enforces MLS dual-control, preserves `v1` on correction, auto-routes `presumptive_positive` → confirmatory, asserts **zero** automated disciplinary/expulsion hooks. | `TC-DOM-01`–`08` |
| **5** | **Payment Webhook Signature & Idempotency** | Rejects forged/stale HMAC signatures, ignores browser redirect as proof, guarantees 1 ledger post under 5× duplicate & out-of-order replays. | `TC-FIN-02`–`05`, `TC-SEC-21` |
| **6** | **PHI-Redaction, URL & Template Privacy Scan** | Scans structured logs, URLs, `<title>` tags, mock analytics, and SMS/email outbox bodies for sentinel canary tokens, auth secrets, matric numbers, and raw result enums. | `TC-SEC-19`, `FR-045` |

---

## 4. API Contract-Drift Verification

API drift between backend handlers, the published OpenAPI 3.1 specification, and frontend/mobile consumers causes silent breakage in RBAC, validation, and financial payloads.

### 4.1 Automated CI Checks (`PROPOSED`: Spectral + Schemathesis / Response Validator)
1. **Spec Linting:** OpenAPI 3.1 YAML passes structural & style rules (every operation declares `security`, tenant scoping, standard error responses `401`/`403`/`409`/`422`, pagination caps, and explicit enum values).
2. **Runtime Schema Conformance:** Every Supertest / integration response is validated against the declared OpenAPI response schema — failing immediately if an undocumented field appears (prevents accidental PHI leaks like returning `result_value` in an Ops endpoint!).
3. **Breaking-Change Diff:** Compare PR OpenAPI spec against `main` baseline; flag removed endpoints, narrowed request enums, newly required fields, or changed status codes unless versioned (`/api/v2`) or explicitly approved via ADR.
4. **Property-Based Negative Fuzzing (Nightly):** Run Schemathesis against staging sandbox endpoints injecting missing auth headers, unexpected JSON keys (mass-assignment), boundary integers (negative kobo, huge page size), and invalid enum strings.

---

## 5. Database Schema Migration, Expand/Contract & Rollback Testing

Zero-downtime safety and immutable health/financial history require strict migration discipline:

### 5.1 Expand / Contract Rule (No Destructive Single-Step Deploys)
- **Phase A — Expand:** Add nullable columns, new tables, or additive indexes (using non-blocking index creation where supported) compatible with *both* old (`vN`) and new (`vN+1`) application code.
- **Phase B — Backfill & Dual-Write:** Idempotent batched backfill script populates historical rows in small chunks without locking clinical/booking tables; verify parity counts and ledger sums (`0 kobo` variance).
- **Phase C — Contract (Separate Later Release):** Remove deprecated column/constraint only after `vN` is fully retired and rollback window has closed. **Never** run `DROP TABLE` / `DROP COLUMN` containing audit, consent, result-version, or ledger history!

### 5.2 Automated CI Migration Check (Whenever `migrations/` Changes)
1. **Clean Up:** Apply all migrations from scratch on empty Testcontainers PostgreSQL.
2. **Upgrade Path:** Seed baseline `vN` synthetic fixtures (including historical orders, `result_versions`, `audit_log`, and posted `ledger_journals`), apply PR's new migrations, and run full **Always-On Invariant Suite** proving historic records remain valid and queryable.
3. **Backward Compatibility / Rollback Test:** Verify `down` migration (where safe/non-destructive) cleanly reverts schema without orphan locks, OR — for forward-only immutable migrations — verify the previous app version (`vN`) continues passing smoke tests against the expanded schema (`vN+1`).
4. **RLS & Privilege Audit:** Confirm every newly created tenant-scoped table automatically enables **Row-Level Security (`FORCE ROW LEVEL SECURITY`)** and denies `UPDATE`/`DELETE` on append-only tables (`audit_log`, `ledger_journals`, `result_versions`, `chain_of_custody_events`).

---

## 6. Risk-Based Change-to-Regression Mapping

Use this quick matrix during PR triage to guarantee targeted depth beyond Always-On Invariants:

| Touched Area | Additional Mandatory Regression Checks |
|---|---|
| `M01` Auth / Sessions / MFA | `TC-SEC-10`, `11`, `12`, `13`; `TC-ACC-09` (paste/autofill login & OTP) |
| `M02` Tenants / RLS / Config | `TC-SEC-03`, `TC-DOM-14`, `TC-DOM-24`, `TC-PERF-07` spot check |
| `M03` Programmes / `M04` Onboarding | `TC-DOM-10`, `13`, `19`, `20`; `TC-SEC-09` (EICAR upload) |
| `M05` Providers / Credentials | `TC-DOM-12`, `TC-SEC-08`, `TC-SEC-09` |
| `M06` Scheduling / Slots | `TC-DOM-09` (50-way booking race), `21` (WAT cutoff), `22`, `23`; `TC-PERF-05` if lock/query changed |
| `M07` Screening / `M08` Results | `TC-DOM-01`–`08`, `11`, `17`, `18`; `TC-ACC-10` (presumptive copy) |
| `M09` Finance / Ledger / PSP | `TC-FIN-01`–`12`; `TC-SEC-21`; `TC-PERF-06` if webhook/idempotency changed |
| `M10` Notifications / Templates | `TC-SEC-19`, DLQ retry & backoff integration tests |
| `M11` Dashboards / Exports | `TC-DOM-14`, `15`; `TC-SEC-04`, `08`; `EXPLAIN` plan check; `TC-PERF-04` if aggregate SQL changed |
| `M12` Audit / Support / CAPA / Break-Glass | `TC-DOM-25`; `TC-SEC-05`, `06`, `14` |
| Shared UI Tokens / Layout / CSS | `TC-ACC-01`, `02`, `03`, `06`, `07`, `08` + 360px mobile Playwright sweep |

---

## 7. Maintenance & Suite Hygiene

- Quarterly review trims redundant low-value UI tests that duplicate faster domain/contract coverage while keeping Tier 1 invariant tests intact.
- Every newly discovered defect root cause triggers one short question in triage: *"Which layer should have caught this fastest?"* — placing the regression test at the **lowest reliable layer** (Unit/Domain before E2E) keeps CI fast and trustworthy.
