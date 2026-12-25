# AP Care — Phase 9 Delivery Report (Option A / Track B: Controlled Workflow Integration)

| Field | Value |
|---|---|
| **Document ID** | `REP-P9-001` |
| **Phase** | **Phase 9 — Option A / Track B: Controlled Workflow Integration** |
| **Branch** | `phase-9-workflow-integration` *(branched off `main` @ `ae2b949`)* |
| **Prior Merged `main` Baseline** | `1640666` (Phase 8 merge) → `ae2b949` (`README.md`, `IMPLEMENTATION_PLAN_AND_REPORT.md`, CI branch prep) |
| **Preserved Phase 1 Checkpoint** | `3fba277a50c7462d6fd175a9597547db5271ddec` *(intact in ancestry)* |
| **Data Policy (`WNT-006`)** | **100% synthetic data ONLY**; zero live government/PSP/SMS/email flags enabled |
| **Gate B Status** | **`NO-GO (BLOCKED)`** *(verified live exit `2` with `44/44 FORCE RLS`, `4` DB roles, `0` disallowed grants, `0` unapproved flags)* |
| **Date** | `2026-12-25` |

---

## 1. Executive Summary

Phase 9 connects the five AP Care web workspaces (**24 canonical `DEC-025` routes**) to the existing **86** canonical `/api/v1/*` backend endpoints through a single typed, CSRF- and cookie-authenticated HTTP client (`apps/web/src/lib/api-client.ts`) while keeping **100% synthetic preview fallbacks** when unauthenticated or offline and preserving every clinical, privacy, and Gate B boundary.

---

## 2. Shared Client, Auth, Shell & Notification Integration

| File | What Changed | Security & Resilience Invariants |
|---|---|---|
| `apps/web/src/lib/api-client.ts` | `apiRequest`, `apiGet`, `apiPost`, `apiPatch`, `apiPut`, `ApiError`, `readCookie`, `createIdempotencyKey`, `formatApiError`, `WORKSPACE_HOME_BY_ROLE` | Always sends `credentials: "include"`; auto-attaches `X-CSRF-Token` from `ap_care_csrf` on mutations; forwards `Idempotency-Key`; parses RFC 9457 errors + `correlationId` |
| `apps/web/src/components/ui/data-source-banner.tsx` | `DataSourceBar` | Displays `Live API (Synthetic)` vs `Synthetic Preview` + Refresh + calm `ErrorBanner` with `correlationId` |
| `apps/web/src/components/sign-in-form.tsx` | Refactored onto `apiPost` + `WORKSPACE_HOME_BY_ROLE` | Retains `method="post"`, clears password state, never blocks paste |
| `apps/web/src/components/mfa-form.tsx` | Refactored onto `apiPost` + `apiGet` | Retains `method="post"`, CSRF delegated to `apiPost`, clears OTP code |
| `apps/web/src/components/workspace-bootstrap-view.tsx` | Refactored onto `apiGet` + `LoadingSkeleton` + `ErrorBanner` | Displays `correlationId` + Retry on failure |
| `apps/web/src/components/ui/notification-center.tsx` | Wired `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{id}/read`, `PUT /api/v1/notifications/preferences` | Privacy-safe notice retained; falls back calmly to synthetic samples when signed out |
| `apps/web/src/components/workspace-shell.tsx` | Added `GET /api/v1/auth/me` session pill, multi-membership `POST /api/v1/auth/context-switch`, and `POST /api/v1/auth/logout` | Shows `Sign Out` when authenticated, `Switch Account` when unauthenticated |

---

## 3. Workspace-by-Workspace API Wiring Matrix

- **Student Portal (`/student/*`):**
  - `programmes`: `GET /api/v1/programmes`
  - `onboarding`: `GET /api/v1/student/privacy-notice/active`, `POST /api/v1/student/claim`, `POST /api/v1/student/authorisations` (`Idempotency-Key`), `PATCH /api/v1/student/accommodations`
  - `appointments`: `GET /api/v1/scheduling/slots`, `POST /api/v1/student/appointments` (`Idempotency-Key`), `POST /api/v1/appointments/{id}/reschedule`, `POST /api/v1/appointments/{id}/cancel`
  - `updates`: `GET /api/v1/student/results` (+ calm `PresumptivePositiveCard`), `POST /api/v1/support/tickets` (general support or confidential clinical appeal)
- **Laboratory Portal (`/lab/*` — `<SyntheticClinicalNotice />` enforced on all 5 routes):**
  - `check-in`: `POST /api/v1/lab/orders/{id}/check-in`, `POST /api/v1/lab/appointments/{id}/attendance`
  - `specimens`: `PATCH /api/v1/lab/specimens/{id}/collection`, `POST /api/v1/lab/specimens/{id}/custody-events`
  - `results`: `POST /api/v1/lab/orders/{id}/results/draft`, `POST /api/v1/lab/results/{id}/authorise`, `POST /api/v1/lab/results/{id}/amendments`
  - `referrals`: `GET /api/v1/lab/referrals`, `POST /api/v1/lab/referrals/{orderId}/results/draft`
- **University Dashboard (`/institution/*`):**
  - `dashboard`: `GET /api/v1/institution/analytics/cohorts` (`k`-suppressed `AccessibleChartWithTable`) + `WorkspaceBootstrapView`
  - `programmes`: `GET /api/v1/programmes`
  - `cohort`: `GET /api/v1/institution/cohorts/students`, `POST /api/v1/institution/imports` (`dry_run` / `commit`)
  - `reports`: `POST /api/v1/exports`, download link `GET /api/v1/exports/{jobId}/download`, `FR-050` modal wired to `GET /api/v1/institution/students/{studentId}/clinical-view`
- **AP Care Operations Console (`/ops/*`):**
  - `institutions`: `GET /api/v1/ops/tenants`, `POST /api/v1/ops/tenants`
  - `partners`: `GET /api/v1/ops/labs`, `POST /api/v1/ops/labs`
  - `finance`: `GET /api/v1/ops/finance/fee-schedules`, `GET /api/v1/ops/finance/ledger/journals`, `GET /api/v1/ops/finance/reconciliation/exceptions`, `POST /api/v1/ops/finance/refunds` (`Idempotency-Key`), `POST /api/v1/ops/finance/refunds/{id}/decision`
  - `support`: `GET /api/v1/support/tickets`, `GET /api/v1/ops/comms/dlq`, `POST /api/v1/ops/comms/dlq/{id}/retry`, `POST /api/v1/ops/break-glass/requests`
- **Quality & Audit Workspace (`/qa/*`):**
  - `audit`: `GET /api/v1/qa/audit-logs` (correlationId filter + cursor pagination)
  - `credentials`: `GET /api/v1/ops/labs`, `POST /api/v1/qa/credentials/{id}/verify`
  - `incidents`: `GET /api/v1/qa/incidents`, `POST /api/v1/qa/incidents`, `PATCH /api/v1/qa/incidents/{id}/close` (`Owner != Verifier`)
  - `break-glass`: `GET /api/v1/qa/break-glass/requests`, `GET /api/v1/support/tickets`, `POST /api/v1/qa/break-glass/{id}/decision` *(keeps `<SyntheticClinicalNotice />`)*

---

## 4. Verification Evidence

| Verification Gate | Command | Result | Exit Code |
|---|---|---|---|
| Docker PG16 + Redis 7 Reset | `docker compose down -v && docker compose up -d postgres redis` | Healthy | `0` |
| Shared & DB Builds | `pnpm --filter @ap-care/shared build && pnpm --filter @ap-care/db build` | Built cleanly | `0` |
| SQL Migrations (`0001`–`0007`) | `pnpm db:migrate` | 7/7 applied | `0` |
| Synthetic Seed (`FORCE RLS`) | `NODE_ENV=development pnpm db:seed:synthetic` | 2 tenants, 19 users, 3 labs | `0` |
| Full Monorepo Tests | `REQUIRE_DB_TESTS=true pnpm test` | **`98/98` PASS** (`5` shared, `19` web, `12` db, `62` api; `0` skipped) | `0` |
| ESLint & Module Boundaries | `pnpm lint` | Clean | `0` |
| TypeScript Strict Typecheck | `pnpm typecheck` | Clean (`4/4` packages) | `0` |
| OpenAPI 3.1 Drift Check | `pnpm openapi:check` | Zero drift | `0` |
| Clean Production Build | `rm apps/web/.next && pnpm build` | **`30/30` static pages** (`103 kB` shared JS, `34.1 kB` Middleware) | `0` |
| Production Dependency Audit | `pnpm audit --prod` | `No known vulnerabilities found` | `0` |
| Gate B Hard-Stop Preflight | `node infra/scripts/gate-b-preflight.mjs --mode=require-gate-b` | Engineering Gate A **`PASS`** (`44/44 FORCE RLS`, `0` unapproved flags); Live Pilot **`NO-GO (BLOCKED)`** | `2` *(expected)* |

### Test Adjustment Caught
- Updated `apps/web/test/auth-forms.test.ts` because `SignInForm` and `MfaForm` now delegate `POST`, `credentials: "include"`, and `X-CSRF-Token` injection to the shared `apiPost` client in `apps/web/src/lib/api-client.ts`; the updated test asserts both the form attributes and the centralised client guarantees.

---

## 5. Residual Risks & Phase 10 Hand-Off

- **Manual Browser & Assistive-Tech Checks Pending (Phase 10):** Full live Playwright E2E flows across all 5 authenticated roles + `@axe-core/playwright` (`1280px` and `360px` / 3G) + manual NVDA/TalkBack sign-off workbook are scoped to **Phase 10 (Track C)**.
- **Strict Payload Alignment Check:** Some forms construct concise baseline DTO payloads against `/api/v1/*` routes and rely on server-side Zod/RFC 9457 validation errors surfaced through `ErrorBanner`; Phase 10 E2E browser journeys will exercise full live submit/response cycles across every workspace against a running local API.
- **Gate B Remains `NO-GO (BLOCKED)`:** Zero real student, specimen, result, notification, or PSP data may enter the platform until external `WS-4` sign-offs (`GATE_B_LEGAL_SIGNOFF_REF`, `GATE_B_CLINICAL_SIGNOFF_REF`, `GATE_B_PENTEST_REPORT_REF`, `GATE_B_PILOT_MSA_REF`) clear.

**STOP CONDITION:** Awaiting explicit founder approval to merge `phase-9-workflow-integration` into `main` and begin **Phase 10 (Option A / Track C — Visual QA, Playwright E2E & Accessibility Hardening)**.
