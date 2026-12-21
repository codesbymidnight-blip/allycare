---
name: ally-quality-assurance
description: "Designs Ally Care's multi-layer QA strategy, canonical test-case catalogues (TC-DOM/SEC/FIN/ACC/PERF-xx), Playwright/axe-core accessibility checks, k6 load testing, and release-gate verification checklists."
---

# Ally Care — Quality Assurance Skill

## Purpose

Establish rigorous, automated, risk-based verification proving Ally Care's clinical safety, multi-tenant isolation, financial ledger correctness, WCAG 2.2 AA accessibility, low-bandwidth resilience, and performance targets (`500` concurrent-session provisional target) — without permitting untested releases or live student data in test suites.

## When to Use (Trigger Conditions)

- Authoring or updating `TEST_CASE_CATALOG.md`, `ACCEPTANCE_CRITERIA.md`, `SECURITY_TEST_CASES.md`, or `REGRESSION_TESTING.md`.
- Planning unit, integration (PostgreSQL/RLS/Redis via Testcontainers), contract (OpenAPI 3.1), E2E (Playwright), accessibility (`axe-core` + manual screen-reader/keyboard), or load/contention (`k6`) tests.
- Building release checklists (`RELEASE_CHECKLIST.md`) for Gate A (dev start), Staging, Gate B (live pilot), or post-pilot releases.
- Reviewing defect severity triage, clinical-safety regression gates, or evidence packets.

## Required Reading (Doc References)

- [`QA_STRATEGY.md`](../../../docs/10-quality-assurance/QA_STRATEGY.md) & [`TEST_STRATEGY.md`](../../../docs/10-quality-assurance/TEST_STRATEGY.md).
- [`TEST_CASE_CATALOG.md`](../../../docs/10-quality-assurance/TEST_CASE_CATALOG.md) & [`ACCEPTANCE_CRITERIA.md`](../../../docs/10-quality-assurance/ACCEPTANCE_CRITERIA.md).
- [`SECURITY_TEST_CASES.md`](../../../docs/10-quality-assurance/SECURITY_TEST_CASES.md) & [`SECURITY_TEST_PLAN.md`](../../../docs/09-security-and-compliance/SECURITY_TEST_PLAN.md).
- [`ACCESSIBILITY_TESTING.md`](../../../docs/10-quality-assurance/ACCESSIBILITY_TESTING.md) & [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](../../../docs/10-quality-assurance/PERFORMANCE_AND_LOAD_TEST_STRATEGY.md).
- [`REGRESSION_TESTING.md`](../../../docs/10-quality-assurance/REGRESSION_TESTING.md) & [`RELEASE_CHECKLIST.md`](../../../docs/10-quality-assurance/RELEASE_CHECKLIST.md).

## Step-by-Step Procedure

1. **Assign canonical test IDs by risk layer:**
   - **`TC-DOM-xx`** — Clinical & domain invariants (preliminary ≠ definitive, mandatory confirmatory path, `confirmed_negative` override, immutable amendments, CoC append-only, zero automated adverse actions, final-slot `FOR UPDATE` race).
   - **`TC-SEC-xx`** — Multi-tenancy & security (cross-tenant IDOR, tampered `tenant_id`, unassigned lab queue probe, tiny-pool RLS bleed test, Redis key isolation, export revocation at download, Ops blanket clinical denial, break-glass dual control, small-group suppression `k`).
   - **`TC-FIN-xx`** — Financial integrity (balanced double-entry kobo trigger, odd-kobo rounding, duplicate/replayed HMAC webhook, underpayment mismatch, refund reversal journal, payout maker-checker, zero outcome-linked fees).
   - **`TC-ACC-xx`** — Accessibility & UX (WCAG 2.2 AA contrast incl. `#54C1C9` ban on light surfaces, keyboard-only navigation, focus trap/return, screen-reader labels, `360px` mobile viewport, no colour-only status, stigma-free wording).
   - **`TC-PERF-xx`** — Load & resilience (provisional `500` concurrent sessions, burst booking final-slot race, slow 3G throttling, queue retry/DLQ recovery, backup/PITR restore drill).
2. **Require exact structured fields per test case:** ID, Linked `FR`/`NFR`/`US`, Priority (`Blocker`/`Critical`/`High`/`Medium`), Preconditions (synthetic fixtures only!), Step-by-Step Actions, Expected Result (HTTP code, DB state, audit event, UI copy), Negative/Edge Case, Automation Layer (`Vitest`, `Supertest+Testcontainers`, `Playwright+axe`, `k6`, `Manual`), and Evidence Required.
3. **Prioritise release-blocking suites:** Treat any failure in `TC-SEC-01`–`10`, clinical-boundary `TC-DOM`, ledger balance/replay `TC-FIN`, or critical WCAG `TC-ACC` as an **automatic Release Blocker (`NO-GO`)**.
4. **Verify synthetic fixture hygiene:** Confirm seed data uses obviously fake names, synthetic IDs, test PSP keys, and non-routable emails/phones (`example.test`, fake test ranges).
5. **Enforce empirical evidence over assertions:** Never mark a checklist item `PASS` without naming the actual command, CI artefact, screenshot, k6 summary, or signed manual review report that proves it.
6. **Note stage gate:** During pre-development, write **test specifications and plans only** — do **not** create executable `.test.ts`, `.spec.ts`, or `k6` scripts until implementation is approved.

## Hard Guardrails / Prohibitions

- **Never** use real student records, live university rosters, or production payment keys in any test environment or fixture.
- **Never** mark a security, penetration-test, accessibility, backup-restore, or load-test gate `"PASSED"` without real executed evidence.
- **Never** waive cross-tenant isolation, presumptive-result labelling, zero-adverse-action, or unbalanced-ledger failures to hit a deadline.
- **Never** rely solely on automated `axe-core` scans for accessibility — include manual keyboard, zoom (`200%`/`400%`), and screen-reader checks.
- **Never** write executable test source files before Gate A implementation approval.

## Expected Outputs

- Structured `TC-DOM/SEC/FIN/ACC/PERF-xx` test case tables linked to `FR`/`NFR`/`US` IDs.
- Risk-based Test Matrix mapping module (`M01`–`M12`) × test layer × automation target.
- Go / No-Go Release Checklist noting required sign-off roles and verifiable evidence artefacts.

## Quality Checks / Exit Criteria

- All 15 non-negotiable rules (`SRC-001` §3) have at least one explicit positive + negative test case.
- Cross-tenant pooled-connection RLS bleed (`TC-SEC-04`) and duplicate webhook replay (`TC-FIN`) are explicitly covered.
- Provisional performance targets clearly labelled `PROVISIONAL` pending pilot traffic measurement.
- Zero live data references and zero fabricated test-pass claims.
