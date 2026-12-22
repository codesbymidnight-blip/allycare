# AP Care — Phase 1 Security Test Results & Static Audit

| Field | Value |
|---|---|
| **Document** | `PHASE_1_SECURITY_TEST_RESULTS.md` |
| **Verified Git Commit** | `3fba277a50c7462d6fd175a9597547db5271ddec` |
| **Verification Date** | `2026-12-22` (UTC) |
| **Target Database** | `PostgreSQL 16.16 on x86_64-pc-linux-musl` (`postgres:16-alpine` on isolated port `55432`) |
| **Data Classification** | **100% Synthetic Data Only** (`TEN-SYN-A`, `TEN-SYN-B`, `.invalid` domains) |

---

## 1. Executed Automated Test Suite Results

| Package | Test File | Tests Run | Result | Security Control Covered |
|---|---|---|---|---|
| `@ap-care/shared` | `test/shared.test.ts` | 5 | **PASS (5/5)** | Exact 5/12/13 constants, `SRC-002` hex palette + `DEC-008` contrast guard, RFC 9562 UUIDv7, NGN kobo BIGINT formatting, prod synthetic abort (`WNT-006`), `DEC-001` standalone `APC` ban. |
| `@ap-care/web` | `test/design-compliance.test.ts` | 3 | **PASS (3/3)** | `SyntheticDemoBanner` non-prod guard, `DEC-008` CSS tokens, zero `text-[#54C1C9]` / `/university/` / `/auth/login` / `\bAPC\b` on checked pages, canonical `DEC-025` links. |
| `@ap-care/api` | `test/policy-engine.test.ts` | 7 | **PASS (7/7)** | Privileged MFA gate (`ERR_MFA_REQUIRED`), tenant mismatch `403`, cross-tenant lookup `404` anti-enum, Ops blanket clinical read denied (`FR-055`), `UNI_PROG_ADMIN` self-grant SoD block, `UNI_CLINICAL_AUTH_VIEWER` purpose gate (`FR-050`), 13-role `audit_log:read` restriction. |
| `@ap-care/api` | `test/auth-mfa.test.ts` | 2 | **PASS (2/2)** | Argon2id (`$argon2id$`, `m=19456`, `t=2`, `p=1`) hash/verify + min-length 12 check; RFC 6238 6-digit TOTP + 8 hashed recovery codes. |
| `@ap-care/api` | `test/pino-redaction.test.ts` | 1 | **PASS (1/1)** | Redacts `password`, `token`, `matricNumber`, `resultValue`, `analyte`, `pan`, `cvv`, `nested.email`, `nested.phone`. |
| `@ap-care/api` | `test/error-envelope.test.ts` | 2 | **PASS (2/2)** | RFC 9457 envelope (`type`, `status`, `code`, `correlationId`, `retryable`); no stack trace leakage on `500`. |
| `@ap-care/api` | `test/tenant-domain.test.ts` | 4 | **PASS (4/4)** | External/gov integration flags default strictly to `false`; `APP_BRAND_NAME=APC` rejected; `suppressionFloorK >= 5`; MFA required on context switch; `assertOutboxPayloadSafe` basic keys. |
| `@ap-care/api` | `test/openapi-contract.test.ts` | 1 | **PASS (1/1)** | Canonical Phase 1 paths exposed; zero `/university/` routes. |
| `@ap-care/db` | `test/rls-and-immutability.integration.test.ts` *(Live PG16 `55432`, `ally_app_rw`)* | 3 | **PASS (3/3)** *(caveat)* | Executed against PG16 (`0 skipped`). **Caveat:** `tenant_configs` was empty due to `seedSyntheticFixtures()` `42501` bug, so `.every(...)` passed vacuously. See live populated SQL suite below. |
| `@ap-care/db` | `test/rls-and-immutability.integration.test.ts` *(No `DATABASE_URL`)* | 1 passed, 2 skipped | **NOT RUN** *(PG skipped)* | Standard offline re-run without `DATABASE_URL`; integration tests skipped explicitly rather than faking PASS. |

---

## 2. Live PostgreSQL 16.16 Security & RLS Evidence (`verify-pg16.mjs`)

All checks ran against fresh `0001_phase1_foundations.sql` + `0002_phase1_rls_and_grants.sql` with synthetic fixtures seeded via proper transaction-scoped `set_config('app.current_tenant_id', ...)` calls.

### 2.1 Passed Controls

- **Tenant Isolation (`tenant_configs`, `institution_org_units`):**
  - `TEN-SYN-A` context: `tenant_configs` = 1 row (A only), `institution_org_units` = 1 row (`MAIN-SYN-A`).
  - `TEN-SYN-B` context: `tenant_configs` = 1 row (B only), `institution_org_units` = 1 row (`MAIN-SYN-B`).
  - Pooled connection `SET LOCAL` reset: `["MAIN-SYN-A"]` → `[]` (empty context) → `["MAIN-SYN-B"]`.
- **Fail-Closed Missing Context:**
  - Empty string `""` AND never-set session contexts returned `0` rows across ALL 5 RLS tables (`tenant_configs`, `institution_org_units`, `audit_events`, `outbox_events`, `tenant_memberships`).
  - `INSERT` into `institution_org_units` without tenant context threw SQLSTATE `42501: new row violates row-level security policy for table "institution_org_units"`.
- **Cross-Tenant Read/Modify Blocked (`tenant_configs`, `institution_org_units`):**
  - From `TEN-SYN-A`: `SELECT` of `TEN-SYN-B` = `0` rows; `UPDATE` of `TEN-SYN-B` = `0` rows (`MAIN-SYN-B` intact).
  - Cross-tenant `INSERT` (`tenant_id = TEN-SYN-B` from A) threw `42501`.
  - Tenant reassignment `UPDATE ... SET tenant_id = TEN-SYN-B` threw `42501`.
- **Audit-Event Immutability (`ally_app_rw`):**
  - `INSERT` succeeded.
  - `UPDATE` threw `42501: permission denied for table audit_events`.
  - `DELETE` threw `42501: permission denied for table audit_events`.
  - Row `GATE10_PROBE` remained intact.
  - *Note on `ally_migrator`:* `UPDATE` and `DELETE` as `ally_migrator` returned without throwing because `FORCE RLS` has no `FOR UPDATE`/`FOR DELETE` permissive policy on `audit_events` (so 0 rows matched and the `FOR EACH ROW` trigger `trg_audit_events_immutable` did not fire). The row remained untouched. Superuser-level trigger test should be added in Phase 1b.
- **Database Roles & Least-Privilege Grants (`pg_roles` & `information_schema.role_table_grants`):**
  - `ally_app_rw`: `rolsuper=false`, `rolcreatedb=false`, `rolcreaterole=false`, `rolbypassrls=false`, `rolcanlogin=true`.
  - `ally_migrator`: `rolsuper=false`, `rolcreatedb=false`, `rolcreaterole=false`, `rolbypassrls=false`, `rolcanlogin=true`.
  - `ally_app_rw` grants: `audit_events` = `INSERT, SELECT` ONLY; all other 7 tables = `INSERT, SELECT, UPDATE` ONLY (zero `DELETE`/`TRUNCATE`).

### 2.2 Failed / Exposed Controls (Empirical Proof on Live PG16)

```json
{
  "student_in_A_visible_memberships": [
    { "user_id": "...0101", "tenant_id": "...0001", "role_code": "STUDENT" },
    { "user_id": "...0102", "tenant_id": "...0001", "role_code": "UNI_PROG_ADMIN" }
  ],
  "empirical_student_self_escalation": {
    "rowCount_updated_by_student": 1
  },
  "student_in_A_visible_audit_events_count": 1,
  "student_in_A_visible_users_no_rls": [
    { "id": "...0102", "email_normalized": "syn.admin.a@example.invalid" },
    { "id": "...0101", "email_normalized": "syn.student.a@example.invalid" }
  ],
  "student_in_A_visible_tenants_no_rls": [
    { "id": "...0001", "code": "TEN-SYN-A" },
    { "id": "...0002", "code": "TEN-SYN-B" }
  ]
}
```

---

## 3. Uncovered Security Findings (Static & Live Review)

| ID | Severity | Location | Finding | Impact / Exploit | Recommended Remediation |
|---|---|---|---|---|---|
| **F-01** | **HIGH** | `apps/web/src/app/(public)/auth/sign-in/page.tsx:12`, `mfa/page.tsx:12` | Placeholder `<form action="/auth/mfa" method="get">` and `<form>` (default `GET`). | Submitting sign-in or MFA places **plaintext password and 6-digit TOTP code into the browser URL query string**, browser history, referrer headers, and proxy/CDN logs. | Change immediately to `method="post"` / client JS `fetch(..., { method: "POST" })` handler when wiring auth in Phase 1b. Never submit secrets via `GET`. |
| **F-02** | **HIGH** | `packages/db/drizzle/migrations/0002_phase1_rls_and_grants.sql:29-38` | Over-broad `tenant_memberships` RLS policy (`FOR ALL` using `OR tenant_id = current_tenant_id`). | **Empirically proven on PG16:** a `STUDENT` session read `UNI_PROG_ADMIN`'s membership **and executed `UPDATE tenant_memberships SET role_code = 'UNI_PROG_ADMIN'` (`rowCount = 1`)** — full DB-layer privilege escalation inside a tenant! | Split `FOR SELECT` (own row OR privileged tenant-admin/ops/QA roles) from `FOR INSERT`/`FOR UPDATE` (strictly `OPS_SUPER_ADMIN`, `OPS_ONBOARDING`, `SYSTEM_WORKER`, or narrowly scoped `UNI_PROG_ADMIN` non-clinical grants without self-grant). Add trigger blocking `role_code` self-escalation. |
| **F-03** | **HIGH** | `packages/db/drizzle/migrations/0002_phase1_rls_and_grants.sql:43-47` | Over-broad `audit_events_select` RLS policy allows ANY role in a tenant to `SELECT` that tenant's audit logs. | **Empirically proven on PG16:** a `STUDENT` read `UNI_PROG_ADMIN`'s `SYN_VERIFY_EVENT` audit row, violating `ROLE_PERMISSION_MATRIX.md` (`SEC-006`) and diverging from `PolicyEngine` (`QA_AUDITOR` / `OPS_SUPER_ADMIN` only). | Restrict `audit_events_select` `USING` to `current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN')` (and optionally `LAB_DIRECTOR_AUTH` strictly scoped to assigned lab actions per `SEC-006`). Also audit `audit_events_insert` allowing `tenant_id IS NULL` for any role. |
| **F-04** | **HIGH** | `packages/db/drizzle/migrations/0002_phase1_rls_and_grants.sql:71` (`tenants`, `users`, `auth_sessions`) | Three sensitive tables have `rls_enabled = false`, `force_rls = false` while `ally_app_rw` holds `SELECT, INSERT, UPDATE`. | **Empirically proven on PG16:** a `STUDENT` in `TEN-SYN-A` read ALL `users` (including admin email) and ALL `tenants` (including `TEN-SYN-B`). Any missed `WHERE` filter leaks cross-tenant identities and sessions. | Add RLS or isolate global auth lookup behind narrowly scoped `SECURITY DEFINER` DB functions / dedicated repository guardrails with strict negative integration tests; at minimum enable `FORCE RLS` on `auth_sessions` scoped to `user_id = app.current_user_id` or `SYSTEM_WORKER`. |
| **F-05** | **HIGH** | `apps/api/src/modules/m12-quality-audit/domain/outbox-safety.policy.ts:24-36` & `0001_phase1_foundations.sql:135-148` | `assertOutboxPayloadSafe` skips arrays (`!Array.isArray(val)`), uses case-sensitive matching, omits `email`/`phone`/`dob`/`authorization`/`cookie`, and `outbox_events` allows `UPDATE` of `payload_json`/`event_type`/`tenant_id`. | Arrays of objects containing PII/PHI bypass the guard; compromised worker or bug could mutate outbox payload/event metadata after commit. | Recurse into arrays, normalize keys (lowercase, strip `_`/`-`), expand forbidden list (`email`, `phone`, `dob`, `bvn`, `authorization`, `cookie`, `set-cookie`), and add a `BEFORE UPDATE` trigger locking immutable columns (`id`, `tenant_id`, `event_type`, `aggregate_type`, `aggregate_id`, `correlation_id`, `payload_json`, `occurred_at_utc`). |
| **F-06** | **MEDIUM** | `apps/api/src/main.ts:53-59` | `onRequest` hook returns literal header `"generated"` when `x-correlation-id` is absent, calls `done()` inside `runWithCorrelation(...)` (exiting ALS context before route execution), and accepts arbitrary unvalidated `x-correlation-id` strings. | Breaks distributed tracing / audit log correlation, and enables log injection or invalid UUID errors when clients pass malformed header values. | Validate incoming header strictly as UUID (or sanitize/length-cap), use `AsyncLocalStorage.enterWith()` (or Fastify request context) so handlers/filters inherit the bound ID, and set `reply.header("x-correlation-id", safeId)`. |
| **F-07** | **MEDIUM** | `apps/api/src/shared/security/policy.engine.ts:55,120-163`, `tenant.controller.ts:110`, `audit.controller.ts:15` | (a) `assertTenantContextMatch` silently passes when `actor.activeTenantId` is `null`; (b) `clinical_result:read_raw` trusts boolean `hasActiveBreakGlass` without checking scope/expiry or student ownership/lab assignment; (c) input validation returns `422`/`400` **before** auth check (`401`). | Pre-auth probing of validation rules; potential cross-record access if callers pass an unchecked boolean for break-glass. | Authenticate before validating parameters; pass structured break-glass grant (`grantId`, `expiresAt`, `targetResourceId`, `tenantId`); check `actor.userId === resource.studentId` and `labId` assignment inside `PolicyEngine`. |
| **F-08** | **MEDIUM** | `password.service.ts:16`, `totp.service.ts:65`, `env.ts:17-22`, `problem-details.filter.ts:24` | (a) No max password length cap (Argon2id CPU/memory DoS); (b) no single-use TOTP replay window cache; (c) `env.ts` allows synthetic default `SESSION_SECRET` / `DATABASE_URL` even when `APP_ENV=production`; (d) missing `@fastify/rate-limit`, CSRF protection, DTO validation pipe, and server-side logging of unhandled `500` exceptions inside `ProblemDetailsFilter`. | Production misconfiguration could boot with a known secret; credential stuffing / DoS / TOTP replay within 90s window; silent `500` errors hinder incident triage. | Add `max 128` chars on password input; store last-used TOTP timestep in Redis; fail fast in `env.ts` if `APP_ENV=production` uses defaults; add rate-limiting, CSRF origin/token checks, and redacted `logger.error` in `ProblemDetailsFilter`. |
| **F-09** | **MEDIUM** | `apps/api/src/shared/observability/logger.ts:7-52` | `REDACTED_LOG_PATHS` covers only depth 0–1 (misses `*.*.email`, etc.), omits `set-cookie`, `bvn`, `dob`, `password_hash`, `result_value`, `token_hash`, `matric_number`, and `mfa_secret_ref`. | Deeply nested or snake_case DB/webhook objects logged directly could leak sensitive fields. | Add wildcard depth-2 paths, `set-cookie`, snake_case variants, and/or recursive Pino serializer scrubber. |
| **F-10** | **MEDIUM** | `packages/db/drizzle/migrations/0001_phase1_foundations.sql:94,107,122` | `UNIQUE (user_id, tenant_id, role_code)` allows duplicate global rows where `tenant_id IS NULL` (PostgreSQL treats `NULL != NULL` without `NULLS NOT DISTINCT`); `auth_sessions.active_role` and `audit_events.actor_role` lack `CHECK` constraints against the 13 canonical roles. | Duplicate `OPS_*`/`QA_AUDITOR` memberships could accumulate; invalid role strings could enter session/audit tables. | Use `UNIQUE NULLS NOT DISTINCT (user_id, tenant_id, role_code)` (PG15+) and add `CHECK` constraints matching the 13 canonical role codes. |
| **F-11** | **LOW** | `packages/db/test/rls-and-immutability.integration.test.ts:29,39` | `[].every(...)` passes vacuously when `tenant_configs` is empty. | Gives false confidence (`3 passed`) in unseeded CI/local databases. | Assert non-empty result counts (`>= 1`) before `.every(...)` and test all `INSERT`/`UPDATE`/`audit_events`/`tenant_memberships` denial scenarios. |

---

## 4. Non-Negotiable Rule Compliance Spot-Check

- **Outcome-independent finance rule (Rule 11):** `eslint.config.mjs:50-63` actively blocks `m09-finance` from importing `m08-results`. (`PASS` — rule enforced; modules not yet implemented.)
- **External / government flags (NFR-019, WNT-004):** `env.ts:26-32` defaults all 7 `INT_*` flags strictly to `false`. (`PASS`.)
- **Brand hygiene (`DEC-001`, `DEC-008`):** `env.ts:12`, `synthetic-guard.ts:27`, and `design-compliance.test.ts` block standalone `APC` and raw `#54C1C9` text on light surfaces. (`PASS`.)
- **Synthetic-only data (`WNT-006`):** `synthetic.seed.ts:10-13` aborts in `production`, and all verification used synthetic `.invalid` / `TEN-SYN-*` records only. (`PASS`.)
