# AP Care — Phase 8 Delivery Report (Option A / Track A: Product UI Completion)

| Field | Value |
|---|---|
| **Document ID** | `REP-P8-001` |
| **Phase** | **Phase 8 — Option A / Track A: Product UI Completion** |
| **Branch** | `phase-8-ui-completion` *(branched off `main` @ `b749ab9`)* |
| **Preserved Phase 1 Checkpoint** | `3fba277a50c7462d6fd175a9597547db5271ddec` *(intact in ancestry)* |
| **Data Policy (`WNT-006`)** | **100% synthetic data ONLY** (`TEN-SYN-*`, `LAB-SYN-*`, `SYN-SPEC-*`, `.invalid` domains) |
| **Gate B Status** | **`NO-GO — BLOCKED`** *(zero live clinical/specimen/notification/payment workflows enabled)* |
| **Date** | `2026-12-25` |

---

## 1. Executive Summary

Phase 8 completes the **shared accessible UI component system** and **full multi-screen responsive route trees** across all five distinct AP Care workspaces using strictly synthetic preview fixtures per [`docs/13-delivery-roadmap/PRE_GATE_B_EXECUTION_PHASES.md`](docs/13-delivery-roadmap/PRE_GATE_B_EXECUTION_PHASES.md) (`RDM-007`).

Every screen preserves the untouched `SRC-002` visual palette, mandatory `DEC-008` light-canvas accessible contrast tokens (`#1D6F77` / `#5E5399`), canonical `DEC-025` routes, calm Lavender/Plum (`#6B3FA0`) presumptive-positive messaging, persistent `SYNTHETIC DEMO DATA` banner, and `>= 44×44px` mobile touch targets. All `/lab/*` screens and `/qa/break-glass` additionally display `<SyntheticClinicalNotice />` warning operators that live specimen and result workflows are disabled pending Gate B `GO`.

> **Count Precision Note:** The initial planning outline loosely referenced "25" screens. The implemented canonical workspace route tree comprises **24 workspace routes** (`5` Student + `5` Laboratory + `4` University + `5` Operations + `5` Quality & Audit), plus `3` public/auth routes (`/`, `/auth/sign-in`, `/auth/mfa`) and `/_not-found` — **30 static routes prerendered cleanly** by Next.js 15.5.31.

---

## 2. Shared UI Library & Shell Upgrades

| File | Components / Enhancements | Accessibility & Guardrails |
|---|---|---|
| `apps/web/src/components/ui/states.tsx` | `MetricCard`, `EmptyState`, `LoadingSkeleton`, `ErrorBanner`, `StepProgress`, `SyntheticClinicalNotice` | `aria-busy`, `role="alert"`, `role="note"`, `aria-current="step"`, explicit text + colour states |
| `apps/web/src/components/ui/data-table.tsx` | `DataTable` | Native semantic `<table>`, `caption`, `scope="col"`, `aria-sort`, `overflow-x-auto`, search filter, empty/loading states |
| `apps/web/src/components/ui/accessible-chart.tsx` | `AccessibleChartWithTable` | Hatched stripes for `< k`-suppressed cells (never hue-only), paired `"View as Table"` / `"View as Chart"` toggle (`aria-pressed`) |
| `apps/web/src/components/ui/modal-drawer.tsx` | `ModalDrawer` | `role="dialog"`, `aria-modal="true"`, `Escape` handler, `44×44px` close button |
| `apps/web/src/components/ui/notification-center.tsx` | `NotificationCenter` | Slide-over privacy-safe alert drawer, unread badge, mark-read, channel toggles (`security`/`legal` locked ON) |
| `apps/web/src/components/workspace-shell.tsx` | Upgraded `WorkspaceShell` | `"use client"`, active-route `aria-current="page"`, mobile drawer toggle (`44×44px`), `min-h-[48px]` Student 4-tab mobile bottom nav, integrated `NotificationCenter` |
| `apps/web/src/lib/synthetic-fixtures.ts` | Canonical nav configs & synthetic datasets | `TEN-SYN-*`, `LAB-SYN-*`, `SYN-SPEC-*`, `.invalid` domains; zero legacy hardcoded pricing or `30/70` splits |

---

## 3. Complete 24-Route Workspace Matrix (`DEC-025`)

### 3.1 Student Portal (`5` routes — `STUDENT_NAV`)
- `/student/home` — guided onboarding overview & quick navigation
- `/student/programmes` — available programmes & eligibility summary
- `/student/onboarding` — registration, profile & voluntary authorisation journey
- `/student/appointments` — appointment slot selection, reschedule preview & pass view
- `/student/updates` — status timeline, calm `PresumptivePositiveCard`, notifications & support/appeal link

### 3.2 Laboratory Portal (`5` routes — `LAB_NAV`, all render `<SyntheticClinicalNotice />`)
- `/lab/dashboard` — assigned work queues & turnaround overview
- `/lab/check-in` — arrival identity verification queue (synthetic)
- `/lab/specimens` — pseudonymised specimen workflow & Chain-of-Custody tracking
- `/lab/results` — result entry / MLS review queue (`presumptive_positive` calm taxonomy + `PresumptivePositiveCard`)
- `/lab/referrals` — `GC-MS` / `LC-MS/MS` confirmatory reference-lab referral tracking

### 3.3 University Dashboard (`4` routes — `INSTITUTION_NAV`)
- `/institution/dashboard` — `k >= 5` aggregate KPIs, `AccessibleChartWithTable` with hatched suppressed cell, `WorkspaceBootstrapView`
- `/institution/programmes` — institution-approved programme overview & rule-8 non-punitive lock
- `/institution/cohort` — interactive CSV dry-run import wizard preview (`M04`) + suppressed cohort table
- `/institution/reports` — dual-checked async export center (`FR-051`) + `FR-050` purpose-declared unlock modal preview

### 3.4 AP Care Operations Console (`5` routes — `OPS_NAV`)
- `/ops/dashboard` — operational control plane KPIs & `WorkspaceBootstrapView` (zero blanket clinical access)
- `/ops/institutions` — synthetic tenant directory (`M02`) & `k` floor overview
- `/ops/partners` — independent partner lab directory & credential expiry gate (`M05`)
- `/ops/finance` — configurable `10,000 bps` outcome-independent fee schedule (`M09`) & Maker/Checker refund modal preview
- `/ops/support` — support tickets, privacy-safe comms DLQ (`M10`), & Break-Glass request drawer preview (`FR-055`)

### 3.5 Quality & Audit Workspace (`5` routes — `QA_NAV`)
- `/qa/dashboard` — compliance KPIs & `WorkspaceBootstrapView`
- `/qa/audit` — append-only `audit_events` explorer (`M12`)
- `/qa/credentials` — MLSCN verification queue (`M05`, expired lab blocked)
- `/qa/incidents` — CAPA register enforcing `Owner != Verifier` (`FR-054`)
- `/qa/break-glass` — dual-approval Break-Glass queue (`FR-055`) & confidential clinical appeals *(includes `<SyntheticClinicalNotice />`)*

---

## 4. Defects Caught & Fixed During Phase 8 Execution

1. **Swapped Lab Pages:** `lab/results/page.tsx` and `lab/referrals/page.tsx` were initially written with inverted contents; restored to their canonical components (`LabResultsPage` / `LabReferralsPage`).
2. **Missing `ops/partners/page.tsx`:** Caught by the new 24-route compliance test in `apps/web/test/design-compliance.test.ts` and created cleanly.
3. **Fixture Comment Triggering `TC-FIN-10`:** Reworded a header comment in `apps/web/src/lib/synthetic-fixtures.ts` so `TC-FIN-10` remains strictly enforced without exceptions.
4. **API Route Match in `design-compliance.test.ts`:** Refined the `/auth/login` ban to `/(?<!\/api\/v1)\/auth\/login/` so the legitimate `POST /api/v1/auth/login` backend call in `sign-in-form.tsx` is allowed while frontend `/auth/login` links stay forbidden.
5. **Next.js 15 App Router Client Directive:** Prepended `"use client";` to 11 workspace pages passing callback props (`render`, `searchText`, `sortValue`) into `<DataTable />` so static prerendering succeeds cleanly across all 30/30 routes.

---

## 5. Verification Evidence

| Verification Gate | Command | Result | Exit Code |
|---|---|---|---|
| Docker PG16 + Redis 7 Reset | `docker compose down -v && docker compose up -d postgres redis` | Healthy | `0` |
| Shared & DB Builds | `pnpm --filter @ap-care/shared build && pnpm --filter @ap-care/db build` | Built cleanly | `0` |
| Migrations (`0001`–`0007`) | `pnpm db:migrate` | 7/7 applied | `0` |
| Synthetic Seed (`FORCE RLS`) | `NODE_ENV=development pnpm db:seed:synthetic` | 2 tenants, 19 users, 3 labs | `0` |
| Full Monorepo Tests | `REQUIRE_DB_TESTS=true pnpm test` | **`93/93` PASS** (`5` shared, `14` web, `12` db, `62` api; `0` skipped) | `0` |
| OpenAPI 3.1 Drift Check | `pnpm openapi:check` | Zero drift | `0` |
| ESLint & Boundary Checks | `pnpm lint` *(re-run post-`"use client"`)* | Clean | `0` |
| TypeScript Strict Typecheck | `pnpm typecheck` *(re-run post-`"use client"`)* | Clean (`4/4` packages) | `0` |
| Web Compliance & A11y Tests | `pnpm --filter @ap-care/web test` *(re-run post-`"use client"`)* | **`14/14` PASS** (`4` test files) | `0` |
| Clean Production Build | `rm apps/web/.next && pnpm build` | **`30/30` static pages** (`103 kB` shared First Load JS, `34.1 kB` Middleware) | `0` |
| Production Dependency Audit | `pnpm audit --prod` | `No known vulnerabilities found` | `0` |
| Gate B Preflight (No-DB Fail-Closed) | `node infra/scripts/gate-b-preflight.mjs --mode=require-gate-b` | Correctly refused missing `DATABASE_MIGRATOR_URL` *(DB-backed exit `2` verified in Phase 7 / CI)* | `1` *(expected without DB URL)* |

> **Note:** Full Playwright + `@axe-core/playwright` browser testing and manual NVDA/TalkBack verification are scoped to **Phase 10 (Track C)**. Connecting these screens to live `/api/v1/*` endpoints via the typed CSRF/cookie client is scoped to **Phase 9 (Track B)**.

---

## 6. Residual Risks & Phase 9 Hand-Off

- **Static Synthetic State Only:** Phase 8 screens intentionally render synthetic client-side fixtures and preview modals; no mutations hit live clinical endpoints yet (wired safely in **Phase 9**).
- **Next.js ESLint Plugin Warning:** `next build` emits the non-blocking informational warning that `@next/eslint-plugin-next` is not configured in root ESLint; harmless for Phase 8 and can be reviewed in Phase 10.
- **Gate B Remains `NO-GO / BLOCKED`:** External legal, CAC/TM (`DEC-001`), NDPA/DPIA (`DEC-017`–`019`, `022`), clinical/MLSCN (`DEC-021`), and pilot MSA (`DEC-016`) clearances remain required before any real student data enters the platform.

**STOP CONDITION:** Awaiting explicit founder approval to merge `phase-8-ui-completion` into `main` and begin **Phase 9 (Option A / Track B — Controlled Workflow Integration)**.
