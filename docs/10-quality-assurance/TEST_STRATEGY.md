# Ally Care — Test Strategy & Automation Architecture

| Field | Value |
|---|---|
| **Document ID** | `QA-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Tech Lead & QA Lead |
| **Source References** | `SRC-001` (Sections 1, 5, 8–14, 16), `SRC-002` |
| **Dependencies** | [`QA_STRATEGY.md`](QA_STRATEGY.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`REGRESSION_TESTING.md`](REGRESSION_TESTING.md), [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](PERFORMANCE_AND_LOAD_TEST_STRATEGY.md) |

> **Proposal Status Note:** Specific test frameworks, libraries, and CI tooling listed below are **`PROPOSED`** recommendations matched to a TypeScript/Node.js modular monolith posture (pending final tech-stack ADR sign-off). Do **not** install packages or scaffold repositories until pre-development approval gates close.

---

## 1. The 9-Layer Ally Care Testing Pyramid

Ally Care extends the classic unit/integration/E2E pyramid into **9 explicit verification layers** reflecting healthcare coordination, multi-tenancy, financial immutability, accessibility, and disaster recovery risks:

```mermaid
flowchart TD
    L9["9. DR & Restore Drills (Backups, Ledger Integrity, File Decryption)"]
    L8["8. Accessibility Testing (axe-core, Keyboard, NVDA/TalkBack, Reflow)"]
    L7["7. Performance & Load (k6: TC-PERF-01 to TC-PERF-07, EXPLAIN Plans)"]
    L6["6. Security & Tenant Isolation (IDOR, RLS, Webhook Replay, OWASP, PHI Scan)"]
    L5["5. E2E Browser Workflows (Playwright: 5 Workspaces, 360px/3G)"]
    L4["4. API Contract Verification (OpenAPI 3.1 + Schemathesis / Schema Checks)"]
    L3["3. Integration & Concurrency (Testcontainers PostgreSQL + Redis + Workers)"]
    L2["2. Domain & State-Machine Tests (9-Stage Lifecycle, Fee Splits, Suppression)"]
    L1["1. Unit Tests (Pure Functions, Minor-Unit Kobo Math, Validators, Redactors)"]
    L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7 --> L8 --> L9
```

| Layer | Purpose | Target Runtime (`PROPOSED`) | Trigger |
|---|---|---|---|
| **1. Unit** | Validate pure business logic: integer kobo math, `10,000 bps` split rounding, `+234` phone normalisation, `Africa/Lagos` WAT cutoff calculations, pseudonym ID format, log redactor regexes, prohibited-label checks. | `< 30 s` | Local watch + every PR |
| **2. Domain / State-Machine** | Verify the 9-stage screening lifecycle (`SRC-001` §8), programme lifecycle, dual-control MLS & refund rules, outcome-neutral pricing schema, credential-expiry gate, small-group suppression (`<k`), and zero automated disciplinary hooks — **with zero UI or DB mocks hiding real invariants**. | `< 60 s` | Every PR |
| **3. Integration & Concurrency** | Test repositories, PostgreSQL constraints, **Row-Level Security (RLS)** session variables & pool resets, append-only triggers (`audit_log`, `ledger_journals`, `result_versions`), Redis locks/queues, outbox workers, and parallel transaction races (`Promise.all` booking & webhook replay). | `2–5 min` | Every PR |
| **4. API Contract** | Validate every REST endpoint against the published OpenAPI specification: request/response schemas, HTTP status codes (`401`/`403`/`409`/`422`), strict rejection of unexpected mass-assignment or PAN/CVV fields, cursor pagination caps, and error envelope uniformity. | `1–2 min` | Every PR |
| **5. E2E Workflows** | Drive real Chromium/mobile-emulated flows across all 5 workspaces (`Student`, `Lab`, `University`, `Ops`, `QA`), verifying auth/MFA, role redirects, `SYNTHETIC DEMO DATA` banner, loading/empty/error/retry/denied states, and 360px throttled 3G resilience. | `5–12 min` | PR (smoke subset) + Nightly / Release (full) |
| **6. Security & Tenant Isolation** | Automated negative test suite executing cross-tenant tampering, IDOR, break-glass enforcement, privilege escalation, malware upload quarantine (`EICAR`), CSRF/XSS/SQLi/SSRF probes, URL/log PHI-leak assertions, and webhook HMAC/replay attacks. | `3–8 min` | Every PR (core) + Nightly + Pre-Release pentest |
| **7. Performance & Load** | Reproducible `k6` load profiles matching `TC-PERF-01`–`07` against production-like staging topology with 10,000 synthetic students, measuring p50/p95/p99 latency, DB pool wait, `EXPLAIN ANALYZE` plans, queue lag, and recovery behaviour. | `20–45 min` | Pre-Release / Major DB or query PR / Quarterly |
| **8. Accessibility (WCAG 2.2 AA)** | Automated `axe-core` + Lighthouse CI checks on core views and all 50 screens, paired with structured manual keyboard-only, contrast, colour-blindness, reduced-motion, `320px/400%` reflow, and NVDA/TalkBack audits. | Automated `2 min` + Manual per release | UI PR (`axe`) + Release (manual) |
| **9. DR & Restore Drills** | Execute full restore of encrypted DB dump + object-storage backup into an isolated ephemeral environment; verify row counts, `SUM(debits) == SUM(credits)`, audit chain continuity, and KMS decryption within target RTO/RPO. | `30–60 min` | Pre-Gate B + Quarterly thereafter |

---

## 2. Proposed Tooling Stack (`PROPOSED — PENDING ADR APPROVAL`)

All tooling favours open-source, low-cost, CI-native tools aligned with a bootstrapped team:

| Concern | Proposed Tool | Alternative / Fallback | Justification |
|---|---|---|---|
| **Unit & Domain Runner** | **Vitest** (or **Jest** if backend standardises on it) | Node test runner | Fast ESM/TypeScript execution, native coverage (`v8`/`istanbul`), clean snapshot & fake-timer controls for cutoff/TTL tests. |
| **HTTP / API Integration** | **Supertest** | Fastify `inject()` | Directly exercises middleware, auth guards, CSRF/headers, error envelopes, and status codes without port conflicts. |
| **Ephemeral Backing Services** | **Testcontainers** (PostgreSQL + Redis + MinIO/S3-compatible) | Docker Compose service containers in CI | Runs tests against real PostgreSQL RLS policies, triggers, unique constraints, and transactional locks — never SQLite fakes! |
| **API Contract Validation** | **OpenAPI 3.1** + **Schemathesis** (property-based fuzzing) / `openapi-response-validator` | Spectral lint + Prism mock | Detects drift between documented spec and runtime handlers; automatically fuzzes unexpected keys, bad enums, and missing auth headers. |
| **Browser E2E** | **Playwright** (Desktop Chrome + Mobile Android 360px emulation + network throttling) | Cypress | Multi-context isolation (simultaneous Student + Lab + Uni tabs), network throttling (simulated 3G), reliable auto-wait, trace viewer on failure. |
| **Accessibility Automation** | **`@axe-core/playwright`** + **Lighthouse CI** | pa11y | Embeds WCAG 2.2 AA rule checks directly into existing Playwright journeys plus performance/A11y budgets. |
| **Load & Concurrency Testing** | **k6** (JavaScript scripts versioned in repo) | Artillery / Locust | Lightweight binary, deterministic VU/RPS ramping, built-in thresholds, JSON/Grafana metric output, ideal for CI/staging burst tests. |
| **Static Security & Secrets** | **Gitleaks / TruffleHog** + **Semgrep** + **`npm audit` / Trivy** + **OWASP ZAP** (baseline scan in staging) | Snyk free tier / CodeQL | Blocks committed credentials/API keys, flags SQLi/XSS/SSRF antipatterns, scans container images, probes live staging headers/CSP. |
| **Mock Adapters & Webhook Signer** | Custom **in-repo typed Sandbox Adapters** + **deterministic HMAC-SHA256 webhook signer helper** | WireMock | Guarantees zero accidental calls to live PSP/SMS/email APIs; supports replay, delay, out-of-order, and invalid-signature injection. |

---

## 3. Environment Matrix

| Environment | Data Policy | External Integrations | Banner / Watermark | Access & Purpose |
|---|---|---|---|---|
| **Local Dev** | **100% Synthetic** (seeded subsets: 50–500 students) | Local fakes / Mailpit / mock PSP & SMS | `SYNTHETIC DEMO DATA` | Individual developer machines; unit, domain, local Testcontainers. |
| **CI Ephemeral** | **100% Synthetic** (created & destroyed per job) | Zero outbound internet; in-memory/sandbox mocks | `SYNTHETIC` | Automated PR/nightly gates; unit, domain, integration, contract, security, Playwright smoke. |
| **QA / Staging** | **100% Synthetic** (including 10,000-student cohort dataset) | Provider sandboxes only (PSP test keys, mock SMS sink, EICAR AV test path); unapproved gov flags = `false` | `SYNTHETIC DEMO DATA` (pinned banner + export watermark) | Full E2E, manual exploratory, A11y/TalkBack, OWASP ZAP baseline, exploratory demos. |
| **Perf / Load Staging** | **100% Synthetic** (10,000+ students, multi-tenant orgs, multi-lab slots) | Local high-speed stubs (so PSP rate limits don't distort DB/API benchmarks) | `SYNTHETIC LOAD TEST` | Isolated production-like topology for `TC-PERF-01`–`07` and DR restore drills. |
| **Production (Pilot)** | **Live Institutional / Student Data** (only after Gate B sign-off!) | Approved live PSP + contracted SMS/email; government/unapproved flags strictly `false` | None (live production badge/domain) | Read/write strictly gated by RBAC/MFA/RLS; zero QA destructive tests; synthetic smoke canary account only (if explicitly approved & isolated in dedicated test tenant). |

> **Hard Prohibition:** Copying, restoring, anonymising-on-the-fly, or exporting Production database rows into Local Dev, CI, QA, Staging, Load Staging, screenshots, or AI tools is a **`P0` security violation** (`WNT-006`, `NFR-004`).

---

## 4. Synthetic Fixture & Test Data Strategy

All automated and manual non-production testing runs from a **deterministic, version-controlled synthetic fixture generator** (`seed` constant produces identical repeatable datasets):

### 4.1 Core Seeded Fixtures
1. **Multi-Tenant Institutions (minimum 3 tenants):**
   - `TEN-SYN-A` (*Synthetic Pilot University Alpha* — active, `k=5` suppression floor, primary drug-screening programme `v1` published + `v2` drafted).
   - `TEN-SYN-B` (*Synthetic Polytechnic Beta* — active, separate fee schedule, separate cohort — used for **cross-tenant isolation assertions**).
   - `TEN-SYN-C` (*Synthetic College Gamma* — **suspended** tenant to verify login/booking block with preserved audit history).
2. **Independent Partner Laboratories (minimum 4 labs):**
   - `LAB-SYN-P1`: Verified primary screening lab assigned to `TEN-SYN-A` (active MLSCN-format dummy credentials + future expiry).
   - `LAB-SYN-C1`: Verified confirmatory referral lab (GC-MS / LC-MS/MS capability) assigned to `TEN-SYN-A`.
   - `LAB-SYN-EX`: Lab with **expired practitioner/facility credential** (verifies operational readiness block `FR-022`).
   - `LAB-SYN-U1`: Verified lab assigned strictly to `TEN-SYN-B` (verifies unassigned-lab HTTP `403` isolation against `TEN-SYN-A`).
3. **Synthetic Student Cohorts (scalable profiles):**
   - **Standard dev profile:** 100 synthetic students covering every workflow state (`invited`, `registered`, `eligibility_verified`, `exception_review`, `authorisation_recorded`, `payment_pending`, `verified_payment`, `waived`, `booked`, `attended`, `no_show`, `rejected_recollection`, `laboratory_processing`, `outcome_negative`, `outcome_presumptive_positive`, `confirmatory_required`, `confirmatory_authorised`, `released_scoped`, `disputed`, `corrected`, `record_closed`).
   - **Scale / Load profile (`TC-PERF-04`):** **10,000 synthetic students** across realistic Nigerian faculty/department hierarchies (including intentionally tiny `<5` student departments to test small-group suppression alongside large `500+` cohorts).
   - **Naming hygiene:** Clearly fictional markers (e.g., `syn.student.0001@example.invalid`, `+2348000000001`, matric format `SYN/2026/00001`) so no real person's email/phone ever receives accidental alerts (`RFC 2606` `.invalid` TLD).
4. **Configurable Fee Schedules (Zero Hardcoded Historic Defaults):**
   - `FEE-SYN-A1`: Example synthetic fee schedule summing cleanly to `10,000 bps` (e.g., intentional odd-kobo test case `₦10,001` or `100,001 kobo` to force remainder rounding tests!). Explicitly **not** `₦30,000` and **not** `30/70`.
   - `FEE-SYN-B1`: Distinct schedule for `TEN-SYN-B` proving multi-contract flexibility.
   - `FEE-SYN-WAIVER`: 100% sponsorship/waiver test schedule (`0 kobo` student due).
5. **Security & Special Test Payloads:**
   - **Deterministic Mock Webhook Signer:** Generates valid HMAC-SHA256 signatures, expired timestamps, tampered bodies, duplicate `event_id` replays, and out-of-order sequences (`refunded` before `settled`, `failed` after `succeeded`).
   - **Malware Test File:** Standard harmless **EICAR test signature** string (for verifying antivirus quarantine pipeline in `FR-015` / `FR-021`).
   - **CSV Injection Samples:** Roster cells starting with `=`, `+`, `-`, `@`, malformed UTF-8, duplicate matric IDs, and oversized files (`> max_mb`).
   - **Privacy Leak Canaries:** Unique synthetic sentinel strings (e.g., `CANARY_ANALYTE_TOKEN_99`, `CANARY_MATRIC_77`) asserted **absent** from URLs, server logs, SMS/email bodies, `<title>` tags, and analytics payloads.

---

## 5. CI Pipeline Gates & Flaky-Test Policy

### 5.1 Pull Request CI Stage Order (Fail-Fast)
1. **Static Hygiene (`< 1 min`):** Secrets scan (`gitleaks`), lint, type check, architecture module-boundary check, hardcoded-fee/prohibited-string guard (scans for accidental `30000` default seed or `confirmed_positive` preliminary enum).
2. **Unit & Domain State-Machine (`< 1 min`):** Full `TC-DOM` pure logic + `TC-FIN` rounding/invariant unit suites with branch coverage gate.
3. **Contract Lint (`< 30 s`):** OpenAPI spec lint + backward-compatibility check.
4. **Integration, DB/RLS & Concurrency (`2–5 min`):** Spin up Testcontainers PostgreSQL/Redis; run migrations up (+ rollback/expand check on schema PRs); run RLS tenant isolation, append-only constraint, booking-race, and webhook-replay tests.
5. **Security Negative Suite (`2–4 min`):** Core `TC-SEC` assertions + PHI-redaction log scan verifying zero canary leaks in captured stdout/JSON logs.
6. **E2E Smoke + `axe-core` (`3–6 min`):** Critical path Playwright checks + automated A11y scan on touched workspace routes.

### 5.2 Flaky-Test Policy (Zero Silent Erosion)
- **Tier 1 Invariant Tests (`tenancy`, `RBAC`, `ledger`, `state machine`, `webhook idempotency`, `PHI-leak scan`) are NEVER quarantined or skipped.** Any intermittent failure in a Tier 1 test indicates a potential race condition or RLS pool-leak bug and blocks merge until root-caused.
- **Non-Tier-1 E2E/UI Flakes:**
  1. Maximum **1 automatic retry** in CI; if a test passes only on retry, mark the run `WARN — FLAKY` and emit a tracking ticket.
  2. Any non-Tier-1 UI test failing intermittently `>= 2` times in 7 days may be moved to a separate `quarantine` suite **only** with an assigned owner and `<= 48 hr` SLA to fix or delete-and-replace.
  3. Quarantined tests still run nightly and are reviewed weekly in triage; **zero** tests stay quarantined past 14 days without Tech Lead sign-off.
- **Anti-Flake Engineering Rules:** Never use arbitrary `sleep()` timers (use deterministic fake clocks for cutoffs/TTLs and explicit Playwright/API state assertions); every test owns isolated tenant/entity IDs or runs inside a rolled-back/fresh fixture scope.

---

## 6. Test Evidence Archival & Traceability

- Every release candidate generates a concise, immutable **QA Evidence Bundle** attached to the release tag containing:
  - Test run summary (counts by layer, pass/fail, commit SHA, timestamp UTC).
  - Branch coverage report highlighting `M01`, `M06`, `M07`, `M08`, `M09`, `M11`.
  - OpenAPI contract validation & drift report.
  - `axe-core` / Lighthouse JSON summary + manual A11y sign-off checklist.
  - Security scan outputs (SAST, dependency scan, secret scan, `TC-SEC` matrix).
  - (Gate B / major release) Load test report per [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](PERFORMANCE_AND_LOAD_TEST_STRATEGY.md) and DR restore verification log.
- Zero raw production data or real user credentials may ever appear inside archived test screenshots, Playwright traces, or CI logs.
