# AP Care — Central Implementation Plan, Progress Report & Governance Hub

| Field | Value |
|---|---|
| **Document ID** | `HUB-001` |
| **Product (Working Name)** | **AP Care** *(formerly working name `Ally Care` in `SRC-001`/`SRC-002`; never abbreviate to standalone `APC`)* |
| **Parent Organisation** | Ally Partners |
| **Proposed Operating Entity** | AP Care Health Technologies Limited *(subject to CAC registration & trademark clearance — [`DEC-001`](docs/14-governance/DECISION_REGISTER.md))* |
| **Initial Market** | Nigerian tertiary educational institutions (universities, polytechnics, colleges of education) |
| **Last Updated** | `2026-12-26` |
| **`main` Branch** | `3c693ff` — **All Pre-Gate B Phases 0–12 merged** (`phase-12-ws4-founder-prep-pack` @ `5e61924`, CI Run [`51914516003`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51914516003) **`success`**) |
| **Preserved Phase 1 Checkpoint** | `3fba277a50c7462d6fd175a9597547db5271ddec` *(intact in `main` ancestry)* |
| **Active Development Branch** | `main` *(All pre-Gate B execution phases complete; awaiting external `WS-4` sign-offs)* |
| **Live Test & Security Baseline** | **`98/98` unit/integration + `66/66` Playwright/`axe-core` E2E PASS (`164/164` total, `0` skipped)** · **`44/44` `FORCE RLS`** · **`86` OpenAPI 3.1 paths** · **`30/30` static pages** · **`0` prod vulns** |
| **Data Compliance (`WNT-006`)** | **100% synthetic data only** (`TEN-SYN-*`, `LAB-SYN-*`, `.invalid` domains). Zero real student/clinical data anywhere in repo, tests, or CI. |

> **Purpose:** Single central source of truth showing **what AP Care is building**, **what has been completed and verified**, **what comes next**, **what is blocked (with suggested fixes)**, and **where every canonical specification and audit report lives**.

---

## 1. Master Phase Status Board

| Phase | Scope | Status | Git / CI Evidence | Key Blockers / Notes |
|---|---|---|---|---|
| **Pre-Dev** | Product discovery, market/naming research (`12` competitors, `ALLYCare`/BAS conflict), brand/WCAG design system, `50`-screen inventory, `55` FR / `22` NFR, `ADR-001`–`012`, `44`-table DB blueprint, OpenAPI/security/clinical docs, `AGENTS.md`/`GEMINI.md` & `12` Agent Skills | **`COMPLETED`** | Preserved in `docs/` & `source-materials/` | Working name `AP Care` adopted; formal CAC/TM clearance remains tracked under `DEC-001`. |
| **Phase 0** | Readiness audit, Gate A approvals (`DEC-007`, `DEC-008`, `DEC-011`, `DEC-012`, `DEC-013` [Drizzle ORM], `DEC-015`, `DEC-025`), cross-doc route & `SCR-*` reconciliation (`/institution/*`, `/auth/sign-in`, `/api/v1/institution/*`) | **`COMPLETED`** | Updated in `DECISION_REGISTER.md` (`2026-12-22`) | Zero drift remaining across `IA`, `USER_STORIES.md`, `SCREEN_INVENTORY.md`, and API specs. |
| **Phase 1** | `pnpm@10` monorepo scaffold, TS strict, Docker PG16/Redis stack, CI skeleton, `M01`/`M02`/`M12` spine, 5 static workspace UI shells, `SYNTHETIC DEMO DATA` banner, Pino redaction, OpenAPI spine | **`COMPLETED` *(SUPERSEDED BY PHASE 1B HARDENING)*** | `3fba277` *(preserved in `main` ancestry)* | Initial live PG16 verification flagged 11 findings (5 HIGH) — resolved completely in Phase 1b. |
| **Phase 1b** | Security remediation of all 11 findings (5 HIGH, 5 MEDIUM, 1 LOW), complete `FORCE RLS` on 8/8 tables, 4 least-privilege DB roles (`NOBYPASSRLS`), anti-escalation trigger, POST/CSRF auth forms, Windows CLI & Docker port `55432` fixes, `M01`/`M02`/`M12` live Drizzle persistence | **`COMPLETED & MERGED INTO main`** | `fbcc9b7` (from `phase-1b-security-remediation` @ `63230f7`) · CI Runs `50944668122` & `50946806930` (`success`) | Residual items `R-01`–`R-04`, `R-07`–`R-09` tracked in §4.3 (`R-05` & `R-06` now CLOSED). |
| **Phase 2** | Core Workflows: `M05` Provider Network, `M03` Programme Management, `M04` Student Onboarding/CSV/Consent, `M06` Scheduling (`FOR UPDATE` locking, atomic reschedule), plus `R-05` column-level `users` `UPDATE`, `D-02` shared `AuthGuard`, `23505` → `409`, `updateMembershipRole` pre-fetch | **`COMPLETED & MERGED INTO main`** | `ddbe4bc` (from `phase-2-core-workflows` @ `897ae25`) · CI Run `50949598952` (`success`: 3/3 jobs) | All Phase 2 gates green. See [`PHASE_2_DELIVERY_REPORT.md`](PHASE_2_DELIVERY_REPORT.md). |
| **Phase 3** | Clinical Safety & Results: `M07` Screening Orders, pseudonymised specimens, Chain-of-Custody (CoC), rejection/recollection, confirmatory referral; `M08` Draft entry, credentialed MLS single/dual-control auth, confirmatory link, immutable amendments (`v+1`), policy-scoped release + `P2-RLS-1` `students` RLS tightening | **`COMPLETED & MERGED INTO main`** | `4c937a4` (from `phase-3-clinical-safety` @ `290b10e` / `cb24b46`) · CI Run `50953427035` (`success`: 3/3 jobs) | **`56/56` tests PASS**, **`27/27 FORCE RLS`**, **`52` OpenAPI paths**. See [`PHASE_3_DELIVERY_REPORT.md`](PHASE_3_DELIVERY_REPORT.md). |
| **Phase 4** | Financial Integrity & Ledger: `M09` configurable kobo `BIGINT` fee schedules (`10,000 bps`), invoices/waivers, vendor-neutral sandbox PSP adapter, HMAC webhook verify + replay guard, balanced immutable double-entry ledger, reconciliation, Maker/Checker refunds | **`COMPLETED & MERGED INTO main`** | `86a89bb` (from `phase-4-finance-ledger` @ `b0feffb`) · CI Run `50967521078` (`success`: 3/3 jobs) | **`63/63` tests PASS**, **`37/37 FORCE RLS`**, **`64` OpenAPI paths**. See [`PHASE_4_DELIVERY_REPORT.md`](PHASE_4_DELIVERY_REPORT.md). *(Live PSP `DEC-014` still required for prod.)* |
| **Phase 5** | 5 Workspaces Full UI, Comms & Exports: `M10` privacy-safe comms + DLQ; `M11` 5 bootstrap endpoints, `k`-suppressed aggregates, dual-checked async exports; `M12` support/appeals, CAPA, Break-Glass (`FR-055`); `worker.ts` outbox relay (`R-03`); Redis `R-01`; Next.js middleware `R-04`; accessible 5-workspace UI | **`COMPLETED & MERGED INTO main`** | `b653759` (from `phase-5-workspaces-comms-exports` @ `5ce427b`) · CI Run `50996768656` (`success`: 3/3 jobs) | **`79/79` tests PASS**, **`44/44 FORCE RLS`**, **`86` OpenAPI paths**. Closed `R-01`, `R-03`, `R-04`. See [`PHASE_5_DELIVERY_REPORT.md`](PHASE_5_DELIVERY_REPORT.md). |
| **Phase 6** | Hardening & Gate A Exit: full `TC-SEC`/`TC-ACC`, `10,000`-student synthetic scale seed + `k6` `TC-PERF-01`–`07` suite, live encrypted DR restore drill (`7.73 s`), `R-02` KMS envelope encryption, `DEP-MOD` closure (`0` vulns), security headers & `X-Ally-Env` guard | **`COMPLETED & MERGED INTO main`** | `b5b41ba` (from `phase-6-hardening-gate-a` @ `4979fe2`) · CI Run `51007639290` (`success`: 3/3 jobs) | **`91/91` tests PASS**, **`0` prod vulnerabilities**, **`44/44 FORCE RLS`**, **`0/50` cross-tenant leaks @ 10k**. See [`PHASE_6_HARDENING_AND_GATE_A_REPORT.md`](PHASE_6_HARDENING_AND_GATE_A_REPORT.md). |
| **Phase 7** | Pre-Gate B Staging Packaging & Operational Readiness (100% synthetic): multi-stage non-root Dockerfiles (`api`/`worker`/`web`), `docker-compose.staging.yml`, executable `gate-b-preflight.mjs` guard, Tier-0 `staging-smoke.mjs`, and founder-ready [`GATE_B_READINESS_DOSSIER.md`](GATE_B_READINESS_DOSSIER.md) | **`COMPLETED & MERGED INTO main`** | `85693a1` (from `phase-7-staging-and-gate-b-prep` @ `a4e0c45`) · CI Run `51549278374` (`success`: 3/3 jobs) | `91/91` tests PASS, `0` prod vulns, `44/44 FORCE RLS`, `gate-b-preflight.mjs` exits `0` (`staging-audit`) & `2` (`require-gate-b` hard stop). |
| **Phase 8** | **Option A / Track A — Product UI Completion:** shared UI component system (`DataTable`, `AccessibleChartWithTable`, `ModalDrawer`, `NotificationCenter`, empty/loading/error states) & full **24-route** responsive screen trees across all 5 workspaces (100% synthetic) | **`COMPLETED & MERGED INTO main`** | `1640666` (from `phase-8-ui-completion` @ `8476fe5`) · CI Run [`51858083087`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51858083087) (`success`: 3/3 jobs) | **`93/93` tests PASS**, **`30/30` static pages**, **`0` prod vulns**. See [`PHASE_8_UI_COMPLETION_REPORT.md`](PHASE_8_UI_COMPLETION_REPORT.md). |
| **Phase 9** | **Option A / Track B — Controlled Workflow Integration:** typed CSRF/cookie API client wiring all 5 workspaces to existing `86` `/api/v1/*` endpoints under RBAC/ABAC/RLS controls | **`COMPLETED & MERGED INTO main`** | `934273e` (from `phase-9-workflow-integration` @ `1bf22a1`) · CI Run [`51859999866`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51859999866) (`success`: 3/3 jobs) | **`98/98` tests PASS**, **`30/30` static pages**, **`0` prod vulns**, Gate B exit `2`. See [`PHASE_9_WORKFLOW_INTEGRATION_REPORT.md`](PHASE_9_WORKFLOW_INTEGRATION_REPORT.md). |
| **Phase 10** | **Option A / Track C — Visual QA, Playwright E2E & A11y:** automated Playwright + `@axe-core/playwright` (`1280px` & `360px`), keyboard/reflow/touch-target checks & manual NVDA/TalkBack sign-off workbook | **`COMPLETED & MERGED INTO main`** | `5453d3b` (from `phase-10-visual-qa-a11y` @ `21354e3`) · CI Run [`51862577535`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51862577535) (`success`: 3/3 jobs incl. Playwright) | **`66/66` Playwright/`axe-core` PASS** (`2` real WCAG fixes), **`98/98` tests PASS**, **`0` prod vulns**. Manual AT remains `PENDING HUMAN EXECUTION`. See [`PHASE_10_VISUAL_QA_AND_A11Y_REPORT.md`](PHASE_10_VISUAL_QA_AND_A11Y_REPORT.md). |
| **Phase 11** | **Option C — Cloud Synthetic Staging Deployment Pack:** cloud IaC/container manifests, TLS/HSTS proxy, observability/alerting rules, GitHub Actions image build + Trivy scan & post-deploy smoke workflow | **`COMPLETED & MERGED INTO main`** | `1613d1a` (from `phase-11-cloud-staging-pack` @ `dec7803`) · CI Runs [`51867492424`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51867492424) & [`51867492388`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51867492388) (`success`) | **`9` artifacts validated**, **`0` fixable CRITICAL/HIGH CVEs in Trivy**, **`164/164` tests PASS**. See [`PHASE_11_CLOUD_STAGING_PACK_REPORT.md`](PHASE_11_CLOUD_STAGING_PACK_REPORT.md). |
| **Phase 12** | **Option B — External `WS-4` Founder Prep Pack:** ready-to-send CAC/TM counsel brief, NDPA/DPCO/DPIA package, clinical/MLSCN SOP pack, non-punitive pilot MSA term sheet, pen-test RFP & PSP/SMS vendor scorecards | **`COMPLETED & MERGED INTO main`** | `3c693ff` (from `phase-12-ws4-founder-prep-pack` @ `5e61924`) · CI Run [`51914516003`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51914516003) (`success`: 3/3 jobs) | **`7` docs validated** (disclaimers, links, zero legacy defaults), **`164/164` tests PASS**, Gate B exit `2`. See [`PHASE_12_WS4_PREP_PACK_REPORT.md`](PHASE_12_WS4_PREP_PACK_REPORT.md). |
| **Gate B** | Production Pilot Launch — **FIRST real student record allowed** | **`BLOCKED — WITH SUGGESTED FIXES`** | Locked per [`RELEASE_CHECKLIST.md`](docs/10-quality-assurance/RELEASE_CHECKLIST.md) Part B | Blocked on external legal/CAC/NDPA/DPIA/clinical/MLSCN/pilot-MSA gates (`DEC-001`, `016`–`019`, `021`, `022`). **See §4.1 for exact unblocking steps.** |

```mermaid
flowchart LR
    PDEV["Pre-Dev Docs\nCOMPLETED"] --> P0["Phase 0\nCOMPLETED"]
    P0 --> P1["Phase 1 (3fba277)\nCOMPLETED"]
    P1 --> P1B["Phase 1b (fbcc9b7)\nMERGED TO MAIN"]
    P1B --> P2["Phase 2 (ddbe4bc)\nMERGED TO MAIN"]
    P2 --> P3["Phase 3 (4c937a4)\nMERGED TO MAIN"]
    P3 --> P4["Phase 4 (86a89bb)\nMERGED TO MAIN"]
    P4 --> P5["Phase 5 (b653759)\nMERGED TO MAIN"]
    P5 --> P6["Phase 6 (b5b41ba)\nMERGED TO MAIN"]
    P6 --> P7["Phase 7 (85693a1)\nMERGED TO MAIN"]
    P7 --> P8["Phase 8: Opt A / Track A\nUI COMPLETION (MERGED)"]
    P8 --> P9["Phase 9: Opt A / Track B\nWORKFLOW INTEGRATION (MERGED)"]
    P9 --> P10["Phase 10: Opt A / Track C\nPLAYWRIGHT & A11Y (MERGED)"]
    P10 --> P11["Phase 11: Opt C\nCLOUD STAGING PACK (MERGED)"]
    P11 --> P12["Phase 12: Opt B\nWS-4 FOUNDER PACK (MERGED)"]
    P12 --> GB["Gate B: Live Pilot\nBLOCKED"]
    EXT["External WS-4:\nCAC, NDPA, Clinical,\nMLSCN, Pilot MSA"] -.->|"Required to unblock"| GB
```

---

## 2. What Has Been Done (Completed Phases Summary)

### 2.1 Pre-Development Product & Architecture Foundation (`COMPLETED`)
- Preserved original inputs verbatim in `source-materials/original-documents/` (`SRC-001` `.docx` & `SRC-002` `.zip`) and extracted brand assets into `source-materials/brand-assets/`.
- Produced 16 structured documentation suites under `docs/` covering market/competitor research (`12` comparables + NDLEA/FME policy context), business strategy, `55` FRs / `22` NFRs, `15` journeys, `45` user stories, `50`-screen inventory, WCAG 2.2 AA contrast audit, `ADR-001`–`012`, `44`-table PostgreSQL 16 blueprint, OpenAPI/ledger/security specs, QA/load-test strategy, operations playbooks, governance registers (`DEC-001`–`025`), and agent foundation (`AGENTS.md`, `GEMINI.md`, `.agents/rules/`, `12` reusable skills in `.agents/skills/`).
- Conducted comparative naming research superseding legacy `Ally Care` (active Nigerian conflict with BAS Group's `ALLYCare` / `ALLY Healthcare Limited`) and selecting **`AP Care`** (`4.60/5.00`) over `ap Care - App` (`2.53`) and `Ally Partner Care` (`2.50`).

### 2.2 Phase 0 — Readiness & Reconciliation (`COMPLETED`)
- Founder approved Gate A foundational decisions (`2026-12-22`): `DEC-007` (ADRs), `DEC-008` (`#1D6F77` / `#5E5399` accessible text tokens), `DEC-011` (typography/icons), `DEC-012` (mobile-first web + selective PWA), `DEC-013` (TS modular monolith + **Drizzle ORM locked**), `DEC-015` (agent prompts), and `DEC-025` (route & `SCR-*` reconciliation).
- Standardised canonical UI routes on **`/institution/*`** and **`/auth/sign-in`**, REST prefix on **`/api/v1/institution/*`** (keeping `POST /api/v1/auth/login`), and all `50` `SCR-*` IDs 1:1 to [`SCREEN_INVENTORY.md`](docs/05-brand-and-design/SCREEN_INVENTORY.md).

### 2.3 Phase 1 & Phase 1b — Foundations, Security Remediation & Live Persistence (`COMPLETED & MERGED`)
- Initial Phase 1 established the `pnpm@10` monorepo (`packages/shared`, `packages/db`, `apps/api`, `apps/web`), Docker Compose stack (PG16 on `127.0.0.1:55432` to avoid host PostgreSQL 19 conflict on `5432`, Redis 7), static 5 workspace UI shells, and `SYNTHETIC DEMO DATA` banner (preserved at `3fba277`).
- Live PG16 verification uncovered 11 findings (including 5 HIGH: `STUDENT` self-escalation on `tenant_memberships`, missing RLS on `users`/`tenants`/`auth_sessions`, student read access to `audit_events`, GET auth form risk, vacuous DB tests).
- **Phase 1b remediated all 11 findings** (migration `0003_phase1b_security_hardening.sql`):
  - Complete `FORCE ROW LEVEL SECURITY` on all 8 Phase 1 tables; fail-closed missing/empty context.
  - 4 least-privilege DB roles (`ally_migrator`, `ally_app_rw`, `ally_auth_svc`, `ally_worker`, all `NOSUPERUSER / NOCREATEDB / NOCREATEROLE / NOBYPASSRLS`).
  - Anti-escalation trigger `trg_tenant_memberships_guard` & immutable outbox payload trigger `trg_outbox_events_immutable_payload`.
  - Secure `POST` auth forms with double-submit CSRF cookie + `Origin` validation, Argon2id hashing, single-use TOTP MFA, session token hashing & immediate revocation.
  - Cross-platform Windows/Linux migration & forced-RLS synthetic seeding CLIs; CI hardened with `drizzle-orm >= 0.45.2`, `zod >= 4.6.6`, `postcss >= 8.5.18`, Gitleaks, and Semgrep.
  - Merged into `main` at **`fbcc9b7`** (`CI Run 50946806930` — all jobs `success`).

### 2.4 Phase 2 — Core Workflows (`M03`–`M06`) (`COMPLETED & MERGED INTO main`)
- **Early Phase 1b Hygiene Closures:**
  - `D-02` closed: extracted shared `AuthGuard` to `apps/api/src/shared/security/auth.guard.ts` decoupled via `SESSION_VALIDATOR_TOKEN`.
  - `R-05` closed: column-level `UPDATE` narrowing on `users` (`ally_app_rw`: `display_name, updated_at_utc, version`; `ally_auth_svc`: `failed_login_attempts, locked_until_utc, updated_at_utc`).
  - `ProblemDetailsFilter` walks `err.cause` (Drizzle `0.45.4` wrapping) and maps PG `23505` → `409 ERR_CONCURRENCY_STALE`.
  - `AuthService.updateMembershipRole` pre-fetches target membership and enforces `PolicyEngine` (`403 ERR_SELF_GRANT_FORBIDDEN`) prior to DB write.
- **Migration `0004_phase2_core_workflows.sql` + 4 Backend Modules:**
  - **`M05` Provider Network:** partner labs, locations, credentials, QA dual-control trigger (`trg_provider_credentials_sod`), and `ProviderFacade.assertLabReadyForRole` (`FR-022`; narrow internal `SYSTEM_WORKER` read returning `void` only so `UNI_PROG_ADMIN` never sees raw credential rows or storage keys).
  - **`M03` Programme Management:** versioned programmes, `trg_programme_versions_freeze_published` (`FR-011`), confirmatory-lab publish gate (`FR-012`), tenant/lab assignments.
  - **`M04` Student Onboarding:** CSV `dry_run`/`commit` with formula-injection neutralization, student claim anti-enum `404`, eligibility overrides, immutable privacy notices, strictly append-only `student_authorisations` (`FR-018`).
  - **`M06` Scheduling:** WAT→UTC slot templates & generator, `FOR UPDATE` locking + `CHECK (booked_count <= capacity)`, partial unique active booking & idempotency key indexes, deadlock-free ascending-UUID atomic reschedule, cancel, and assigned-lab attendance marking.
- **Verification Evidence (Local Live PG16 + Remote GitHub Actions CI):**
  - Local `run-phase2-verify.ps1`: build, OpenAPI gen, Docker health (`6s`), fresh/rerun migrations (`0001..0004`), fresh/rerun synthetic seed (`2` tenants, `10` users, `3` labs), `REQUIRE_DB_TESTS=true` **`49/49` tests PASS** (`0` skipped), **`21/21` `FORCE RLS`**, lint, typecheck, OpenAPI drift (**`40` canonical paths**), and `pnpm audit --prod --audit-level=high` (`0` high/critical; `2` moderate) — **all exit `0`**.
  - **15-way final-slot booking race (`phase2-workflows.integration.test.ts`):** exact **`3` `201` winners**, **`12` `409 ERR_SLOT_FULL`**, DB `booked_count === 3`, atomic reschedule verified, cross-lab attendance `404` anti-enum verified.
  - **Remote GitHub Actions Run [`50949598952`](https://github.com/codesbymidnight-blip/allycare/actions/runs/50949598952) (`phase-2-core-workflows` @ `897ae25`):**
    - `Migrate, Seed, Live RLS, Tests, Lint, Typecheck, OpenAPI & Build` (`157285448317`): **`success`**
    - `SAST (Semgrep)` (`157285448707`): **`success`**
    - `Secret Scan (Gitleaks)` (`157285448805`): **`success`**

### 2.5 Phase 3 — Clinical Safety & Results (`M07`–`M08`) (`COMPLETED & MERGED INTO main`)
- Delivered migration `0005_phase3_clinical_safety.sql` (**`27/27 FORCE RLS`**), **`M07`** screening orders, pseudonymised specimens, Chain-of-Custody (CoC), rejection/recollection, and confirmatory `GC-MS` / `LC-MS/MS` referrals.
- Delivered **`M08`** draft entry, credentialed MLS single/dual-control authorisation, immutable versioned amendments (`v+1`), policy-scoped releases (**zero adverse action hooks**), and closed **`P2-RLS-1`** (`students` RLS tightened with acyclic `student_user_id`).
- Merged at **`4c937a4`** (`CI Run 50953427035` `success`, **`56/56` tests PASS**, **`52` OpenAPI paths**). See [`PHASE_3_DELIVERY_REPORT.md`](PHASE_3_DELIVERY_REPORT.md) & [`PHASE_3_CLINICAL_SECURITY_MATRIX.md`](PHASE_3_CLINICAL_SECURITY_MATRIX.md).

### 2.6 Phase 4 — Financial Integrity & Double-Entry Ledger (`M09`) (`COMPLETED & MERGED INTO main`)
- Delivered migration `0006_phase4_finance_ledger.sql` (**`37/37 FORCE RLS`**), configurable integer kobo `BIGINT` fee schedules (`10,000 bps`, zero floats, zero legacy hardcoded pricing), invoices/waivers, vendor-neutral sandbox PSP adapter, HMAC webhook verification + replay guard, balanced immutable double-entry ledger (`DEBIT == CREDIT` deferred constraint trigger), reconciliation, and Maker/Checker refunds.
- Merged at **`86a89bb`** (`CI Run 50967521078` `success`, **`63/63` tests PASS**, **`64` OpenAPI paths**). See [`PHASE_4_DELIVERY_REPORT.md`](PHASE_4_DELIVERY_REPORT.md) & [`PHASE_4_FINANCIAL_SECURITY_MATRIX.md`](PHASE_4_FINANCIAL_SECURITY_MATRIX.md).

### 2.7 Phase 5 — 5 Workspaces, Comms, Exports & Async Runtime (`M10`–`M12`) (`COMPLETED & MERGED INTO main`)
- Delivered migration `0007_phase5_comms_exports_qa.sql` (**`44/44 FORCE RLS`**), **`M10`** privacy-safe comms + DLQ, **`M11`** 5 workspace bootstrap endpoints, `k`-suppressed cohort analytics, dual-checked async exports, and **`M12`** support/confidential appeals, CAPA (`Owner != Verifier`), and expiring Break-Glass (`FR-055`).
- Closed **`R-01`** (Redis 7 rate-limit & TOTP replay), **`R-03`** (`worker.ts` `SKIP LOCKED` outbox relay & session sweeper), and **`R-04`** (Next.js route-protection middleware).
- Merged at **`b653759`** (`CI Run 50996768656` `success`, **`79/79` tests PASS**, **`86` OpenAPI paths**). See [`PHASE_5_DELIVERY_REPORT.md`](PHASE_5_DELIVERY_REPORT.md) & [`PHASE_5_SECURITY_AND_RLS_MATRIX.md`](PHASE_5_SECURITY_AND_RLS_MATRIX.md).

### 2.8 Phase 6 — Hardening, Load Testing & Gate A Exit (`COMPLETED & MERGED INTO main`)
- Executed full `TC-SEC`/`TC-ACC` security & accessibility suites, `10,000`-student synthetic load seed (`pnpm db:seed:load`), 7-script `k6` suite (`tests/load/`), `EXPLAIN ANALYZE` benchmark (`0/50` cross-tenant leaks, `0 kobo` variance), and live AES-256-GCM encrypted backup/isolated DR restore drill (`7.73 s`, `2|10000|0|0|44`).
- Closed **`R-02`** (`KmsEnvelopeService` AES-256-GCM) and **`DEP-MOD`** (`0` prod vulnerabilities via `semver >=7.8.6` & `cron-parser >=5.10.1` overrides).
- Merged at **`b5b41ba`** (`CI Run 51007639290` `success`, **`91/91` tests PASS**). See [`PHASE_6_HARDENING_AND_GATE_A_REPORT.md`](PHASE_6_HARDENING_AND_GATE_A_REPORT.md) & [`PHASE_6_DR_RESTORE_DRILL_REPORT.md`](PHASE_6_DR_RESTORE_DRILL_REPORT.md).

### 2.9 Phase 7 — Pre-Gate B Staging Packaging & Operational Readiness (`COMPLETED & MERGED INTO main`)
- Delivered `.dockerignore`, multi-stage non-root Dockerfiles (`infra/docker/{api,web}.Dockerfile`), `docker-compose.staging.yml`, executable `infra/scripts/gate-b-preflight.mjs` (`exit 0` audit / `exit 2` hard block without external sign-offs), `infra/scripts/staging-smoke.mjs`, and founder-ready [`GATE_B_READINESS_DOSSIER.md`](GATE_B_READINESS_DOSSIER.md).
- Merged at **`85693a1`** (`CI Run 51549278374` `success`); subsequent live Tier-0 smoke dry-run caught and fixed a `SwaggerModule.setup` boot issue (`52a4c8f`, `CI Run 51852974713` `success`).

### 2.10 Phase 8 — Option A / Track A: Product UI Completion (`COMPLETED & MERGED INTO main`)
- Built the shared WCAG 2.2 AA UI library (`apps/web/src/components/ui/`: `DataTable`, `AccessibleChartWithTable`, `ModalDrawer`, `NotificationCenter`, `MetricCard`, `EmptyState`, `LoadingSkeleton`, `ErrorBanner`, `StepProgress`, `SyntheticClinicalNotice`) and upgraded `WorkspaceShell` (`aria-current="page"`, mobile drawer, `48px` Student bottom nav).
- Completed all **24 canonical `DEC-025` workspace routes** (`5` Student + `5` Lab + `4` University + `5` Ops + `5` QA; **`30/30` static Next.js pages**), keeping `<SyntheticClinicalNotice />` on every `/lab/*` route and `/qa/break-glass`.
- Merged at **`1640666`** (from `phase-8-ui-completion` @ `8476fe5`, CI Run [`51858083087`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51858083087) `success`, **`93/93` tests PASS**, **`0` prod vulns**). See [`PHASE_8_UI_COMPLETION_REPORT.md`](PHASE_8_UI_COMPLETION_REPORT.md).

### 2.11 Phase 9 — Option A / Track B: Controlled Workflow Integration (`COMPLETED & MERGED INTO main`)
- Added typed CSRF/cookie API client (`apps/web/src/lib/api-client.ts` with `credentials: "include"`, automatic `X-CSRF-Token`, `Idempotency-Key`, RFC 9457 `ApiError` parsing, and `WORKSPACE_HOME_BY_ROLE`) + `5` unit tests (`api-client.test.ts`).
- Refactored auth forms, `WorkspaceBootstrapView`, `NotificationCenter`, and `WorkspaceShell` (`/auth/me`, `/context-switch`, `/logout`), and wired all **5 workspaces** (`Student`, `Lab`, `University`, `Ops`, `QA`) to canonical `/api/v1/*` endpoints with graceful synthetic preview fallbacks.
- Merged at **`934273e`** (from `phase-9-workflow-integration` @ `1bf22a1`, CI Run [`51859999866`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51859999866) `success`, **`98/98` tests PASS**, **`30/30` static pages**, Gate B exit `2`). See [`PHASE_9_WORKFLOW_INTEGRATION_REPORT.md`](PHASE_9_WORKFLOW_INTEGRATION_REPORT.md).

### 2.12 Phase 10 — Option A / Track C: Visual QA, Playwright E2E & Accessibility Hardening (`COMPLETED & MERGED INTO main`)
- Installed `@playwright/test` and `@axe-core/playwright` (`devDependencies` only; `0` prod vulnerabilities), authored `playwright.config.ts` (`desktop-1280` & `mobile-360` touch), `tests/e2e/a11y-and-visual.spec.ts` (`54` tests across all 27 routes), `tests/e2e/keyboard-and-interactions.spec.ts` (`12` interactive/redirect/reduced-motion tests), and [`docs/10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md`](docs/10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md) (`PENDING HUMAN EXECUTION`).
- Caught and fixed **2 genuine WCAG 2.2 AA defects** (`scrollable-region-focusable` on `DataTable`/`AccessibleChartWithTable` and `select-name` on 4 `<select>` controls) without disabling any `axe-core` rule. Wired Chromium + `pnpm test:e2e` into `.github/workflows/ci.yml`.
- Merged at **`5453d3b`** (from `phase-10-visual-qa-a11y` @ `21354e3`, CI Run [`51862577535`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51862577535) `success`, **`164/164` tests PASS**). See [`PHASE_10_VISUAL_QA_AND_A11Y_REPORT.md`](PHASE_10_VISUAL_QA_AND_A11Y_REPORT.md).

### 2.13 Phase 11 — Option C: Cloud Synthetic Staging Deployment Pack (`COMPLETED & MERGED INTO main`)
- Delivered `infra/cloud/.env.staging.example`, TLS 1.2+/1.3 + HSTS `Caddyfile`, `docker-compose.cloud-staging.yml`, platform-neutral Terraform blueprint (`DEC-017` neutral, `var.environment` hard-locked to `"staging"`), 8-rule `observability/alerts.yml`, `STAGING_DEPLOY_RUNBOOK.md`, `infra/scripts/validate-cloud-pack.mjs`, and `.github/workflows/container-staging.yml` with **Trivy** (`v0.36.0`).
- Hardened `infra/docker/{api,web}.Dockerfile` (`prod-deps`, `apk upgrade --no-cache`, stripped `npm`/`npx`/`corepack`, direct `next start`) — achieved **`0` fixable `CRITICAL`/`HIGH` CVEs** across all 3 non-root images (`api`, `worker`, `web`).
- Merged at **`1613d1a`** (from `phase-11-cloud-staging-pack` @ `dec7803`, CI Runs [`51867492424`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51867492424) & [`51867492388`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51867492388) **`success`**). See [`PHASE_11_CLOUD_STAGING_PACK_REPORT.md`](PHASE_11_CLOUD_STAGING_PACK_REPORT.md).

### 2.14 Phase 12 — Option B: External `WS-4` Founder Prep Pack (`COMPLETED & MERGED INTO main`)
- Authored **7 copy-ready files** under [`docs/14-governance/ws4-packages/`](docs/14-governance/ws4-packages/README.md) (index + CAC/TM counsel brief, NDPA 2023 / DPCO / DPIA package, clinical & MLSCN governance pack, non-punitive pilot MSA term sheet, external pen-test RFP, and vendor-neutral PSP/DND SMS/email scorecards), refreshed [`GATE_B_READINESS_DOSSIER.md`](GATE_B_READINESS_DOSSIER.md), and added `infra/scripts/validate-ws4-pack.mjs`.
- Zero fabricated approvals, citations, or vendor pricing; every package carries mandatory draft/non-approval disclaimers.
- Merged at **`3c693ff`** (from `phase-12-ws4-founder-prep-pack` @ `5e61924`, CI Run [`51914516003`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51914516003) **`success`**, **`164/164` tests PASS**, Gate B exit `2`). See [`PHASE_12_WS4_PREP_PACK_REPORT.md`](PHASE_12_WS4_PREP_PACK_REPORT.md).

---

## 3. Remaining Open Gate (Post-Phase 12)

All pre-Gate B engineering & preparation phases (**Phases 0–12**) are **completed and merged into `main`**.

### 3.1 Gate B — Controlled Live Pilot Launch · *`BLOCKED` (See §4.1)*
- Unlocks **only** after every engineering **and** non-engineering item in [`RELEASE_CHECKLIST.md`](docs/10-quality-assurance/RELEASE_CHECKLIST.md) Part B is signed `PASS` with attached evidence (hard-enforced by `infra/scripts/gate-b-preflight.mjs --mode=require-gate-b`, currently returning exit **`2`**).

---

## 4. Blocked Items, Open Decisions & Residual Risks — With Suggested Fixes

### 4.1 Hard Gate B Blockers (`BLOCKED` — Non-Engineering External Dependencies)

> **Important:** None of these block synthetic development through Phase 6 (`Gate A`), **but ALL of them hard-block processing any real student health record (`Gate B`).**

| ID | Item | Status | Impact | Suggested Fix / Exact Unblocking Action |
|---|---|---|---|---|
| **`DEC-001`** | **Brand & Legal Entity Name (`AP Care` / `AP Care Health Technologies Ltd`)** | `PROPOSED` *(Pre-CAC / Gate B blocker)* | Blocks CAC incorporation, trademark filing, final domain purchase, final vector wordmark (`DEC-009`), and pilot MSA signing. | Engage Nigerian IP counsel to run live **CAC reservation** + **Trademarks Registry search** (Nice Classes `35, 36, 42, 44`) + domain check (`apcare.ng`, `apcare.com.ng`, `apcare.com`). Keep `APP_BRAND_NAME` configurable until cleared; **never abbreviate to standalone `APC`**. |
| **`DEC-016`** | **Pilot Institution Selection & Written Approval** | **`BLOCKED`** | Gate B cannot close; live pricing, cohort scope, and TSA/Remita requirement stay unconfirmed. | Target **one** partnerable tertiary institution (private universities often have faster procurement cycles than federal Public Procurement Act thresholds) willing to sign a **non-punitive, support-first pilot MSA** with explicit confirmatory pathway & fee schedule. |
| **`DEC-017`** | **Production Cloud Region & NDPA 2023 Cross-Border Residency** | **`BLOCKED`** | Blocks production infrastructure provisioning & final `ObjectStoragePort` vendor lock. | Keep synthetic staging on low-cost global PaaS. Request written **NDPA/DPCO legal opinion** comparing Nigerian Tier-3 local cloud vs. AWS `af-south-1` / `eu-west-1` with SCCs + Transfer Impact Assessment (TIA) before provisioning prod. |
| **`DEC-018`** | **NDPA 2023 Controller / Processor Split & Tripartite DPAs** | **`BLOCKED`** | Blocks legal readiness, privacy notice accuracy, and NDPC compliance posture. | Retain licensed Nigerian **DPCO / privacy counsel** to validate the baseline split (Institution = Controller; Partner Lab = Independent Controller for clinical records; AP Care = Processor + Security/Audit Controller) and execute MSA/Lab DPAs. |
| **`DEC-019`** | **Consent / Lawful Basis, Under-18 Minor Rules & NDPA §28 DPIA** | **`BLOCKED`** | Blocks live student notice publishing (`SCR-STU-03` / `SCR-PUB-06`). Coerced checkbox consent risks NDPA invalidity. | Keep `authorisation_type` configurable in `M04` (`consent` vs. `institutional_policy_ack`). Commission counsel-redlined notice copy, minor (`< 18`) guardian SOP, published DPO contact, and signed **NDPA §28 DPIA**. |
| **`DEC-021`** | **Clinical SOPs, Analytes, MRO Review, Dual-Control & Appeals SOP** | **`BLOCKED`** | Blocks live lab operations (`M07`–`M08`) and confirmatory turnaround commitments. | Build Phases 3 software with **toggleable programme-version flags** defaulting to strictest posture (dual-control ON for non-negatives & amendments; MRO gate built). Retain an **independent medical/clinical & MLSCN adviser** to sign off the final SOP package. |
| **`DEC-022`** | **Data Retention Durations & Legal-Hold Policy** | **`BLOCKED`** | Blocks automated retention purge activation & DPIA final sign-off. | Store retention windows as **configurable policy records** (`SCR-QA-07`); never hardcode destructive deletion of clinical, custody, ledger, or audit rows. Obtain counsel + clinical + finance sign-off against Nigerian medical & FIRS tax minimums. |

### 4.2 Proposed Commercial, Asset & QA Decisions (Timing Before Cutover)

| ID | Item | Status | Suggested Fix / Recommended Timing |
|---|---|---|---|
| **`DEC-009`** | Master SVG vectorisation & unified cross geometry (`SRC-002` has JPEG payloads in 5/8 `.png`s) | `PROPOSED` | Commission clean `.svg` masters + optical favicon + `AP Care` wordmark **immediately after `DEC-001` clears** (avoids paying twice). |
| **`DEC-014`** | Primary & backup Nigerian PSP (`Paystack` / `Monnify` / `Flutterwave` / `Remita`) | `PROPOSED` | Keep Phase 4 vendor-neutral via adapters. Shortlist **Paystack or Monnify** + verify whether pilot institution mandates **Remita/TSA** before Phase 4/live KYC. |
| **`DEC-020`** | Small-group suppression floor (`k = 5` provisional) & zero-cell rule | `PROPOSED` | Enforce configurable `>= 5` platform minimum in Phase 5; confirm exact `k` (`5`, `10`, or `11`) with DPCO during `DEC-019` DPIA review. |
| **`DEC-023`** | Nigerian DND SMS & transactional email vendors | `PROPOSED` | Select 1 DND-verified SMS vendor (`Termii` / `Africa's Talking` / `Infobip`) + 1 email vendor (`Resend` / `Postmark` / `SES` / `ZeptoMail`) with NDPA DPA & allow sender-ID registration lead time. |
| **`DEC-024`** | Independent external penetration-test vendor & scope | `PROPOSED` | Budget and book an external tester ahead of Phase 6 covering IDOR, RLS, MFA, Break-Glass, webhooks, and OWASP Top 10 (`0` Critical/High required for Gate B). |
| **`DEC-010`** | Tagline evolution beyond `Coordinated Campus Healthcare` | `DEFERRED` | Keep current tagline for tertiary launch; revisit only on non-campus vertical expansion (or bundle with `DEC-001` rebrand). |

### 4.3 Technical Residual Risks (`R-01`–`R-09` + Phase 2 Follow-Ups)

| ID | Item | Status | Target Phase | Suggested Fix |
|---|---|---|---|---|
| **`R-05`** | Table-wide `users` `UPDATE` grant | **`CLOSED` *(Phase 2)*** | Done (`0004`) | Narrowed to column-level grants (`ally_app_rw` & `ally_auth_svc`); verified live in PG16. |
| **`R-06`** | Remote GitHub Actions CI run | **`CLOSED` *(Phase 1b & 2)*** | Done | Green on `main` (`50946806930`) & `phase-2-core-workflows` (`50949598952`). Enable GitHub branch protection requiring all 3 checks. |
| **`D-02`** | Duplicate `AuthGuard` inside `m01-identity/api/` | **`CLOSED` *(Phase 2)*** | Done | Extracted to `apps/api/src/shared/security/auth.guard.ts` via `SESSION_VALIDATOR_TOKEN`. |
| **`R-01`** | In-memory `RateLimitService` & `lastUsedTotpStep` replay map | **`CLOSED` *(Phase 5)*** | Done (`RedisSecurityStore`) | Backed by **Redis 7** (`INCR`/`PEXPIRE` + `SET ... PX ... NX`); verified live across two simulated replicas. |
| **`R-02`** | Synthetic `mfa_secret_ref` (no KMS envelope encryption yet) | **`CLOSED` *(Phase 6)*** | Done (`KmsEnvelopeService`) | AES-256-GCM envelope encryption (`enc:v1:<keyId>:...`), key rotation via `MFA_ENCRYPTION_KEY_PREV`, tampered-tag rejection & `synthetic:` blocked in `production`. |
| **`R-03`** | Background worker runtime (`apps/api/src/worker.ts`) | **`CLOSED` *(Phase 5)*** | Done (`outbox-relay.service.ts`) | `FOR UPDATE SKIP LOCKED` outbox relay + expired-session sweeper using `ally_worker` (`NOBYPASSRLS`); verified live in PG16. |
| **`R-04`** | Web workspace route guards & live API wiring | **`CLOSED` *(Phase 5)*** | Done (`middleware.ts` + 5 UIs) | Next.js session-guard middleware with open-redirect sanitization + live `/api/v1/workspaces/*/bootstrap` fetch across all 5 workspaces. |
| **`P2-RLS-1`** | `students` RLS visibility (`LAB_%` & pre-claim `user_id IS NULL`) | **`CLOSED` *(Phase 3)*** | Done (`0005`) | Acyclic `student_user_id` ownership column; removed `OR user_id IS NULL` for `STUDENT`; `LAB_%` restricted to assigned appointments/orders. Verified live in PG16. |
| **`P2-SEC-1`** | `ProviderService.assertLabReadyForRole` internal `SYSTEM_WORKER` read | **Open** *(optional hardening)* | Phase 3+ | Current control exposes `void` only (zero credential leakage). Optionally replace with a narrow SQL `SECURITY DEFINER` boolean function. |
| **`DEP-MOD`** | `2` moderate `pnpm audit --prod` advisories (`0` high/critical) | **`CLOSED` *(Phase 6)*** | Done (`pnpm.overrides`) | Patched `semver >=7.8.6` and `cron-parser >=5.10.1` via root `pnpm.overrides`; `pnpm audit --prod` reports **`No known vulnerabilities found`**. |
| **`R-07`** | Non-fatal ESLint Next.js plugin warning in `next build` | **Open** *(informational)* | Phase 5 | Register `@next/eslint-plugin-next` in root `eslint.config.mjs`. |
| **`R-08`** | OneDrive `apps/web/.next` `EINVAL readlink` flake on local rebuilds | **Open** *(local Windows dev only)* | Local dev | Delete `apps/web/.next` prior to local rebuilds or move repo clone outside OneDrive. |
| **`R-09`** | Gate B legal/privacy/clinical/MLSCN blockers (`BLK-01`–`08`) | **`BLOCKED` *(Hard Stop)*** | Gate B | See §4.1 (`DEC-001`, `016`–`019`, `021`, `022`). |

---

## 5. Non-Negotiable Guardrails Quick Reference

1. **Coordinator Only (15 Rules):** AP Care never owns labs, collects/tests specimens, or diagnoses/authorises results. Partner labs retain clinical accountability. `presumptive_positive` always routes to `GC-MS` / `LC-MS/MS` confirmation — **zero** automatic expulsion, admission denial, or disciplinary hooks. Fees are outcome-independent (`10,000 bps`, integer kobo `BIGINT`, never hardcoded AE-FUNAI defaults). Amendments preserve original history verbatim.
2. **Exact 5 Workspaces:** (1) Student Portal, (2) Laboratory Portal, (3) University Dashboard (aggregate + `k`-suppression default; `FR-050` unlock), (4) AP Care Operations Console (no blanket clinical access; `FR-055` Break-Glass), (5) Quality & Audit Workspace.
3. **Exact 12 Modules (Modular Monolith — `ADR-001`/`012`):** `M01`–`M12` inside one API deployable; **no** microservices, Kubernetes, Kafka, or data warehouse without measured triggers.
4. **Database & Security:** PostgreSQL 16, `UUIDv7`, UTC `timestamptz`, composite `(tenant_id, id)` FKs, **`FORCE RLS` fail-closed**, `NOBYPASSRLS` roles, never trust browser-supplied `tenant_id`, anti-enumeration `404` on cross-tenant/peer lookups, zero PHI/tokens/results in URLs, logs, or SMS/email alerts.
5. **Brand & WCAG 2.2 AA:** Preserve `SRC-002` palette (`#3B3E95`, `#54C1C9`, `#7A6FB8`, `#272968`, `#333333`, `#F4F7FB`). Never put raw `#54C1C9` text/links on light backgrounds — use **`#1D6F77` / `#5E5399`**. Always display `AP Care` (never standalone `APC`). Calm Lavender/Plum styling for `presumptive_positive` (never alarm red). Persistent `SYNTHETIC DEMO DATA` banner on non-prod shells.
6. **Prohibited (`WNT-001`–`WNT-006`):** No auto-disciplinary actions, no outcome-linked pricing, no hardcoded `₦30,000`/`30/70`, no unapproved NDLEA/FME endorsement or integration claims, no raw PAN/CVV card storage, no real student data outside cleared Gate B production.

---

## 6. Central Reference Document Directory

### 6.1 Phase Verification, Security & Audit Reports (Repo Root)
- [`PHASE_12_WS4_PREP_PACK_REPORT.md`](PHASE_12_WS4_PREP_PACK_REPORT.md) — Phase 12 (Option B): 6 ready-to-dispatch external `WS-4` packages ([`docs/14-governance/ws4-packages/`](docs/14-governance/ws4-packages/README.md)) & validator
- [`PHASE_11_CLOUD_STAGING_PACK_REPORT.md`](PHASE_11_CLOUD_STAGING_PACK_REPORT.md) — Phase 11 (Option C): cloud synthetic staging pack, TLS/HSTS Caddy, Terraform blueprint (`DEC-017`), 8 alerts, Trivy CI workflow & validator
- [`PHASE_10_VISUAL_QA_AND_A11Y_REPORT.md`](PHASE_10_VISUAL_QA_AND_A11Y_REPORT.md) — Phase 10 (Option A / Track C): Playwright + `axe-core` (`66/66` PASS), `2` real WCAG 2.2 AA fixes & [`MANUAL_AT_SIGNOFF_WORKBOOK.md`](docs/10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md)
- [`PHASE_9_WORKFLOW_INTEGRATION_REPORT.md`](PHASE_9_WORKFLOW_INTEGRATION_REPORT.md) — Phase 9 (Option A / Track B): typed CSRF/cookie API client, 5-workspace API wiring & `98/98` test proof
- [`PHASE_8_UI_COMPLETION_REPORT.md`](PHASE_8_UI_COMPLETION_REPORT.md) — Phase 8 (Option A / Track A): shared WCAG 2.2 AA UI library & 24 canonical workspace routes (`30/30` static pages)
- [`GATE_B_READINESS_DOSSIER.md`](GATE_B_READINESS_DOSSIER.md) — External `WS-4` action pack, pen-test/NVDA/TalkBack/15m `k6` worksheets, rollback/kill-switch runbook & 7-role Go/No-Go sign-off
- [`PHASE_6_HARDENING_AND_GATE_A_REPORT.md`](PHASE_6_HARDENING_AND_GATE_A_REPORT.md) — Phase 6 / Gate A hardening summary, `R-02`/`DEP-MOD` closures, `TC-SEC`/`TC-ACC` results & remaining Gate B requirements
- [`PHASE_6_DR_RESTORE_DRILL_REPORT.md`](PHASE_6_DR_RESTORE_DRILL_REPORT.md) — Live AES-256-GCM encrypted backup & isolated restore drill proof (`7.73 s`, `2|10000|0|0|44`)
- [`docs/10-quality-assurance/reports/LTR-2026-12-22-PHASE6-LOCAL-BASELINE.md`](docs/10-quality-assurance/reports/LTR-2026-12-22-PHASE6-LOCAL-BASELINE.md) — Local 10,000-student `EXPLAIN ANALYZE` & cross-tenant load benchmark
- [`PHASE_5_DELIVERY_REPORT.md`](PHASE_5_DELIVERY_REPORT.md) — Phase 5 (`M10`–`M12`, 5 workspaces, `R-01`/`R-03`/`R-04` closures) deliverables, test counts & exit codes
- [`PHASE_5_SECURITY_AND_RLS_MATRIX.md`](PHASE_5_SECURITY_AND_RLS_MATRIX.md) — Complete 44/44 `FORCE RLS` table inventory, SoD triggers, Redis, worker & middleware proofs
- [`PHASE_4_DELIVERY_REPORT.md`](PHASE_4_DELIVERY_REPORT.md) — Phase 4 (`M09`) deliverables, webhook replay & double-entry ledger evidence & exit codes
- [`PHASE_4_FINANCIAL_SECURITY_MATRIX.md`](PHASE_4_FINANCIAL_SECURITY_MATRIX.md) — Complete 37-table `FORCE RLS`, deferred balance trigger & Maker/Checker SoD matrix
- [`PHASE_3_DELIVERY_REPORT.md`](PHASE_3_DELIVERY_REPORT.md) — Phase 3 (`M07`–`M08`) deliverables, clinical safety controls, test results & exit codes
- [`PHASE_3_CLINICAL_SECURITY_MATRIX.md`](PHASE_3_CLINICAL_SECURITY_MATRIX.md) — Complete 27-table `FORCE RLS` & clinical isolation verification matrix (`P2-RLS-1` closed)
- [`PHASE_2_DELIVERY_REPORT.md`](PHASE_2_DELIVERY_REPORT.md) — Phase 2 (`M03`–`M06`) deliverables, fixes, test/race results & exit codes
- [`PHASE_2_SECURITY_AND_RLS_MATRIX.md`](PHASE_2_SECURITY_AND_RLS_MATRIX.md) — Complete 21-table `FORCE RLS` & grants matrix + `R-05` & Phase 3 `students` follow-up
- [`PHASE_1B_REMEDIATION_REPORT.md`](PHASE_1B_REMEDIATION_REPORT.md) — Phase 1b remediation of all 11 findings
- [`PHASE_1B_SECURITY_VERIFICATION.md`](PHASE_1B_SECURITY_VERIFICATION.md) — Live PG16 Phase 1b security verification evidence
- [`PHASE_1B_DATABASE_ACCESS_MATRIX.md`](PHASE_1B_DATABASE_ACCESS_MATRIX.md) — Phase 1b 8-table access matrix & role grants
- [`PHASE_1B_REMAINING_GAPS.md`](PHASE_1B_REMAINING_GAPS.md) — Original `R-01`–`R-09` residual risk register
- [`PHASE_1B_REMOTE_CI_REPORT.md`](PHASE_1B_REMOTE_CI_REPORT.md) — Remote CI remediation log (`4bceffa`)
- [`PHASE_1B_MERGE_READINESS.md`](PHASE_1B_MERGE_READINESS.md) — Independent Phase 1b diff & merge readiness audit
- [`PHASE_1B_ARCHITECTURE_REVIEW.md`](PHASE_1B_ARCHITECTURE_REVIEW.md) — Architecture consistency review & `D-02` record
- [`PHASE_1_FINAL_VERIFICATION_REPORT.md`](PHASE_1_FINAL_VERIFICATION_REPORT.md) — Baseline Phase 1 audit (`3fba277`)
- [`PHASE_1_REMAINING_GAPS.md`](PHASE_1_REMAINING_GAPS.md) · [`PHASE_1_SECURITY_TEST_RESULTS.md`](PHASE_1_SECURITY_TEST_RESULTS.md)

### 6.2 Canonical Product, Architecture, Governance & Agent Docs (`docs/` & Root)
| Domain | Primary Reference Documents |
|---|---|
| **Overview & Index** | [`README.md`](README.md) · [`docs/00-foundation/DOCUMENTATION_INDEX.md`](docs/00-foundation/DOCUMENTATION_INDEX.md) · [`docs/00-foundation/source-register.md`](docs/00-foundation/source-register.md) · [`docs/00-foundation/PROJECT_CHARTER.md`](docs/00-foundation/PROJECT_CHARTER.md) · [`docs/FINAL_PROJECT_READINESS_REPORT.md`](docs/FINAL_PROJECT_READINESS_REPORT.md) |
| **Governance & Decisions** | [`docs/14-governance/DECISION_REGISTER.md`](docs/14-governance/DECISION_REGISTER.md) (`DEC-001`–`025`) · [`docs/14-governance/OPEN_DECISIONS.md`](docs/14-governance/OPEN_DECISIONS.md) · [`docs/14-governance/RISK_REGISTER.md`](docs/14-governance/RISK_REGISTER.md) · [`docs/14-governance/REQUIREMENTS_TRACEABILITY.md`](docs/14-governance/REQUIREMENTS_TRACEABILITY.md) |
| **Market & Naming** | [`docs/01-market-research/NAME_AND_TRADEMARK_RISK.md`](docs/01-market-research/NAME_AND_TRADEMARK_RISK.md) · [`docs/01-market-research/COMPETITIVE_LANDSCAPE.md`](docs/01-market-research/COMPETITIVE_LANDSCAPE.md) · [`docs/01-market-research/MARKET_OPPORTUNITY.md`](docs/01-market-research/MARKET_OPPORTUNITY.md) |
| **Product & UX** | [`docs/03-product/PRODUCT_REQUIREMENTS.md`](docs/03-product/PRODUCT_REQUIREMENTS.md) · [`docs/03-product/MVP_DEFINITION.md`](docs/03-product/MVP_DEFINITION.md) · [`docs/04-user-experience/INFORMATION_ARCHITECTURE.md`](docs/04-user-experience/INFORMATION_ARCHITECTURE.md) · [`docs/04-user-experience/USER_STORIES.md`](docs/04-user-experience/USER_STORIES.md) |
| **Brand & Design System** | [`docs/05-brand-and-design/BRAND_GUIDELINES.md`](docs/05-brand-and-design/BRAND_GUIDELINES.md) · [`docs/05-brand-and-design/DESIGN_SYSTEM.md`](docs/05-brand-and-design/DESIGN_SYSTEM.md) · [`docs/05-brand-and-design/DESIGN_TOKENS.md`](docs/05-brand-and-design/DESIGN_TOKENS.md) · [`docs/05-brand-and-design/SCREEN_INVENTORY.md`](docs/05-brand-and-design/SCREEN_INVENTORY.md) |
| **Architecture, DB & API** | [`docs/07-system-architecture/SYSTEM_ARCHITECTURE.md`](docs/07-system-architecture/SYSTEM_ARCHITECTURE.md) · [`docs/07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md`](docs/07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md) · [`docs/07-system-architecture/TECH_STACK_RECOMMENDATION.md`](docs/07-system-architecture/TECH_STACK_RECOMMENDATION.md) · [`docs/08-data-and-integrations/DATABASE_DESIGN.md`](docs/08-data-and-integrations/DATABASE_DESIGN.md) · [`docs/08-data-and-integrations/API_SPECIFICATION.md`](docs/08-data-and-integrations/API_SPECIFICATION.md) · [`docs/08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md`](docs/08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md) |
| **Security, Clinical & QA** | [`docs/09-security-and-compliance/SECURITY_ARCHITECTURE.md`](docs/09-security-and-compliance/SECURITY_ARCHITECTURE.md) · [`docs/09-security-and-compliance/ROLE_PERMISSION_MATRIX.md`](docs/09-security-and-compliance/ROLE_PERMISSION_MATRIX.md) · [`docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md`](docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md) · [`docs/10-quality-assurance/RELEASE_CHECKLIST.md`](docs/10-quality-assurance/RELEASE_CHECKLIST.md) |
| **Roadmap & Handoff** | [`docs/13-delivery-roadmap/PRE_GATE_B_EXECUTION_PHASES.md`](docs/13-delivery-roadmap/PRE_GATE_B_EXECUTION_PHASES.md) (`RDM-007` Phases 8–12) · [`docs/13-delivery-roadmap/MVP_DELIVERY_PLAN.md`](docs/13-delivery-roadmap/MVP_DELIVERY_PLAN.md) · [`docs/13-delivery-roadmap/PRODUCT_ROADMAP.md`](docs/13-delivery-roadmap/PRODUCT_ROADMAP.md) · [`docs/15-development-handoff/DEVELOPMENT_HANDOFF.md`](docs/15-development-handoff/DEVELOPMENT_HANDOFF.md) |
| **Agent Instructions** | [`AGENTS.md`](AGENTS.md) · [`GEMINI.md`](GEMINI.md) · [`.agents/rules/ally-care-core-constraints.md`](.agents/rules/ally-care-core-constraints.md) · `.agents/skills/` (`12` domain skills) |

---

## 7. Immediate Next Steps & External `WS-4` Launch Checklist

1. **Dispatch External `WS-4` Packages (Parallel):** Send Packages **01–04** & **06** from [`docs/14-governance/ws4-packages/README.md`](docs/14-governance/ws4-packages/README.md) to IP counsel (`DEC-001`), licensed DPCO (`DEC-017`–`019`, `022`), clinical/MLSCN adviser (`DEC-021`), pilot institution (`DEC-016`), and PSP/SMS/email vendors (`DEC-014`, `023`).
2. **Deploy Synthetic Cloud Staging & Run External Pen-Test:** Follow [`infra/cloud/STAGING_DEPLOY_RUNBOOK.md`](infra/cloud/STAGING_DEPLOY_RUNBOOK.md), run the full 15-minute `k6` suite (`tests/load/`), execute manual NVDA & Android TalkBack checks ([`MANUAL_AT_SIGNOFF_WORKBOOK.md`](docs/10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md)), and commission Package **05** external penetration test (`DEC-024`, `0` Critical/High exit criterion).
3. **Maintain Hard Gate B Lock Until Signed References Return:** Zero real student, specimen, clinical, notification, or PSP data enters any environment until `GATE_B_LEGAL_SIGNOFF_REF`, `GATE_B_CLINICAL_SIGNOFF_REF`, `GATE_B_PENTEST_REPORT_REF`, and `GATE_B_PILOT_MSA_REF` are genuine signed artifacts and `node infra/scripts/gate-b-preflight.mjs --mode=require-gate-b` exits `0`.
4. **Controlled Pilot Cutover:** Complete unanimous 7-role sign-off in [`GATE_B_READINESS_DOSSIER.md`](GATE_B_READINESS_DOSSIER.md) §5, replace `terraform_data` placeholders for the `DEC-017`-approved region, and run one internal `NGN 100` live payment + full refund reconciled to `0 kobo` prior to student launch.
