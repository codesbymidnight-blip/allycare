# AP Care — Phase 1b Security Remediation & Persistence Completion Report

| Field | Value |
|---|---|
| **Document** | `PHASE_1B_REMEDIATION_REPORT.md` |
| **Branch** | `phase-1b-security-remediation` (branched from preserved Phase 1 checkpoint `3fba277a50c7462d6fd175a9597547db5271ddec`) |
| **Original Checkpoint (`main`)** | `3fba277a50c7462d6fd175a9597547db5271ddec` *(untouched — no rebase, amend, or force-push)* |
| **Date** | `2026-12-22` (UTC) |
| **Environment Verified** | Windows PowerShell 5.1 · Node.js `v26.13.1` · `pnpm@10.34.10` · Docker Desktop `29.10.1` (Linux) · `PostgreSQL 16.16` · `redis:7-alpine` |
| **Data Classification** | **100% Synthetic Data Only** (`TEN-SYN-A`, `TEN-SYN-B`, `.invalid` emails — `WNT-006`) |
| **Phase 2 Readiness Verdict** | **`READY WITH CONDITIONS`** *(all 5 HIGH findings fixed & live-verified; remaining pre-prod / Phase 1b non-blocking items documented in [`PHASE_1B_REMAINING_GAPS.md`](PHASE_1B_REMAINING_GAPS.md); awaiting explicit founder approval & remote CI green run before Phase 2)* |

---

## 1. Executive Summary

Phase 1b resolved **all 5 HIGH-severity findings**, **all 5 MEDIUM-severity findings**, **the LOW-severity vacuous test finding**, **all tooling/CI/Docker defects (`B-01`–`B-06`)**, and wired **full database-backed persistence across M01, M02, and M12** without introducing any Phase 2 programme, laboratory, booking, or screening features.

Every verification gate ran against a **live, fresh `PostgreSQL 16.16` Linux container** (`docker compose up -d postgres redis` on default port `127.0.0.1:55432`) with **`REQUIRE_DB_TESTS=true`** (**42/42 tests passed, 0 failed, 0 skipped**).

---

## 2. Finding-by-Finding Remediation Summary

| ID | Severity | Original Finding | Root Cause | Files Changed | Remediation | Live Verification Status |
|---|---|---|---|---|---|---|
| **F-01** | **HIGH** | `/auth/sign-in` (`method="get"`) and `/auth/mfa` (default `GET`) leaked passwords/OTPs into URLs | Static HTML placeholder `<form>` attributes | `apps/web/src/components/sign-in-form.tsx`, `mfa-form.tsx`, `apps/web/src/app/(public)/auth/{sign-in,mfa}/page.tsx`, `apps/web/test/auth-forms.test.ts` | Replaced with explicit `method="post"` client forms submitting JSON `POST` with `credentials: "include"` + `X-CSRF-Token` header, preserving WCAG 2.2 AA | **PASS** (`auth-forms.test.ts` 1/1 + live API login/MFA/CSRF tests) |
| **F-02** | **HIGH** | `STUDENT` read peer memberships and self-escalated `role_code` to `UNI_PROG_ADMIN` | Over-broad `FOR ALL` RLS policy on `tenant_memberships` (`OR tenant_id = current_tenant_id`) + no DB role-change guard trigger | `packages/db/drizzle/migrations/0003_phase1b_security_hardening.sql`, `apps/api/src/modules/m01-identity/infrastructure/membership.repository.ts` | Split `FOR SELECT`/`INSERT`/`UPDATE` policies + added `trg_tenant_memberships_guard` (`fn_guard_tenant_memberships`) enforcing SoD, tenant scoping, and no self-grant/self-escalation | **PASS** (live PG16 proved `STUDENT` sees only own row, `UPDATE` blocked `rowCount=0`, `INSERT` rejected, `UNI_PROG_ADMIN` self-grant rejected, legitimate `OPS_SUPER_ADMIN` grant succeeded) |
| **F-03** | **HIGH** | `STUDENT` read tenant `audit_events` (violating `SEC-006`) | `audit_events_select` policy permitted `tenant_id = current_tenant_id` for any role | `0003_phase1b_security_hardening.sql`, `apps/api/src/modules/m12-quality-audit/` | Restricted `audit_events_select` strictly to `current_role IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN')`; tightened `audit_events_insert` for `tenant_id IS NULL` | **PASS** (live PG16 proved `STUDENT` gets `0` rows & HTTP `403`; `QA_AUDITOR` reads cursor-paginated logs) |
| **F-04** | **HIGH** | `tenants`, `users`, `auth_sessions` had NO RLS enabled | Missing `ENABLE/FORCE ROW LEVEL SECURITY` in `0002` + shared single runtime DB role | `infra/docker/postgres/init-roles.sql`, `0003_phase1b_security_hardening.sql` | Enabled `FORCE RLS` on ALL 8 operational tables; introduced 4 separated `NOBYPASSRLS` roles (`ally_migrator`, `ally_app_rw`, `ally_auth_svc`, `ally_worker`); revoked `schema_migrations` from all runtime roles | **PASS** (live PG16 proved `8/8` tables `rls=t, force=t`, `4/4` roles `f/f/f/f`, `STUDENT` sees only own `user` & active `tenant`) |
| **F-05** | **HIGH** | `assertOutboxPayloadSafe` skipped arrays / case-insensitive keys; `outbox_events` payload mutable | Missing recursion/normalization + `UPDATE` granted to `ally_app_rw` without column guard | `apps/api/src/modules/m12-quality-audit/domain/outbox-safety.policy.ts`, `0003_phase1b_security_hardening.sql` | Added array recursion, key normalization, expanded forbidden PII/PHI/auth keys, revoked `UPDATE` on `outbox_events` from `ally_app_rw`, added `trg_outbox_events_immutable_payload` trigger | **PASS** (unit tests + live PG16 `ally_app_rw` `permission denied` & `ally_worker` `IMMUTABLE_RECORD` on payload edit) |
| **F-06** | **MEDIUM** | `onRequest` returned literal `"generated"`, exited ALS early, accepted unvalidated header | `runWithCorrelation(..., () => done())` + no UUID validation | `apps/api/src/shared/observability/correlation.ts`, `apps/api/src/main.ts` | Added `isValidUuid` validation (`resolveSafeCorrelationId`) + `enterCorrelation()` (`enterWith`), returning actual `safeId` header | **PASS** (unit test + live `/health/ready` injection test) |
| **F-07** | **MEDIUM** | `PolicyEngine` null tenant gap, boolean break-glass, validation before auth (`400`/`422` before `401`) | Missing checks + controller validation ordering | `apps/api/src/shared/security/policy.engine.ts`, `m01`/`m02`/`m12` services | Rejected `null` tenant for non-platform roles; required structured unexpired `breakGlassGrant`; added `STUDENT`/`LAB_*` ownership checks; ran `AuthGuard` + `PolicyEngine.assertCan` before validation | **PASS** (unit + live API `401` pre-auth tests) |
| **F-08** | **MEDIUM** | Missing password max-len cap, TOTP replay guard, prod default env abort, CSRF, rate-limit, 500 logging | Unfinished baseline hardening | `password.service.ts`, `totp.service.ts`, `env.ts`, `csrf.guard.ts`, `rate-limit.service.ts`, `problem-details.filter.ts` | Added `MAX_PASSWORD_LENGTH=128` + dummy timing-oracle hash, single-use TOTP step tracking, prod placeholder abort in `env.ts`, double-submit CSRF + `Origin` guard, sliding-window auth rate limiter, redacted `500` server-side logging | **PASS** (unit + live API CSRF, lockout/anti-enum & TOTP replay tests) |
| **F-09** | **MEDIUM** | Pino redaction only depth 0–1, missed `set-cookie`/`bvn`/`dob`/snake_case | Minimal redaction list | `apps/api/src/shared/observability/logger.ts` | Expanded to depth 0–2 wildcards + `set-cookie`, `bvn`, `dob`, `password_hash`, `result_value`, `token_hash`, `matric_number`, `mfa_secret_ref`, `x-csrf-token` | **PASS** (`pino-redaction.test.ts` 1/1) |
| **F-10** | **MEDIUM** | `UNIQUE` allowed duplicate `NULL` `tenant_id` memberships; missing role `CHECK` constraints | Missing `NULLS NOT DISTINCT` & `CHECK` constraints | `0003_phase1b_security_hardening.sql` | Added `UNIQUE NULLS NOT DISTINCT (user_id, tenant_id, role_code)` + canonical 13-role `CHECK` constraints on `auth_sessions.active_role` and `audit_events.actor_role` | **PASS** (applied cleanly via `0003`) |
| **F-11** | **LOW** | Vacuous `[].every(...)` assertion in DB tests | Missing fixture-existence assertions | `packages/db/test/rls-and-immutability.integration.test.ts` | Added `REQUIRE_DB_TESTS=true` loud fail + explicit non-empty assertions + 8-table/4-role/anti-escalation/trigger coverage | **PASS** (`8/8` live PG16, 0 skipped) |
| **B-01** | **P1** | Windows `pnpm db:migrate` / `db:seed:synthetic` silent exit `0` | `import.meta.url === file://${process.argv[1]}` backslash mismatch | `packages/db/src/migrate.ts`, `packages/db/src/seed/synthetic.seed.ts` | Switched to `pathToFileURL(realpathSync(entry)).href` with explicit stdout counts and non-zero failure exits | **PASS** (Windows CLI applied 3 migrations + seeded 2 tenants / 7 users + idempotent reruns) |
| **B-02** | **P1** | `seedSyntheticFixtures()` threw `42501` under `FORCE RLS` | Missing transaction-scoped tenant context | `packages/db/src/seed/synthetic.seed.ts` | Wrapped every tenant/user/membership seed write inside `withSeedTx` (`set_config(..., true)`) with real Argon2id hashes | **PASS** (live PG16 seeded & idempotent) |
| **B-03/04** | **P1** | CI ran `db:migrate` before `build` and skipped `db:seed:synthetic` | Step order bug in `.github/workflows/ci.yml` | `.github/workflows/ci.yml` | Reordered: readiness → role bootstrap → build `@ap-care/shared`/`@ap-care/db` → `db:migrate` → `db:seed:synthetic` → `REQUIRE_DB_TESTS=true` tests → `lint` → `typecheck` → `openapi:check` → `build` → `audit` | **PASS** *(structure verified locally; remote GitHub Actions execution follows push)* |
| **B-06** | **P1** | `docker-compose.yml` port `5432` collided with host PostgreSQL 19 | Hardcoded `"5432:5432"` | `docker-compose.yml`, `.env.example`, `env.ts` | Parameterised `"127.0.0.1:${POSTGRES_HOST_PORT:-55432}:5432"` + loopback-bound local services; host PG19 untouched | **PASS** (unmodified `docker compose up -d postgres redis` healthy in 6s on `55432`) |

---

## 3. Exact Gate-by-Gate Verification Evidence (`task-730`)

| Gate | Command / Check | Exit Code | Result |
|---|---|---:|---|
| Build | `pnpm build` (clean `.next`) | `0` | **PASS** (`shared`, `db`, `web`, `api` built cleanly) |
| OpenAPI Generate | `pnpm openapi:generate` | `0` | **PASS** (`apps/api/openapi.json` updated for M01/M02/M12 routes) |
| Docker Up & Health | `docker compose up -d postgres redis` | `0` | **PASS** (`postgres=healthy`, `redis=healthy` in 6s on `127.0.0.1:55432`; `PostgreSQL 16.16`, `PONG`) |
| DB Migrate (Windows CLI) | `pnpm db:migrate` (fresh + rerun) | `0` / `0` | **PASS** (applied `0001`, `0002`, `0003`; rerun `0 new migrations applied`) |
| Synthetic Seed (Windows CLI) | `pnpm db:seed:synthetic` (fresh + rerun) | `0` / `0` | **PASS** (`2 tenants, 7 synthetic users; TEN-SYN-A & TEN-SYN-B`; idempotent) |
| Full Test Suite (`REQUIRE_DB_TESTS=true`) | `pnpm test` | `0` | **PASS** — `shared` **5/5**, `web` **4/4**, `db` **8/8** (live PG16), `api` **25/25** (incl. 5 live PG16 M01/M02/M12 tests). **Total: 42/42 passed, 0 skipped.** |
| Roles, RLS & Grants Audit | `psql` checks on `pg_roles`, `pg_class`, `role_table_grants` | `0` | **PASS** (4 roles all `f/f/f/f`; 8/8 operational tables `rls=t, force=t`; 16 exact grants) |
| Docker Teardown | `docker compose down -v` | `0` | **PASS** (cleanly removed containers, volume & network only; host PG19 untouched) |
| Lint | `pnpm lint` | `0` | **PASS** (0 errors, 0 warnings; modular-monolith boundaries preserved) |
| Typecheck | `pnpm typecheck` | `0` | **PASS** (`shared`, `db`, `web`, `api` strict `tsc --noEmit`) |
| OpenAPI Drift Check | `pnpm openapi:check` | `0` | **PASS** (`OpenAPI 3.1 contract check PASSED (zero drift).`) |
| Remote CI Workflow Run | GitHub Actions on `phase-1b-security-remediation` | *Pending push* | **NOT RUN** *(triggers automatically upon branch push)* |

---

## 4. Phase 2 Readiness Decision

**Status: `READY WITH CONDITIONS` (Phase 2 NOT started — awaiting explicit founder approval).**

Conditions prior to live student data remain strictly enforced (Gate B `BLK-01`–`BLK-08`). Before merging to `main` and beginning Phase 2 (`M03`–`M06`), confirm:
1. GitHub Actions CI (`quality-and-security`, `secret-scan`, `sast`) completes green on `phase-1b-security-remediation`.
2. Founder reviews remaining non-blocking items in [`PHASE_1B_REMAINING_GAPS.md`](PHASE_1B_REMAINING_GAPS.md) (notably Redis-backed rate-limiter & TOTP replay store before multi-replica staging, KMS envelope encryption for `mfa_secret_ref`, and BullMQ outbox worker implementation).
3. Founder gives **explicit written approval** to merge `phase-1b-security-remediation` and commence Phase 2.

**STOPPED — awaiting explicit founder approval.**
