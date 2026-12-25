# AP Care — Phase 10 Delivery Report (Option A / Track C: Visual QA, Playwright E2E & Accessibility Hardening)

| Field | Value |
|---|---|
| **Document ID** | `REP-P10-001` |
| **Phase** | **Phase 10 — Option A / Track C: Visual QA, Playwright E2E & Accessibility Hardening** |
| **Branch** | `phase-10-visual-qa-a11y` *(branched off `main` @ `bb591a9`)* |
| **Prior Merged `main` Baseline** | `934273e` (Phase 9 merge) → `bb591a9` (refreshed `IMPLEMENTATION_PLAN_AND_REPORT.md` + CI branch prep) |
| **Preserved Phase 1 Checkpoint** | `3fba277a50c7462d6fd175a9597547db5271ddec` *(intact in ancestry)* |
| **Data Policy (`WNT-006`)** | **100% synthetic data ONLY** (`SYNTHETIC DEMO DATA` banner verified visible on every route) |
| **Gate B Status** | **`NO-GO (BLOCKED)`** *(verified live exit `2` with `44/44 FORCE RLS`, `4` DB roles, `0` disallowed grants, `0` unapproved flags)* |
| **Date** | `2026-12-26` |

---

## 1. Executive Summary

Phase 10 establishes **real Chromium browser verification** across all **3 public/auth routes + all 24 canonical `DEC-025` workspace routes** on both **desktop (`1280×800`)** and **mobile (`360×800` touch)** viewports using **Playwright** and **`@axe-core/playwright`** (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`).

On its first run, `axe-core` caught **2 genuine WCAG 2.2 AA defects** (`scrollable-region-focusable` on horizontal table containers and `select-name` on 4 `<select>` controls). All 6 locations were fixed immediately in source — **zero `axe-core` rules were disabled or suppressed** — and the full re-run achieved **`66/66` PASS (`20.1 s`)** with **`0` critical or serious violations**.

---

## 2. Deliverables Added

| Path | Purpose |
|---|---|
| `playwright.config.ts` | Dual-project config (`desktop-1280`, `mobile-360` touch) running against production-built `@ap-care/web start` with `NEXT_PUBLIC_APP_ENV=staging` |
| `tests/e2e/a11y-and-visual.spec.ts` | Scans all **27 routes** × 2 viewports (`54` tests) with `axe-core` WCAG 2.2 AA, checks `SYNTHETIC DEMO DATA` banner, `<SyntheticClinicalNotice />` on `/lab/*` + `/qa/break-glass`, `PresumptivePositiveCard` non-diagnostic copy, `360px` horizontal reflow, and `>= 44px` Student mobile bottom-nav touch targets |
| `tests/e2e/keyboard-and-interactions.spec.ts` | `12` interactive tests (6 × 2 viewports): live browser `R-04` middleware redirect (`/student/home` → `/auth/sign-in?next=%2Fstudent%2Fhome`), keyboard skip-link jump, paste-friendly auth inputs (`SC 3.3.8`), `AccessibleChartWithTable` toggle + `< 5 (Suppressed)` semantic table, `NotificationCenter` & `FR-050` `ModalDrawer` `aria-modal` + `Escape` dismissal, and `prefers-reduced-motion: reduce` |
| `docs/10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md` | Human execution protocol for **NVDA (Windows)** and **Android TalkBack** (`TC-ACC-03`–`05`); honestly marked **`PENDING HUMAN EXECUTION`** |
| `.github/workflows/ci.yml` | Runs `pnpm exec playwright install --with-deps chromium` and `pnpm test:e2e` on every CI push/PR (uploads `playwright-report/` artifact on failure) |
| `package.json` | Added `@playwright/test` and `@axe-core/playwright` (`devDependencies` only) + `"test:e2e": "playwright test"` |

---

## 3. Real WCAG 2.2 AA Defects Caught & Fixed

| Rule ID | Location(s) | Fix Applied |
|---|---|---|
| `scrollable-region-focusable` (`serious`) | `apps/web/src/components/ui/data-table.tsx`, `apps/web/src/components/ui/accessible-chart.tsx` | Added `tabIndex={0}`, `role="region"`, `aria-label`, and visible `:focus` ring to horizontal `overflow-x-auto` table wrappers so keyboard users can scroll wide tables |
| `select-name` (`critical`) | `lab/specimens`, `lab/results`, `lab/referrals`, `qa/incidents` | Added explicit accessible `aria-label` attributes (`"Chain-of-custody event type"`, `"Result outcome taxonomy"`, `"Confirmatory result outcome"`, `"Incident severity"`) |

> **Result:** **Zero** colour-contrast violations (`DEC-008` `#1D6F77` / `#5E5399` / `#6B3FA0` passed across all 27 routes), **zero** mobile `360px` horizontal overflow defects, and **zero** bottom-nav touch-target failures.

---

## 4. Verification Evidence

| Verification Gate | Command | Result | Exit Code |
|---|---|---|---|
| Docker PG16 + Redis 7 Reset | `docker compose down -v && docker compose up -d postgres redis` | Healthy | `0` |
| Shared & DB Builds | `pnpm --filter @ap-care/shared build && pnpm --filter @ap-care/db build` | Built cleanly | `0` |
| SQL Migrations (`0001`–`0007`) | `pnpm db:migrate` | 7/7 applied | `0` |
| Synthetic Seed (`FORCE RLS`) | `NODE_ENV=development pnpm db:seed:synthetic` | 2 tenants, 19 users, 3 labs | `0` |
| Unit & Live Integration Tests | `REQUIRE_DB_TESTS=true pnpm test` | **`98/98` PASS** (`5` shared, `19` web, `12` db, `62` api; `0` skipped) | `0` |
| ESLint & Module Boundaries | `pnpm lint` | Clean | `0` |
| TypeScript Strict Typecheck | `pnpm typecheck` | Clean (`4/4` packages) | `0` |
| OpenAPI 3.1 Drift Check | `pnpm openapi:check` | Zero drift | `0` |
| Clean Production Build | `rm apps/web/.next && pnpm build` | **`30/30` static pages** (`103 kB` shared JS, `34.1 kB` Middleware) | `0` |
| **Playwright E2E + `axe-core`** | `pnpm test:e2e` | **`66/66` PASS (`20.1 s`)** — `0` critical/serious WCAG violations | `0` |
| Production Dependency Audit | `pnpm audit --prod` | `No known vulnerabilities found` | `0` |
| Gate B Hard-Stop Preflight | `node infra/scripts/gate-b-preflight.mjs --mode=require-gate-b` | Engineering Gate A **`PASS`** (`44/44 FORCE RLS`, `0` unapproved flags); Live Pilot **`NO-GO (BLOCKED)`** | `2` *(expected)* |

---

## 5. Honest Residual Items & Phase 11 Hand-Off

- **Manual Screen-Reader Checks:** Human **NVDA (Windows)** and **Android TalkBack** checks documented in [`docs/10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md`](docs/10-quality-assurance/MANUAL_AT_SIGNOFF_WORKBOOK.md) remain **`PENDING HUMAN EXECUTION`** before Gate B production launch.
- **Transient Windows OneDrive Note (`R-08`):** First run of `run-phase10-verify.ps1` hit one transient OneDrive `EBUSY` file lock on `drizzle-orm` in `node_modules`; immediate retry passed cleanly (`98/98` + `66/66`).
- **Gate B Remains `NO-GO (BLOCKED)`:** Zero real student, specimen, clinical, notification, or PSP data may enter the platform until external `WS-4` sign-offs clear.

**STOP CONDITION:** Awaiting explicit founder approval to merge `phase-10-visual-qa-a11y` into `main` and begin **Phase 11 (Option C — Cloud Synthetic Staging Deployment Pack)**.
