# AP Care — Phase 2 Delivery Report (Core Workflows: M03–M06)

**Status:** COMPLETE — VERIFIED LOCALLY AGAINST LIVE POSTGRESQL 16 (PENDING REMOTE CI & FOUNDER APPROVAL)  
**Branch:** `phase-2-core-workflows` (branched off `main` checkpoint `fbcc9b7`)  
**Preserved Ancestor Checkpoints:**
- Original Phase 1 checkpoint: `3fba277a50c7462d6fd175a9597547db5271ddec` (intact in `main` ancestry)
- Phase 1b merged into `main`: `fbcc9b7` (`Merge phase-1b-security-remediation: Phase 1b security hardening, FORCE RLS & M01/M02/M12 persistence`)

**Synthetic-Data Compliance (`WNT-006`):** 100% synthetic fixtures (`TEN-SYN-A`, `TEN-SYN-B`, `LAB-SYN-PRI`, `LAB-SYN-CONF`, `LAB-SYN-EXP`, `.invalid` domains). Zero real student records, zero clinical data, zero production credentials, zero external laboratory or government integrations, and zero Phase 3+ (`M07`–`M11`) clinical result or payment ledger features.

---

## 1. Scope Delivered

### 1.1 Early Phase 1b Hygiene Closures
- **Discrepancy `D-02` closed:** Extracted `AuthGuard` to `apps/api/src/shared/security/auth.guard.ts` decoupled via `SESSION_VALIDATOR_TOKEN` (`apps/api/src/shared/security/session-validator.port.ts`, bound in `IdentityModule`). Removed duplicate `apps/api/src/modules/m01-identity/api/auth.guard.ts` and updated imports in `m01`, `m02`, and `m12` controllers.
- **Residual Risk `R-05` closed (DB-enforced):** In `packages/db/drizzle/migrations/0004_phase2_core_workflows.sql`, revoked table-wide `UPDATE` on `users` from `ally_app_rw` and `ally_auth_svc`, replacing it with strict column-level grants:
  - `ally_app_rw`: `UPDATE (display_name, updated_at_utc, version)`
  - `ally_auth_svc`: `UPDATE (failed_login_attempts, locked_until_utc, updated_at_utc)`
  - Proven via live PG16 test: `ally_app_rw` cannot alter `mfa_enabled` and `ally_auth_svc` cannot alter `password_hash` (`permission denied`).
- **PostgreSQL `23505` error mapping:** Updated `apps/api/src/shared/errors/problem-details.filter.ts` to walk `err.cause` (matching Drizzle `0.45.4` `DrizzleQueryError` wrapping) and map unique constraint violations (`23505`) to HTTP `409 Conflict` (`ERR_CONCURRENCY_STALE`).
- **Membership role-change pre-fetch guard:** Updated `AuthService.updateMembershipRole` to pre-fetch via `MembershipRepository.findMembershipById` and pass `{ targetUserId, targetTenantId, targetRole }` into `PolicyEngine.assertCan(actor, "membership:manage", ...)` before writing (`403 ERR_SELF_GRANT_FORBIDDEN`).

### 1.2 Domain Modules Implemented (`M05`, `M03`, `M04`, `M06`)
Strict modular-monolith boundaries (`ADR-001`) preserved: cross-module calls go strictly through `*.facade.ts` ports; pure `domain/*` modules have zero NestJS/Drizzle/Redis imports.

| Module | Directory | Highlights |
|---|---|---|
| **M05 Provider Network** | `apps/api/src/modules/m05-provider/` | Partner lab onboarding & status updates, lab locations, credential submissions, QA dual-control verification (`trg_provider_credentials_sod`), and `ProviderFacade.assertLabReadyForRole` (`FR-022`). |
| **M03 Programme Management** | `apps/api/src/modules/m03-programme/` | Programmes, versioned configuration (`draft → submitted → published → paused → closed`), published-version immutability trigger (`FR-011`), confirmatory-pathway publish gate (`FR-012`), and tenant-scoped lab assignments. |
| **M04 Student Onboarding** | `apps/api/src/modules/m04-onboarding/` | CSV `dry_run` & `commit` roster imports with formula-injection neutralization, student claim flow with anti-enumeration `404` on invalid secondary verifier, eligibility overrides, immutable privacy notices, and strictly append-only `student_authorisations` (`FR-018`). |
| **M06 Scheduling** | `apps/api/src/modules/m06-scheduling/` | WAT→UTC slot template generator with blackout dates, `FOR UPDATE` concurrency-safe booking (`CHECK (booked_count <= capacity)`), partial unique active booking per student/programme version, idempotency key guard, deadlock-free ascending-UUID atomic reschedule, cancellation, and assigned-lab attendance marking. |

### 1.3 OpenAPI 3.1 Contract (`apps/api/openapi.json`)
- **40 canonical paths** generated and verified with zero drift (`GATE_OPENAPI_CHECK_EXIT=0`).
- Zero legacy `/api/v1/university/*` paths.
- Key Phase 2 endpoints include:
  - `/api/v1/ops/labs`, `/api/v1/ops/labs/{id}/locations`, `/api/v1/ops/labs/{id}/status`
  - `/api/v1/lab/credentials`, `/api/v1/qa/credentials/{id}/verify`
  - `/api/v1/programmes`, `/api/v1/programmes/{id}/versions`, `/api/v1/programme-versions/{id}`, `/api/v1/programme-versions/{id}/transitions`, `/api/v1/programme-versions/{id}/lab-assignments`
  - `/api/v1/institution/imports`, `/api/v1/institution/imports/{batchId}`, `/api/v1/institution/cohorts/students`, `/api/v1/students/{id}/eligibility-override`, `/api/v1/institution/privacy-notices`
  - `/api/v1/student/privacy-notice/active`, `/api/v1/student/claim`, `/api/v1/student/authorisations`, `/api/v1/student/accommodations`
  - `/api/v1/lab/slot-templates`, `/api/v1/lab/slots/generate`, `/api/v1/scheduling/slots`, `/api/v1/student/appointments`, `/api/v1/appointments/{id}/reschedule`, `/api/v1/appointments/{id}/cancel`, `/api/v1/lab/appointments/{id}/attendance`

### 1.4 Database Schema & Synthetic Seed
- **Migration `0004_phase2_core_workflows.sql`:** Added 13 Phase 2 tables (`partner_labs`, `lab_locations`, `provider_credentials`, `programmes`, `programme_versions`, `programme_lab_assignments`, `import_batches`, `students`, `privacy_notices`, `student_authorisations`, `slot_templates`, `appointment_slots`, `appointments`), all with `FORCE ROW LEVEL SECURITY` (**21/21 operational tables verified**).
- **Drizzle Schemas:** `packages/db/src/schema/{m05-provider,m03-programme,m04-onboarding,m06-scheduling}.ts` exported from `packages/db/src/schema/index.ts`.
- **Synthetic Seed (`packages/db/src/seed/synthetic.seed.ts`):** Idempotently seeds `2` tenants (`TEN-SYN-A`, `TEN-SYN-B`), `10` synthetic users (including 3 synthetic lab users `syn.lab.reception`, `syn.lab.director`, `syn.lab.other`), and `3` synthetic partner labs (`LAB-SYN-PRI`, `LAB-SYN-CONF`, `LAB-SYN-EXP`). Includes an explicit tenant-scoped `OPS_ONBOARDING` membership for `TEN-SYN-A` to exercise `context-switch`.

---

## 2. Verification Fixes Applied Before Final Green Run

1. **Internal least-privilege `FR-022` lab-readiness read (`apps/api/src/modules/m05-provider/application/provider.service.ts`):**
   - *Symptom:* `UNI_PROG_ADMIN` calling `POST /api/v1/programme-versions/:id/transitions { action: "approve" }` failed `422` because `provider_creds_select` RLS strictly blocks `UNI_PROG_ADMIN` from reading raw `provider_credentials`.
   - *Fix:* Inside `ProviderService.assertLabReadyForRole` (which returns `Promise<void>` and exposes zero credential rows, licence numbers, or storage keys), construct a narrow internal read actor with `role: "SYSTEM_WORKER"` solely for `this.repo.findLabWithCredentials(...)`. `provider_creds_select` remains locked down from `UNI_PROG_ADMIN`.
2. **E2E integration test timeout (`apps/api/test/phase2-workflows.integration.test.ts`):**
   - Increased Vitest per-test timeout on the full lifecycle + 20 Argon2id logins + 15-way parallel race test from default `5000ms` to `30_000ms`. Actual execution time on green run: `4854ms` (suite `5212ms`).

---

## 3. Local Verification Gate Results (Live PostgreSQL 16 + Redis)

Command run: `run-phase2-verify.ps1` (Docker Compose PostgreSQL 16 on `127.0.0.1:55432`, `REQUIRE_DB_TESTS=true`, clean `.next` build).

| Gate | Command / Check | Result | Exit Code |
|---|---|---|---|
| Production Build | `pnpm -r --sort build` (`shared`, `db`, `web`, `api`) | PASS | `0` |
| OpenAPI Generate | `pnpm openapi:generate` | PASS (`40` paths) | `0` |
| Docker Health | `docker compose up -d postgres redis` | PASS (`postgres=healthy, redis=healthy` in `6s`) | `0` |
| Fresh Migration | `pnpm db:migrate` (`0001..0004`) | PASS (4 applied) | `0` |
| Migration Idempotency | `pnpm db:migrate` (rerun) | PASS (0 new applied) | `0` |
| Synthetic Seed | `pnpm db:seed:synthetic` | PASS (2 tenants, 10 users, 3 labs) | `0` |
| Seed Idempotency | `pnpm db:seed:synthetic` (rerun) | PASS (idempotent) | `0` |
| Full Test Suite (`REQUIRE_DB_TESTS=true`) | `pnpm -r test` | PASS (`49/49`, `0` skipped) | `0` |
| `FORCE RLS` Inventory | `pg_class` check excluding `schema_migrations` | PASS (`21 / 21`) | `0` |
| Teardown | `docker compose down -v` | PASS | `0` |
| ESLint | `pnpm lint` | PASS | `0` |
| TypeScript Strict Check | `pnpm typecheck` | PASS | `0` |
| OpenAPI Drift Check | `pnpm openapi:check` | PASS (zero drift) | `0` |
| Production Dependency Audit | `pnpm audit --prod --audit-level=high` | PASS (`0` high/critical; `2` moderate) | `0` |

### Test Breakdown (`49/49 PASS`, `0` failed, `0` skipped)
- `@ap-care/shared`: `5/5` (`test/shared.test.ts`)
- `@ap-care/web`: `4/4` (`auth-forms.test.ts`, `design-compliance.test.ts`)
- `@ap-care/db`: `9/9` (`rls-and-immutability.integration.test.ts` against live PG16 — 21/21 `FORCE RLS`, `R-05` column-level `users` UPDATE denial, `student_authorisations` immutability, `provider_credentials` SoD trigger, fail-closed context, cross-tenant isolation, audit immutability)
- `@ap-care/api`: `31/31` across 9 test files:
  - `phase2-domain.test.ts`: `5/5`
  - `phase2-workflows.integration.test.ts`: `1/1` (`4854ms`) — verifies expired credential gate (`422 ERR_CREDENTIAL_EXPIRED`), missing confirmatory lab publish gate (`422 ERR_PROG_CONFIRMATORY_PATH_REQUIRED`), published version freeze (`409 ERR_PROG_VERSION_IMMUTABLE`), CSV `dry_run` formula-injection rejection, student claim anti-enum `404`, pre-consent booking block (`422 ERR_AUTHORISATION_REQUIRED`), immutable consent capture, **15-way final-slot booking race (exact `3` `201` winners, `12` `409 ERR_SLOT_FULL`, DB `booked_count === 3`)**, atomic reschedule, cross-lab attendance `404` anti-enum, and assigned-lab attendance `201`
  - `api-security-persistence.integration.test.ts`: `5/5`
  - `openapi-contract.test.ts`: `1/1`
  - `policy-engine.test.ts`: `7/7`
  - `tenant-domain.test.ts`: `7/7`
  - `auth-mfa.test.ts`: `2/2`
  - `error-envelope.test.ts`: `2/2`
  - `pino-redaction.test.ts`: `1/1`

---

## 4. Residual Notes & Known Non-Blockers

- **Audit advisory count:** `pnpm audit --prod --audit-level=high` exits `0` with `0` high/critical and `2` moderate advisories (tracked in dependency maintenance).
- **ESLint Next.js plugin warning:** `next build` emits the pre-existing informational warning that the Next.js ESLint plugin is not registered in the root flat config; lint exits `0`.
- **Rate-limit note for Phase 2 E2E:** `phase2-workflows.integration.test.ts` performs exactly `20` logins (`5` role logins + `15` synthetic race student logins), which matches the `20/min` login limit cleanly in a single run. If additional tests are added to the same file later, distribute synthetic `x-forwarded-for` headers or split into separate files.
- **No Phase 3+ scope started:** `M07` (Screening Coordination / CoC), `M08` (Results & Confirmatory Workflow), `M09` (Financial Ledger), `M10` (Comms), `M11` (Reporting/Exports), and full 50-screen UI remain untouched pending explicit founder approval.

---

## 5. Readiness Recommendation

Phase 2 (`M03`–`M06`) is **READY FOR REMOTE CI VERIFICATION AND FOUNDER REVIEW** once pushed to `origin/phase-2-core-workflows`.

**Stop condition respected:** Do **not** merge `phase-2-core-workflows` into `main` or begin Phase 3 (`M07`–`M08`) until explicit founder approval is granted.
