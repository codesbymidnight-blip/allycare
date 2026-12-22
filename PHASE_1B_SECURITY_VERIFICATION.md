# AP Care — Phase 1b Security Verification (Before & After Evidence)

| Field | Value |
|---|---|
| **Document** | `PHASE_1B_SECURITY_VERIFICATION.md` |
| **Branch** | `phase-1b-security-remediation` |
| **Baseline Compared Against** | `3fba277a50c7462d6fd175a9597547db5271ddec` (recorded in `PHASE_1_SECURITY_TEST_RESULTS.md`) |
| **Database Engine** | `PostgreSQL 16.16 on x86_64-pc-linux-musl` (`127.0.0.1:55432`) |
| **Date** | `2026-12-22` (UTC) |

---

## 1. Before-vs-After Security Comparison

| Control / Exploit Scenario | Before (`3fba277`) | After (`phase-1b-security-remediation`) | Verification Test |
|---|---|---|---|
| `STUDENT` reads another user's `tenant_memberships` | **FAIL** — returned `UNI_PROG_ADMIN` row | **PASS** — returns own row ONLY | `rls-and-immutability.integration.test.ts` (live PG16) |
| `STUDENT` self-escalates `tenant_memberships.role_code` to `UNI_PROG_ADMIN` | **FAIL** — `UPDATE` succeeded (`rowCount = 1`) | **PASS** — blocked (`rowCount = 0` via RLS `USING`; `role_code` stays `STUDENT`; trigger also rejects `42501`!) | `rls-and-immutability.integration.test.ts` + `api-security-persistence.integration.test.ts` (`403`) |
| `STUDENT` inserts membership for peer user | **FAIL** — permitted under `OR tenant_id = ...` | **PASS** — rejected by RLS + `trg_tenant_memberships_guard` | `rls-and-immutability.integration.test.ts` |
| `UNI_PROG_ADMIN` self-grants `UNI_CLINICAL_AUTH_VIEWER` | **UNPROTECTED AT DB LAYER** | **PASS** — blocked by RLS + `trg_tenant_memberships_guard` + `PolicyEngine` (`ERR_SELF_GRANT_FORBIDDEN`) | `rls-and-immutability.integration.test.ts` + `api-security-persistence.integration.test.ts` |
| `OPS_SUPER_ADMIN` self-grants `OPS_SUPER_ADMIN` | **UNPROTECTED** | **PASS** — blocked `403 ERR_SELF_GRANT_FORBIDDEN` + DB trigger | `api-security-persistence.integration.test.ts` |
| `OPS_SUPER_ADMIN` legitimately grants role to another user | **UNWIRED** | **PASS** — succeeds in transaction (tested & rolled back cleanly) | `rls-and-immutability.integration.test.ts` |
| `STUDENT` reads tenant `audit_events` | **FAIL** — returned 1 row (`SYN_VERIFY_EVENT`) | **PASS** — `0` rows at DB layer, `403` at API layer | Both live PG16 suites |
| `QA_AUDITOR` reads `audit_events` | **UNWIRED** | **PASS** — reads cursor-paginated logs (DB + API `200`) | Both live PG16 suites |
| `STUDENT` enumerates `users` / `tenants` | **FAIL** — returned all users & both tenants (no RLS) | **PASS** — returns strictly `1` own user and `1` active tenant | `rls-and-immutability.integration.test.ts` |
| Missing / empty tenant context across all 8 operational tables | **PASS** (5 tables) / **FAIL** (3 tables had no RLS) | **PASS** — `0` rows across ALL 8 tables + `42501` on `INSERT` | `rls-and-immutability.integration.test.ts` |
| `audit_events` `UPDATE` / `DELETE` | **PASS** (`ally_app_rw` `42501`) / trigger untested | **PASS** — `ally_app_rw` gets `permission denied`; superuser triggers `IMMUTABLE_RECORD` | `rls-and-immutability.integration.test.ts` (with `DATABASE_SUPERUSER_URL`) |
| `outbox_events` `payload_json` mutation | **FAIL** — `ally_app_rw` had `UPDATE`, no trigger | **PASS** — `ally_app_rw` denied `UPDATE` (`permission denied`); `ally_worker` blocked with `IMMUTABLE_RECORD` on payload edit while allowed status transition | `rls-and-immutability.integration.test.ts` |
| Outbox PII guard with arrays & case variants | **FAIL** — skipped arrays, case-sensitive | **PASS** — blocks nested arrays, mixed case, underscores, `email`, `set-cookie`, `result_value` | `tenant-domain.test.ts` (7/7) |
| `/auth/sign-in` & `/auth/mfa` form method | **FAIL** — HTTP `GET` exposed secrets in URL | **PASS** — explicit `method="post"` + `fetch POST` + `credentials: "include"` + `X-CSRF-Token` | `auth-forms.test.ts` (1/1) |
| Session cookie flags, CSRF & logout revocation | **UNWIRED** | **PASS** — `HttpOnly; SameSite=Lax`, missing CSRF returns `403`, logout kills cookie (`401` on `/me`) | `api-security-persistence.integration.test.ts` |
| MFA enforcement & TOTP replay protection | **UNWIRED** | **PASS** — pre-MFA returns `403 ERR_MFA_REQUIRED`, MFA rotates cookie token, replaying exact TOTP returns `403` | `api-security-persistence.integration.test.ts` |
| Cross-tenant API `PATCH` anti-enumeration | **UNWIRED** | **PASS** — Tenant B admin patching Tenant A org unit returns `404` | `api-security-persistence.integration.test.ts` |
| Auth check before input validation (`F-07c`) | **FAIL** — returned `400`/`422` pre-auth | **PASS** — returns `401` pre-auth on `/institution/config` & `/qa/audit-logs?limit=999` | `api-security-persistence.integration.test.ts` |
| Correlation ID header & log injection (`F-06`) | **FAIL** — returned literal `"generated"`, accepted raw string | **PASS** — rejects malformed header, generates valid UUIDv7 via `enterWith` | `tenant-domain.test.ts` + live `/health/ready` |
| Pino redaction depth-2 & snake_case (`F-09`) | **PARTIAL** — depth 0–1 only | **PASS** — strips `password_hash`, `result_value`, `bvn`, `dob`, `set-cookie`, depth-2 `email` | `pino-redaction.test.ts` (1/1) |

---

## 2. Live PostgreSQL Role & RLS Verification Output

```text
    rolname    | rolsuper | rolcreatedb | rolcreaterole | rolbypassrls 
---------------+----------+-------------+---------------+--------------
 ally_app_rw   | f        | f           | f             | f
 ally_auth_svc | f        | f           | f             | f
 ally_migrator | f        | f           | f             | f
 ally_worker   | f        | f           | f             | f

        relname        | relrowsecurity | relforcerowsecurity 
-----------------------+----------------+---------------------
 audit_events          | t              | t
 auth_sessions         | t              | t
 institution_org_units | t              | t
 outbox_events         | t              | t
 schema_migrations     | f              | f
 tenant_configs        | t              | t
 tenant_memberships    | t              | t
 tenants               | t              | t
 users                 | t              | t
```

---

## 3. Executed Test Counts (Zero Skips, `REQUIRE_DB_TESTS=true`)

| Package | Files Passed | Tests Passed | Skipped | Failed |
|---|---:|---:|---:|---:|
| `@ap-care/shared` | 1 | 5 | 0 | 0 |
| `@ap-care/web` | 2 | 4 | 0 | 0 |
| `@ap-care/db` *(live PG16)* | 1 | 8 | 0 | 0 |
| `@ap-care/api` *(incl. 5 live PG16 E2E)* | 7 | 25 | 0 | 0 |
| **Total** | **11** | **42** | **0** | **0** |

---

## 4. Non-Negotiable Rule Verification

- **Synthetic data only (`WNT-006`):** All 2 tenants and 7 users use `.invalid` domains and fabricated IDs; `seedSyntheticFixtures` aborts when `APP_ENV=production` or `NODE_ENV=production`.
- **Production default abort (`F-08`):** `env.ts` throws on boot if `APP_ENV=production` contains placeholder markers (`synthetic`, `change_me`, `do_not_use`, `replace_with`).
- **External/government integration flags:** All 7 `INT_*` flags default strictly to `false`.
- **Modular-monolith boundaries:** ESLint passed (`0` errors); `m09-finance` cannot import `m08-results` (Rule 11).
- **No Phase 2 scope creep:** Zero M03–M11 tables, routes, or clinical workflows added.
