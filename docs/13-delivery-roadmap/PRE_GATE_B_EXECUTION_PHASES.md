# AP Care — Pre-Gate B Execution Phases (Option A → Option C → Option B)

| Field | Value |
|---|---|
| **Document ID** | `RDM-007` |
| **Status** | `APPROVED BASELINE — READY FOR PHASE 8` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-25` |
| **Parent `main` Baseline** | `52a4c8f` (Phases 0–7 merged, CI Run [`51852974713`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51852974713) **`success`**, `91/91` tests, `44/44 FORCE RLS`, `86` OpenAPI paths, `0` prod vulnerabilities) |
| **Data Policy (`WNT-006`)** | **100% synthetic data ONLY** throughout Phases 8–12 (`TEN-SYN-*`, `LAB-SYN-*`, `.invalid` domains). |
| **Gate B Status** | **`NO-GO — BLOCKED`** *(Hard-locked by `infra/scripts/gate-b-preflight.mjs --mode=require-gate-b` exit `2` until external `WS-4` sign-offs clear)* |
| **Dependencies** | [`../../IMPLEMENTATION_PLAN_AND_REPORT.md`](../../IMPLEMENTATION_PLAN_AND_REPORT.md), [`../../GATE_B_READINESS_DOSSIER.md`](../../GATE_B_READINESS_DOSSIER.md), [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md), [`../10-quality-assurance/ACCESSIBILITY_TESTING.md`](../10-quality-assurance/ACCESSIBILITY_TESTING.md) |

> **Purpose:** Breaks the founder's approved pre-Gate B sequence (**Option A [Tracks A, B, C]** → **Option C [Cloud Synthetic Staging Pack]** → **Option B [External `WS-4` Founder Prep Pack]**) into five independently verifiable, branch-governed execution phases (**Phases 8–12**) while enforcing strict separation between synthetic UI/engineering progress and restricted live clinical operations.

---

## 1. Gate B Boundary Matrix (Allowed vs. Strictly Restricted)

### 1.1 What Can Proceed During Gate B (`100% Synthetic Data Only`)

| UI / Engineering Area | Approved Scope During Phases 8–12 |
|---|---|
| **Student Portal** | Registration screens, profile, consent/authorisation journey, programme selection, appointment booking/rescheduling interface, and status tracking |
| **Laboratory Portal** | Partner dashboard, specimen workflow screens (CoC intake/handoff/rejection), result-entry interface, and MLS review queues using **synthetic records only** |
| **University Dashboard** | Programme overview, `k`-suppressed aggregate statistics (charts + accessible tables), student coordination, CSV dry-run/commit UI, and reporting/exports |
| **AP Care Operations** | Institution management, partner management, scheduling templates, finance/reconciliation/refund controls, support, DLQ/escalations, and Break-Glass administrative controls |
| **Quality & Audit** | Audit history explorer, compliance dashboards, incident management, CAPA (`Owner != Verifier`), confidential clinical appeals, and evidence tracking |
| **Shared UI & Polish** | Navigation, design system components, responsive `360px` mobile layouts, WCAG 2.2 AA accessibility, loading skeletons, empty states, error banners, dashboards, charts, tables, and in-app notification centre |

### 1.2 What Must Remain Strictly Restricted Before Gate B `GO`

| Feature / Operation | Hard Restriction Before Gate B `GO` |
|---|---|
| **Real student clinical onboarding** | Synthetic data only (`WNT-006`) |
| **Real specimen processing** | No live specimen intake, labelling, or custody workflows |
| **Real laboratory results** | No live result submission, validation, or release |
| **Clinical result decisions** | No real clinical decisions or adverse actions (zero auto-expulsion/admission-denial/disciplinary hooks) |
| **Institutional deployment** | No live pilot activation without signed approval (`DEC-016`) |
| **Real participant notifications** | No operational pilot SMS/email sends (`INT_SMS_LIVE=false`, `INT_EMAIL_LIVE=false`) |
| **Production clinical data** | No real health data processing before formal legal/NDPA/clinical authorisation (`DEC-017`–`022`) |

> **UI vs. Live Workflow Separation Rule:** A UI screen may exist before Gate B `GO` without its real-world clinical operation being enabled. For example, a laboratory technician may inspect and exercise a specimen-processing interface populated strictly with synthetic fixtures — that interface **must visibly display the persistent `SYNTHETIC DEMO DATA` banner**, must **not** accept real specimens, and must **not** represent synthetic outcomes as genuine clinical results.

---

## 2. Execution Sequence Overview (`Phases 8–12`)

```mermaid
flowchart LR
    M["main (52a4c8f)\nPhases 0-7 MERGED"] --> P8["Phase 8 — Opt A / Track A\nProduct UI Completion"]
    P8 --> P9["Phase 9 — Opt A / Track B\nControlled API Integration"]
    P9 --> P10["Phase 10 — Opt A / Track C\nPlaywright, axe-core & A11y"]
    P10 --> P11["Phase 11 — Opt C\nCloud Synthetic Staging Pack"]
    P11 --> P12["Phase 12 — Opt B\nWS-4 Legal/Clinical/RFP Pack"]
    P12 --> GB["Gate B — Live Pilot\nBLOCKED UNTIL EXTERNAL GO"]
    EXT["External Counsel, DPCO,\nMLSCN, Pilot MSA & Pen-Test"] -.->|"Required to unblock"| GB
```

| Phase | Track / Option | Branch | Key Goal | Status |
|---|---|---|---|---|
| **Phase 8** | Option A / **Track A** — Product UI Completion | `phase-8-ui-completion` | Shared design system library + complete responsive 5-workspace screen trees & journeys (synthetic state) | **`NEXT — READY TO START`** |
| **Phase 9** | Option A / **Track B** — Controlled Workflow Integration | `phase-9-workflow-integration` | Typed API client wiring all 5 workspaces to the `86` `/api/v1/*` endpoints with RBAC/CSRF/Idempotency guards | `PLANNED` |
| **Phase 10** | Option A / **Track C** — Quality, Visual QA & Accessibility | `phase-10-visual-qa-a11y` | Playwright E2E + `@axe-core/playwright` (`0` critical/serious), keyboard/reflow/360px tests & manual NVDA/TalkBack workbook | `PLANNED` |
| **Phase 11** | **Option C** — Cloud Synthetic Staging Deployment Pack | `phase-11-cloud-staging-pack` | Cloud IaC/manifests, TLS/HSTS proxy, GitHub Actions image build + Trivy scan & automated post-deploy smoke pipeline | `PLANNED` |
| **Phase 12** | **Option B** — External `WS-4` Founder Prep Pack | `phase-12-ws4-founder-prep-pack` | Ready-to-send counsel, DPCO/NDPA/DPIA, clinical/MLSCN SOP, pilot MSA term sheet, pen-test RFP & vendor scorecards | `PLANNED` |

---

## 3. Detailed Phase Specifications

### 3.1 Phase 8 — Option A / Track A: Product UI Completion
- **Branch:** `phase-8-ui-completion` *(branched off `main`)*
- **Objective:** Build the complete, cohesive, accessible UI component system and multi-screen workspace layouts for all 5 AP Care workspaces using strictly synthetic preview data.
- **Deliverables:**
  1. **Shared UI Library (`apps/web/src/components/ui/`):**
     - `DataTable` (responsive horizontal scroll container, sticky headers, `<th scope="col">`, sort indicators, pagination bar, empty/loading rows).
     - `AccessibleChartWithTable` (SVG/HTML bar & progress charts with explicit `<title>`/`<desc>`, hatched `<k>`-suppressed bars, **never hue-only**, paired with keyboard-operable `<table>` toggle).
     - `Modal` & `Drawer` (focus trap, `Esc` to close, return focus to trigger, `aria-modal="true"`).
     - `NotificationCenter` (in-app privacy-safe alert drawer, unread counter, channel preferences panel with `security`/`legal` locked ON).
     - `EmptyState`, `LoadingSkeleton` (`aria-busy="true"`), `ErrorBanner` (retry button + correlation ID display), `Toast` (`aria-live="polite"` without sensitive clinical text), and `StepProgress` indicator.
  2. **Role-Specific Multi-Screen Workspaces (DEC-025 canonical routes):**
     - **Student Portal (`/student/*`):** `home`, `programmes` (selection & eligibility), `onboarding` (registration/profile + consent/authorisation journey), `appointments` (slot selector, reschedule & pass view), `updates` (status timeline, `PresumptivePositiveCard`, notifications, confidential support/appeal).
     - **Laboratory Portal (`/lab/*`):** `dashboard` (assigned queues & TAT), `check-in` (arrival identity check), `specimens` (synthetic CoC intake/handoff/rejection/recollection), `results` (draft entry & MLS single/dual-control review queue), `referrals` (`GC-MS`/`LC-MS/MS` confirmatory tracking). *Prominent synthetic-only disclaimer on every lab screen.*
     - **University Dashboard (`/institution/*`):** `dashboard` (aggregate KPIs & `k`-suppressed charts/table toggle), `programmes` (overview & status), `cohort` (coordination & CSV import wizard shell), `reports` (dual-checked async export center & purpose-declared `FR-050` unlock screen).
     - **AP Care Operations (`/ops/*`):** `dashboard` (operational control plane), `institutions` (tenant & config management), `partners` (partner lab onboarding & scheduling templates), `finance` (fee schedules, reconciliation exceptions & Maker/Checker refunds), `support` (tickets, DLQ retry panel & Break-Glass request console — zero blanket clinical access).
     - **Quality & Audit (`/qa/*`):** `dashboard` (compliance overview), `audit` (immutable audit history explorer with filter/cursor UI), `credentials` (MLSCN verification queue), `incidents` (CAPA register & evidence refs), `break-glass` (pending dual-approval queue & confidential appeals).
  3. **Design & Accessibility Guardrails:** Preserve untouched `SRC-002` palette (`#3B3E95`, `#54C1C9` dark-surface/graphic only, `#7A6FB8`, `#272968`, `#333333`, `#F4F7FB`), mandatory `DEC-008` light-canvas tokens (`#1D6F77`, `#5E5399`), calm Lavender/Plum `#6B3FA0` for presumptive positives, `>= 44×44px` mobile touch targets (`360px` bottom nav), `AP Care` brand name (never standalone `APC`), persistent `SYNTHETIC DEMO DATA` banner.
- **Verification Gate:** Expanded `design-compliance.test.ts` & `accessibility-tc-acc.test.ts`, Next.js build (`0`), ESLint (`0`), TypeScript strict (`0`), remote CI (3/3 jobs `success`).
- **Deliverable Report:** `PHASE_8_UI_COMPLETION_REPORT.md` → **STOP & confirm merge.**

### 3.2 Phase 9 — Option A / Track B: Controlled Workflow Integration
- **Branch:** `phase-9-workflow-integration`
- **Objective:** Replace synthetic static UI state with a typed, CSRF/cookie-authenticated API client wired to the existing **86** `/api/v1/*` endpoints under full server-side RBAC/ABAC/RLS enforcement.
- **Deliverables:**
  1. **Typed API Client (`apps/web/src/lib/api-client.ts`):** `credentials: "include"`, automatic `X-CSRF-Token` from `ap_care_csrf` cookie on mutating requests, `Idempotency-Key` support, RFC 9457 `ProblemDetailsEnvelope` error mapping (`ERR_*` codes to calm user-friendly messages + correlation IDs), `401` sign-in redirect.
  2. **End-to-End Wired Synthetic Flows Across All 5 Workspaces:**
     - Auth: `/auth/sign-in` → `/auth/mfa` → role-based redirect to correct workspace + context-switch selector + POST logout.
     - Student: eligibility → voluntary authorisation → sandbox invoice/payment status (no raw card fields) → slot booking/reschedule → status tracking → notifications & confidential appeal submission.
     - Lab: assigned order check-in → pseudonymised specimen intake & CoC append/rejection → draft result entry → MLS single/dual-control authorisation → confirmatory referral link *(synthetic mode locked)*.
     - University: programme view → live `k`-suppressed cohort analytics → CSV dry-run/commit → dual-checked CSV export request/download → `FR-050` purpose-declared access form (`UNI_CLINICAL_AUTH_VIEWER` only).
     - Ops: tenant/org-unit/lab management → scheduling template generator → fee schedule/reconciliation/Maker-Checker refund actions → comms DLQ retry → Break-Glass request form.
     - QA: cursor-paginated audit explorer → MLSCN dual-control credential verification → CAPA open/close (`Owner != Verifier` + evidence ref) → Break-Glass approve/reject (`Approver != Requester`) → confidential clinical appeals.
  3. **Live Workflow Controls:** Confirm unapproved flags (`INT_NDLEA_ENABLED`, `INT_SIS_ENABLED`, `INT_IDV_NIN_ENABLED`, `INT_LIS_ENABLED`, `INT_PSP_LIVE`, `INT_SMS_LIVE`, `INT_EMAIL_LIVE`) stay strictly `"false"`; zero client-trusted `tenant_id` or `role`.
- **Verification Gate:** Unit tests for `api-client.ts`, live PG16 + Redis 7 verification suite (`REQUIRE_DB_TESTS=true`, zero skips), OpenAPI drift check (`0`), build/lint/typecheck (`0`), remote CI (3/3 jobs `success`).
- **Deliverable Report:** `PHASE_9_WORKFLOW_INTEGRATION_REPORT.md` → **STOP & confirm merge.**

### 3.3 Phase 10 — Option A / Track C: Visual QA, Playwright E2E & Accessibility Hardening
- **Branch:** `phase-10-visual-qa-a11y`
- **Objective:** Prove end-to-end usability, responsive mobile fidelity, and WCAG 2.2 AA compliance across all 5 workspaces via automated browser tests plus a human assistive-tech sign-off workbook.
- **Deliverables:**
  1. **Playwright + `@axe-core/playwright` Suite (`tests/e2e/`):**
     - Core journeys across all 5 workspaces on **desktop (`1280×800`)** and **mobile (`360×800` + throttled 3G profile on Student Portal)**.
     - Automated `axe-core` scan (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) asserting **`0` critical or serious violations**.
     - Keyboard-only traversal (`Tab`/`Shift+Tab`/`Enter`/`Space`/`Esc`), skip-link jump, modal focus trap/return, and `SC 2.4.11` focus-not-obscured checks.
     - `320px` reflow (zero 2D horizontal overflow outside scrollable tables), `>= 44×44px` mobile touch target bounding-box checks, `prefers-reduced-motion: reduce`, paste-friendly auth (`SC 3.3.8`), and `AC-PRESUMP-CARD` copy assertion.
     - Screenshot artifacts archived outside production bundles for visual QA inspection (strictly synthetic data, `SYNTHETIC DEMO DATA` banner visible).
  2. **Manual Assistive-Tech Workbook (`docs/10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md`):** Step-by-step script for human **NVDA (Windows)** and **TalkBack (mid-range Android)** verification (`TC-ACC-03`, `04`, `05`) — clearly keeping manual checks honestly marked `PENDING HUMAN EXECUTION` until performed on real devices.
  3. **UX & Usability Fixes:** Address every defect surfaced by Playwright/axe-core/visual review before closing Phase 10.
- **Verification Gate:** Playwright + axe-core green, full monorepo suite green, `0` prod vulnerabilities, remote CI (3/3 jobs `success`).
- **Deliverable Report:** `PHASE_10_VISUAL_QA_AND_A11Y_REPORT.md` → **STOP & confirm merge.**

### 3.4 Phase 11 — Option C: Cloud Synthetic Staging Deployment Pack
- **Branch:** `phase-11-cloud-staging-pack`
- **Objective:** Prepare everything needed to deploy the **100% synthetic staging stack** online for stakeholder demos, full 15-minute `k6` load testing, and independent external penetration testing (`DEC-024`) — without locking into an unapproved production cloud region before `DEC-017` clears.
- **Deliverables:**
  1. **Cloud Deployment Templates (`infra/cloud/`):**
     - Platform-neutral container deployment manifests / Terraform skeleton (API, Worker, Web, managed PostgreSQL 16 + PITR backups, Redis 7, private encrypted object storage bucket with zero public ACLs).
     - TLS 1.2+/1.3 + HSTS reverse proxy config (Caddy / Nginx reference).
     - `.env.staging.example` (documented placeholders ONLY — zero real secrets, all `INT_*` flags locked `"false"`).
     - Observability & alerting baseline rules (`5xx` spike, `/health/ready` failure, DB pool exhaustion, Redis outage, DLQ/webhook failures, unexpected Break-Glass grant, repeated cross-tenant `403` spikes, backup job failure).
  2. **GitHub Actions Container Build & Scan Workflow (`.github/workflows/container-staging.yml`):** Builds `api`, `worker`, and `web` targets from `infra/docker/*.Dockerfile`, runs **Trivy** vulnerability scan (`CRITICAL`/`HIGH`), and supports post-deploy `staging-smoke.mjs` + `gate-b-preflight.mjs --mode=staging-audit`.
  3. **Staging Operations Runbook (`infra/cloud/STAGING_DEPLOY_RUNBOOK.md`):** Step-by-step deploy, migrate, synthetic seed, `pnpm db:seed:load`, `k6` execution, DR restore drill, and teardown instructions.
- **Verification Gate:** Config/YAML/Docker validation, Gitleaks/Semgrep clean, remote CI (3/3 jobs `success`).
- **Deliverable Report:** `PHASE_11_CLOUD_STAGING_PACK_REPORT.md` → **STOP & confirm merge.**

### 3.5 Phase 12 — Option B: External `WS-4` Founder Legal, Clinical & Pen-Test Prep Pack
- **Branch:** `phase-12-ws4-founder-prep-pack`
- **Objective:** Equip the founder with copy-ready, counsel/specialist-grade engagement packages to unblock every external **Gate B** dependency in parallel without fabricating any legal, clinical, or regulatory approval.
- **Deliverables (`docs/14-governance/ws4-packages/`):**
  1. `01_CAC_AND_TRADEMARK_COUNSEL_BRIEF.md` (`DEC-001` — `AP Care` / `AP Care Health Technologies Limited`, Nice Classes `35, 36, 42, 44`, BAS Group/`ALLYCare` clearance questions, domain matrix).
  2. `02_NDPA_2023_DPCO_AND_DPIA_PACKAGE.md` (`DEC-017`, `018`, `019`, `022` — residency/TIA questionnaire, tripartite Controller/Processor allocation & DPA checklist, NDPA §28 DPIA structured template, lawful basis vs coerced consent memo, under-18 minor/guardian SOP prompts, retention policy schedule table).
  3. `03_CLINICAL_AND_MLSCN_GOVERNANCE_PACK.md` (`DEC-021` — clinical/lab SOP approval checklist, confirmatory `GC-MS`/`LC-MS/MS` & MRO review questions, independent lab responsibility schedule, MLSCN verification dossier template).
  4. `04_PILOT_INSTITUTION_MSA_TERM_SHEET.md` (`DEC-016` — non-punitive, support-first pilot term sheet, outcome-independent `10,000 bps` fee schedule placeholder, `k`-suppression & `FR-050` rules, explicit ban on automated adverse decisions).
  5. `05_EXTERNAL_PENTEST_RFP.md` (`DEC-024` — scoped rules of engagement, staging test-account matrix, `TC-SEC-01`–`22` coverage, `0` Critical/High exit criterion).
  6. `06_PSP_AND_DND_VENDOR_SCORECARD.md` (`DEC-014`, `023` — vendor-neutral evaluation matrix for Nigerian PSPs incl. Remita/TSA check + DND-verified SMS/email providers with NDPA DPA requirements).
- **Verification Gate:** Cross-document link integrity check, zero fabricated approvals/citations, `gate-b-preflight.mjs` remains hard-locked until real external sign-off references exist, remote CI (3/3 jobs `success`).
- **Deliverable Report:** `PHASE_12_WS4_PREP_PACK_REPORT.md` → **STOP & confirm merge.**

---

## 4. Standard Per-Phase Execution Governance

Every phase from Phase 8 through Phase 12 follows the identical engineering discipline established in Phases 1–7:
1. Create a dedicated feature branch off `main` (never commit feature code directly to `main`; preserve `3fba277a50c7462d6fd175a9597547db5271ddec` in ancestry).
2. Enforce all 15 non-negotiable clinical/business rules, `44/44 FORCE RLS`, `NOBYPASSRLS` DB roles, pure domain boundaries, WCAG 2.2 AA contrast tokens, and 100% synthetic data.
3. Run the full local verification suite (zero skipped required tests, lint, typecheck, OpenAPI drift check, build, `pnpm audit --prod`).
4. Write the phase delivery report and update [`../../IMPLEMENTATION_PLAN_AND_REPORT.md`](../../IMPLEMENTATION_PLAN_AND_REPORT.md).
5. Push branch and confirm **all 3 remote GitHub Actions jobs (`quality-and-security`, `sast`, `secret-scan`) finish `success`**.
6. **STOP** and wait for explicit founder approval before merging to `main` or beginning the next phase.
