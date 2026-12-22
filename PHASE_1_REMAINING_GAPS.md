# AP Care — Phase 1 Remaining Gaps & Unwired Inventory

| Field | Value |
|---|---|
| **Document** | `PHASE_1_REMAINING_GAPS.md` |
| **Verified Git Commit** | `3fba277a50c7462d6fd175a9597547db5271ddec` |
| **Verification Date** | `2026-12-22` (UTC) |
| **Purpose** | Honest, file-and-line-referenced inventory of what remains unwired or defective inside Phase 1 Foundations before starting Phase 2. |

---

## 1. M01 — Identity & Membership (Unwired Authentication & Session Persistence)

| Component | Location | Current State | Required Before Phase 2 |
|---|---|---|---|
| `AuthController` | `apps/api/src/modules/m01-identity/api/auth.controller.ts:26-80` | `login`, `verifyMfa`, `switchContext`, and `me` throw hardcoded `401`/`403` `DomainError` stubs. `logout` (`line 54`) returns `204` without revoking any DB session or clearing the `ap_care_session` cookie. | Wire `AuthService` + Drizzle repositories inside transactions, issuing signed/opaque `HttpOnly; Secure; SameSite=Lax` cookies backed by `auth_sessions` hashed tokens (`SHA-256`). |
| Missing `AuthGuard` & Session Middleware | `apps/api/src/modules/m01-identity/` *(absent)* | Only `api/auth.controller.ts`, `domain/session.policy.ts`, and `identity.module.ts` exist. No `application/` or `infrastructure/` layer, no NestJS `AuthGuard` / `@CurrentActor()` decorator, and no cookie extraction hook. | Implement global/controller-applied `AuthGuard` that validates cookie token hash against `auth_sessions`, enforces idle/absolute TTLs, checks `revoked_at_utc IS NULL`, and attaches `SessionActor` for `PolicyEngine`. |
| Password & MFA Services | `apps/api/src/shared/security/password.service.ts`, `totp.service.ts` | Standalone tested utilities only; not registered in NestJS DI or called by `AuthController`. | Wire into `AuthService`; add Argon2id max-length cap, constant-time dummy hash check on unknown email (anti-enumeration), TOTP replay cache (Redis), and envelope encryption for `users.mfa_secret_ref`. |
| Account Lockout & Session Rotation | `packages/db/src/schema/m01-identity.ts:15-16,32` | Columns `failed_login_attempts`, `locked_until_utc`, and `mfa_verified_at_utc` exist in schema, but zero code reads or updates them. | Increment failed attempts atomically, enforce timed lockout, rotate session token ID on login/MFA/context-switch, and audit every auth event. |
| Synthetic Auth Seed Accounts | `packages/db/src/seed/synthetic.seed.ts:1-63` | Comment on line 7 explicitly notes no synthetic users or memberships are seeded yet (only `TEN-SYN-A`, `TEN-SYN-B`, `tenant_configs`, and `institution_org_units`). | Seed 100% synthetic `.invalid` dev users covering all 5 workspaces/key roles with Argon2id hashes via CLI/env (never real credentials or hardcoded prod secrets). |
| DTO Runtime Validation | `apps/api/src/main.ts`, `auth.controller.ts:6-22` | DTO classes carry `@ApiProperty` Swagger decorators only — zero `class-validator` / `ZodValidationPipe` / global `ValidationPipe` registered. | Enable strict input validation (`whitelist: true`, `forbidNonWhitelisted: true`) or Zod request pipes across all controllers before accepting live payloads. |

---

## 2. M02 — Tenant & Institution (Unwired Tenant Persistence)

| Component | Location | Current State | Required Before Phase 2 |
|---|---|---|---|
| `OpsTenantsController` | `apps/api/src/modules/m02-tenant/api/tenant.controller.ts:36-58` | `GET /api/v1/ops/tenants` and `POST /api/v1/ops/tenants` throw hardcoded `401` stubs. | Wire `TenantService` + `TenantRepository` + `PolicyEngine.assertCan(actor, "tenant:list" / "tenant:create")`. |
| `InstitutionController` | `apps/api/src/modules/m02-tenant/api/tenant.controller.ts:62-126` | `GET/POST/PATCH org-units` and `GET/POST config` throw hardcoded `401` stubs (`POST config` runs `validateSuppressionFloorK` **before** auth check!). | Enforce auth & `PolicyEngine` FIRST; wire `withTenantTransaction` using `SessionActor` context (never browser-supplied `tenant_id`). |
| Missing Application & Repository Layers | `apps/api/src/modules/m02-tenant/` *(absent)* | Only `api/`, `domain/`, and `tenant.module.ts` exist. `withTenantTransaction` is never imported anywhere in `apps/api/`. | Add `application/` services, `infrastructure/` Drizzle repositories, optimistic concurrency (`WHERE version = expectedVersion`), and transactional `audit_events` + `outbox_events` writes. |
| Tenant Module DB Connection | `apps/api/src/app.module.ts` | No `DatabaseModule` / Drizzle pool provider registered in NestJS DI yet. | Add `DatabaseModule` wrapping `createDatabasePool(env.DATABASE_URL)` with graceful `OnApplicationShutdown` cleanup. |

---

## 3. M12 — Quality, Support & Audit (Unwired Audit Explorer & Outbox Writer)

| Component | Location | Current State | Required Before Phase 2 |
|---|---|---|---|
| `AuditController` | `apps/api/src/modules/m12-quality-audit/api/audit.controller.ts:8-33` | Validates `limit` query param (1–100) **before** auth check, then throws hardcoded `401` stub. | Enforce auth + MFA + `PolicyEngine.assertCan(actor, "audit_log:read")` first; implement opaque cursor pagination (`recorded_at_utc`, `id`). |
| Missing `AuditWriter` & `OutboxWriter` | `apps/api/src/modules/m12-quality-audit/` *(absent)* | `assertOutboxPayloadSafe` exists as a pure helper only; no shared service writes `audit_events` or `outbox_events` inside domain transactions. | Build shared `AuditService` & `OutboxService` participating in the caller's `tx` handle so business writes, audit records, and outbox events commit atomically. |

---

## 4. Shared Runtime, Worker & Web UI Gaps

| Component | Location | Current State | Required Before Phase 2 |
|---|---|---|---|
| `/health/ready` Probe | `apps/api/src/shared/observability/health.controller.ts:14-18` | Returns static `{ status: "ready", timestamp }` without probing PostgreSQL or Redis. | Execute lightweight `SELECT 1` (PG) and `PING` (Redis) with short timeouts, returning HTTP `503` (safe status, no credentials/stack trace) when degraded. |
| Background Worker | `apps/api/src/worker.ts:1-30` | Skeleton only; logs `CANONICAL_QUEUES` and exits immediately (`void Queue;`). No Outbox poller, Redis connection, or BullMQ processors. | Implement outbox relay loop (`SELECT ... FOR UPDATE SKIP LOCKED`), BullMQ `Worker` registrations, DLQ handling, and SIGTERM graceful shutdown. |
| Web Auth & Route Guards | `apps/web/src/app/` | All 5 workspace dashboards and `/auth/sign-in` + `/auth/mfa` are static prerendered shells (`○ (Static)` in Next.js build) with no `middleware.ts`, no session lookup, and no API calls. | Wire `POST` form/fetch handlers to `/api/v1/auth/*`, add server-side session verification middleware redirecting unauthenticated users to `/auth/sign-in`, and bind role-specific bootstrap calls. |
| Web Form Methods | `apps/web/src/app/(public)/auth/sign-in/page.tsx:12`, `mfa/page.tsx:12` | Placeholder `<form action="/auth/mfa" method="get">` and `<form>` (default `GET`). **Security defect — see `PHASE_1_SECURITY_TEST_RESULTS.md` F-01.** | Convert to client `onSubmit` calling `POST /api/v1/auth/login` and `POST /api/v1/auth/mfa/verify` with `credentials: "include"`. |
| ESLint Next.js Plugin | `eslint.config.mjs` | `next build` emits warning: `The Next.js plugin was not detected in your ESLint configuration.` | Optional: add `@next/eslint-plugin-next` if Next-specific lint rules are desired. |
| Local Windows/OneDrive `next build` | `apps/web/.next` | Re-running `next build` over an existing `.next` directory on OneDrive threw `EINVAL: invalid argument, readlink` (first clean build passed). | Document cleaning `apps/web/.next` or relocating repo outside OneDrive for local dev. |

---

## 5. Tooling, Migration & CI Pipeline Bugs (Empirically Confirmed)

| # | Bug | Location | Empirical Evidence | Recommended Fix |
|---|---|---|---|---|
| B-01 | Windows `import.meta.url` CLI entry guard silently skips execution | `packages/db/src/migrate.ts:52` & `packages/db/src/seed/synthetic.seed.ts:51` | `pnpm db:migrate` exited `0` with **0 tables created** (`Did not find any relations.`). `pnpm db:seed:synthetic` exited `0` without running. | Compare `import.meta.url === pathToFileURL(process.argv[1]).href` (from `node:url`). |
| B-02 | `seedSyntheticFixtures()` violates `FORCE RLS` | `packages/db/src/seed/synthetic.seed.ts:29-45` | Direct call threw SQLSTATE **`42501: new row violates row-level security policy for table "tenant_configs"`** even as table owner `ally_migrator`. | Wrap each tenant's seed inserts inside a transaction calling `set_config('app.current_tenant_id', tid, true)` and `set_config('app.current_role', 'OPS_ONBOARDING', true)`. |
| B-03 | CI runs `pnpm db:migrate` **before** `pnpm build` | `.github/workflows/ci.yml:70-86` | `db:migrate` executes `node ./dist/migrate.js`, which does not exist on a fresh CI runner prior to building `@ap-care/db`. | Add `pnpm --filter @ap-care/db build` (or run `pnpm build` earlier) before `pnpm db:migrate`. |
| B-04 | CI never seeds DB before `pnpm test` | `.github/workflows/ci.yml:70-81` | Without `pnpm db:seed:synthetic`, integration tests run against empty tables. | Add `pnpm db:seed:synthetic` step right after `pnpm db:migrate` in CI. |
| B-05 | Vacuous `.every(...)` assertion in DB integration test | `packages/db/test/rls-and-immutability.integration.test.ts:29,39` | On an empty, unseeded PG16 DB, `vitest run` reported **`3 passed (3)`** because `[].every(...) === true`! | Assert `expect(rowsA.rows.length).toBeGreaterThan(0)` and `expect(rowsB.rows.length).toBeGreaterThan(0)`, plus negative `INSERT`/`UPDATE`, `tenant_memberships`, `audit_events`, and `pg_roles` assertions. |
| B-06 | Hardcoded host port `5432:5432` collides with host PostgreSQL | `docker-compose.yml:11-12` | Unmodified `docker compose up -d postgres redis` exited `0`, yet Windows `localhost:5432` routed to host `postgresql-x64-19` (`28P01`). | Parameterise host mapping as `"${POSTGRES_HOST_PORT:-5432}:5432"` and document `.env` override when a host PostgreSQL service is installed. |
| B-07 | Incomplete `drizzle` vs raw SQL schema parity check | `packages/db/src/schema/m01-identity.ts`, `m02-tenant.ts`, `0001_phase1_foundations.sql` | Drizzle TS definitions omit composite FK (`fk_org_units_parent`), `CHECK` constraints (`chk_membership_scope`, role enums, `suppression_floor_k >= 5`), and partial indexes. | Document raw SQL migrations as canonical source of truth and add a schema-drift check or mirror constraints cleanly in Drizzle schema definitions. |
