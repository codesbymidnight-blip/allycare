# AP Care — Phase 1 Final Verification Report

| Field | Value |
|---|---|
| **Document** | `PHASE_1_FINAL_VERIFICATION_REPORT.md` |
| **Project** | AP Care (Ally Partners; proposed entity: AP Care Health Technologies Limited — subject to `DEC-001` CAC/trademark clearance) |
| **Verified Git Commit** | `3fba277a50c7462d6fd175a9597547db5271ddec` (`main...origin/main`) |
| **Verification Date** | `2026-12-22` (UTC) |
| **Environment** | Windows PowerShell 5.1, Node.js `v26.13.1`, `pnpm@10.34.10`, Docker Desktop `29.10.1` (Linux engine), `postgres:16-alpine` (`PostgreSQL 16.16`), `redis:7-alpine` |
| **Data Classification** | **100% Synthetic Data Only** (`TEN-SYN-A`, `TEN-SYN-B`, `.invalid` domains — `WNT-006`) |
| **Phase 1 Checkpoint Preserved** | **YES** — zero tracked files edited, amended, or overwritten |
| **Overall Phase 2 Readiness** | **`BLOCKED` (Phase 1b Remediation Recommended Before Phase 2)** |

> **Executive Verdict:** Phase 1 Foundations compile, lint, typecheck, and pass OpenAPI 3.1 drift and unit/policy suites, and live PostgreSQL 16.16 verification confirmed **fail-closed `FORCE RLS` isolation on `tenant_configs` and `institution_org_units`**, **pooled `SET LOCAL` reset**, and **`42501` denial on `audit_events` mutations for `ally_app_rw`**. However, **Phase 2 should NOT start yet** until a targeted **Phase 1b remediation checkpoint** resolves the empirical `FAIL` / `HIGH` findings uncovered during this review — most notably:
> 1. `seedSyntheticFixtures()` fails with `42501` under `FORCE RLS`;
> 2. `pnpm db:migrate` / `pnpm db:seed:synthetic` exit `0` silently on Windows (`import.meta.url` bug);
> 3. `tenant_memberships` RLS empirically allowed a `STUDENT` session to **self-escalate `role_code` to `UNI_PROG_ADMIN`** and read other users' memberships;
> 4. `audit_events` RLS allowed a `STUDENT` session to read tenant audit events (diverging from `SEC-006`);
> 5. `apps/web` sign-in and MFA placeholder forms use HTTP `method="get"` (putting passwords/OTP in URLs if submitted);
> 6. M01/M02/M12 controllers remain unwired `401` stubs;
> 7. `.github/workflows/ci.yml` runs `pnpm db:migrate` before `pnpm build` and never seeds before `pnpm test`.

---

## 1. Gate-by-Gate Verification Scorecard (All 14 Instructions)

| # | Verification Gate | Status | Evidence Summary |
|---|---|---|---|
| 1 | Preserve Phase 1 Git checkpoint (no edits/overwrites) | **PASS** | `HEAD` remained `3fba277a50c7462d6fd175a9597547db5271ddec` throughout; zero tracked files modified (`git diff` empty). |
| 2 | Verify working tree and commit presence | **PASS** | `git status --short --branch` showed `## main...origin/main` (clean); `git log -n 1` confirmed `3fba277` (88 files, +8,707 / -3). |
| 3 | Start Docker Desktop & verify PostgreSQL 16 Linux engine | **PASS** | Docker Desktop `29.10.1` (`linux`, Compose `v5.8.1`) started in 5s. Container ran `PostgreSQL 16.16 on x86_64-pc-linux-musl` (`healthy` in 6s) and `redis:7-alpine` (`PONG`). |
| 4 | Start required services via existing `docker-compose.yml` | **FAIL** *(Host Port Conflict)* | Unmodified `docker compose up -d postgres redis` exited `0`, **but host Windows service `postgresql-x64-19` already bound `0.0.0.0:5432` / `::5432` (PID 10076)**. Windows client connections to `localhost:5432` routed to host PG19 (`28P01 auth failed`) instead of the Docker PG16 container. Verified cleanly using an isolated scratch override mapping `55432:5432` (`compose.yml` untouched). |
| 5 | Run DB migrations against a fresh local PostgreSQL 16 DB | **FAIL** *(CLI Bug)* / **PASS** *(Direct Function)* | `pnpm db:migrate` exited `0` silently on Windows with **0 tables created** (`Did not find any relations.`) due to `import.meta.url === file://${process.argv[1]}` in `packages/db/src/migrate.ts:52`. Calling `runMigrations()` directly against PG16 `55432` applied `0001_phase1_foundations.sql` and `0002_phase1_rls_and_grants.sql` cleanly (9 tables created, owned by `ally_migrator`) and re-ran idempotently (`[]`). |
| 5b | Seed synthetic fixtures (`TEN-SYN-A`, `TEN-SYN-B`) | **FAIL** | Both `pnpm db:seed:synthetic` (Windows `import.meta.url` silent no-op, exit `0`) and direct `seedSyntheticFixtures()` failed: direct invocation threw **`42501: new row violates row-level security policy for table "tenant_configs"`** because `FORCE RLS` applies even to table owner `ally_migrator` (`NOBYPASSRLS`) and `synthetic.seed.ts` never calls `set_config('app.current_tenant_id', ...)`. |
| 6 | Execute `@ap-care/db` RLS & immutability Vitest suite | **PASS** *(With Vacuous-Test Caveat)* | Against fresh PG16 `55432` with `DATABASE_URL` set to `ally_app_rw`, Vitest ran all 3 tests (0 skipped): `3 passed (3)` in 140 ms. **Caveat:** Because Step 5b failed, `tenant_configs` was empty, so `[].every(...)` on lines 29 & 39 passed vacuously! Real tenant-populated isolation was verified separately via `verify-pg16.mjs` (Gates 7–9). |
| 7 | Verify tenant isolation using both synthetic tenants | **PASS** *(Core Tables)* / **FAIL** *(`memberships`/`users`/`tenants`)* | With properly scoped `verify-pg16.mjs` fixtures, `TEN-SYN-A` saw only `MAIN-SYN-A` + A's `tenant_configs` (1 row); `TEN-SYN-B` saw only `MAIN-SYN-B` + B's `tenant_configs` (1 row). Pooled connection `SET LOCAL` reset confirmed (`["MAIN-SYN-A"]` → `[]` → `["MAIN-SYN-B"]`). However, `users` and `tenants` have **no RLS**, and `tenant_memberships` leaked `UNI_PROG_ADMIN`'s row to `STUDENT`. |
| 8 | Test that missing tenant context fails closed | **PASS** | Both empty-string (`""`) and never-set connection contexts returned `0` rows across all 5 RLS tables (`tenant_configs`, `institution_org_units`, `audit_events`, `outbox_events`, `tenant_memberships`). `INSERT` into `institution_org_units` without tenant context threw SQLSTATE `42501`. |
| 9 | Test cross-tenant read & modify denial | **PASS** *(Core Tables)* / **FAIL** *(`tenant_memberships` Self-Escalation)* | From `TEN-SYN-A` context: `SELECT` of `TEN-SYN-B` on `tenant_configs` / `institution_org_units` = `0` rows; `UPDATE` of `TEN-SYN-B` = `0` rows (`MAIN-SYN-B` intact); `INSERT` with `tenant_id = TEN-SYN-B` threw `42501`; `UPDATE ... SET tenant_id = TEN-SYN-B` threw `42501`. **CRITICAL FAIL:** `STUDENT` in `TEN-SYN-A` updated their own `tenant_memberships.role_code` to `'UNI_PROG_ADMIN'` (`rowCount = 1`)! |
| 10 | Verify audit-event immutability | **PASS** *(`ally_app_rw`)* / **NOT RUN** *(Trigger via Superuser)* | `ally_app_rw` `INSERT` succeeded; `UPDATE` and `DELETE` both threw `42501: permission denied for table audit_events`; row `GATE10_PROBE` preserved. `ally_migrator` `UPDATE`/`DELETE` returned 0-row no-ops without throwing (because `FORCE RLS` has no `FOR UPDATE`/`FOR DELETE` policy, so the `FOR EACH ROW` trigger `trg_audit_events_immutable` was not reached). Verify trigger firing directly via superuser or explicit `rowCount` assertion in Phase 1b. |
| 11 | Verify DB grants and application-role privileges | **PASS** *(Role Flags & Grants)* / **FAIL** *(Missing RLS on 3 Tables)* | Both `ally_app_rw` and `ally_migrator` have `rolsuper=false`, `rolcreatedb=false`, `rolcreaterole=false`, `rolbypassrls=false`. `ally_app_rw` has `INSERT, SELECT` only on `audit_events` (no `UPDATE`/`DELETE`/`TRUNCATE`) and `INSERT, SELECT, UPDATE` (no `DELETE`/`TRUNCATE`) on the other 7 tables. **Gap:** `tenants`, `users`, and `auth_sessions` have `rls_enabled=false`, `force_rls=false`. |
| 12 | Review auth & tenant persistence gaps | **PASS** *(Documented)* | Full line-referenced inventory documented in [`PHASE_1_REMAINING_GAPS.md`](PHASE_1_REMAINING_GAPS.md). |
| 13 | Re-run build, lint, typecheck, unit tests & OpenAPI drift | **PASS** *(with 1 Windows `.next` flake)* | `build` exited `0` cleanly on first run (task-555); re-run (task-566) hit transient OneDrive/Windows `EINVAL readlink` on `apps/web/.next/static/...`. `lint` = `0`, `typecheck` = `0`, `test` = `0` (`shared` 5/5, `web` 3/3, `api` 17/17, `db` 1 passed / 2 skipped without `DATABASE_URL`), `openapi:check` = `0` (zero drift). |
| 14 | Review security-sensitive code for uncovered issues | **PASS** *(Documented)* | 11 findings (5 HIGH, 5 MEDIUM, 1 LOW) documented with exact file:line citations and empirical PG16 proof in [`PHASE_1_SECURITY_TEST_RESULTS.md`](PHASE_1_SECURITY_TEST_RESULTS.md). |

---

## 2. Docker & PostgreSQL 16 Environment Notes

1. **Engine Availability:** Docker Desktop is installed at `C:\Users\enjay\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe` (not in `C:\Program Files\Docker`). It started cleanly into WSL2 Linux mode (`29.10.1`, Compose `v5.8.1`). Note: because non-daemon tool subshells run inside a Windows Job Object, Docker Desktop shuts down when the command exits — running compose startup, verification, and teardown inside one PowerShell script ensured a clean isolated run and teardown (`docker compose down -v`).
2. **Host Port `5432` Collision:** Windows service `postgresql-x64-19` (`Automatic`, `Running`, PID `10076`) occupies `0.0.0.0:5432` and `::5432`. The host service was **not** stopped and `docker-compose.yml` was **not** modified. Instead, an isolated scratch override (`compose.verify.yml` inside the agent scratch directory) mapped container `5432` to host `55432`, and Node verified:
   ```json
   {"version":"PostgreSQL 16.16 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit","current_user":"ally_migrator","current_database":"ap_care_dev"}
   ```
3. **Teardown Confirmed:** Both `ap-care-postgres` and `ap-care-redis`, their Docker network, and volume `ally-care_ap_care_pg_data` were cleanly removed (`TEARDOWN_EXIT=0`).

---

## 3. Re-Run Quality Gate Results (Instruction 13)

| Command | First Run (`task-555`) | Re-Run (`task-566`, `DATABASE_URL` unset) | Notes |
|---|---|---|---|
| `pnpm build` | **PASS** (exit `0`) | **FAIL** (exit `1` — Windows/OneDrive `EINVAL readlink` on existing `apps/web/.next/static/uBqMSlx5f0eZ4EzGKXigO`) | Recommend deleting stale `apps/web/.next` before rebuilding locally on OneDrive-synced paths; CI (Linux) unaffected. Also noted ESLint Next.js plugin warning during `next build`. |
| `pnpm lint` | — | **PASS** (exit `0`) | Zero ESLint errors across `apps` and `packages` (including modular monolith boundary rules). |
| `pnpm typecheck` | — | **PASS** (exit `0`) | All 4 packages (`shared`, `db`, `web`, `api`) passed `tsc --noEmit`. |
| `pnpm test` | — | **PASS** (exit `0`) | `shared`: 5/5 passed · `web`: 3/3 passed · `api`: 17/17 passed · `db`: 1 passed, 2 PG integration skipped (env unset). Live PG16 run (`task-566`): `@ap-care/db` 3/3 passed (0 skipped, vacuous caveat noted above). |
| `pnpm openapi:check` | — | **PASS** (exit `0`) | `OpenAPI 3.1 contract check PASSED (zero drift).` |

---

## 4. Required CI Verification Evidence (Recommended Before Phase 2)

Although local Docker verification **succeeded** on port `55432`, GitHub Actions CI (`.github/workflows/ci.yml`) cannot currently serve as green evidence until two bugs are fixed (see [`PHASE_1_REMAINING_GAPS.md`](PHASE_1_REMAINING_GAPS.md#4-tooling-migration--ci-pipeline-bugs)):
1. Build `@ap-care/db` (or `pnpm build`) **before** `pnpm db:migrate` (currently `db:migrate` executes `node ./dist/migrate.js` before `dist/` exists).
2. Run `pnpm db:seed:synthetic` (after fixing `set_config` in `synthetic.seed.ts`) **before** `pnpm test`, and tighten `rls-and-immutability.integration.test.ts` to assert `rows.length > 0` plus `INSERT`/`UPDATE`/role-escalation denials.
3. Add a live `postgres` superuser check confirming `trg_audit_events_immutable` raises `IMMUTABLE_RECORD` on `UPDATE`/`DELETE`.
4. Confirm Gitleaks secret scan and Semgrep SAST jobs run green on `main`.

---

## 5. Companion Deliverables & Stop Gate

- [`PHASE_1_REMAINING_GAPS.md`](PHASE_1_REMAINING_GAPS.md) — Exact unwired M01/M02/M12 persistence, runtime, UI, migration, and CI gaps.
- [`PHASE_1_SECURITY_TEST_RESULTS.md`](PHASE_1_SECURITY_TEST_RESULTS.md) — Automated security suite results, full live PG16 JSON evidence, and 11 prioritized code/RLS findings.

### Recommended Next Step (Awaiting Founder Approval)
**Do NOT begin Phase 2 yet.** Authorize a brief, focused **Phase 1b Remediation Checkpoint** to:
1. Fix the 5 `HIGH` security findings (`sign-in`/`mfa` `method="get"`, `tenant_memberships` RLS self-escalation, `audit_events` `SELECT` RLS restriction, RLS/protection strategy for `users`/`tenants`/`auth_sessions`, and `outbox_events` payload immutability/array check);
2. Fix `migrate.ts` & `synthetic.seed.ts` (Windows `pathToFileURL` + `set_config` under `FORCE RLS`) and `ci.yml` step ordering;
3. Wire M01/M02/M12 Drizzle repositories, `AuthGuard`, session cookies, CSRF/rate-limit, real `/health/ready` probe, and fix `main.ts` `onRequest` correlation ID hook;
4. Parameterise `docker-compose.yml` Postgres host port (`${POSTGRES_HOST_PORT:-5432}:5432`) and harden `rls-and-immutability.integration.test.ts` (non-empty assertions + negative `tenant_memberships`/`audit_events` tests).

**STOPPED — awaiting explicit founder approval before any code changes or Phase 2 work.**
