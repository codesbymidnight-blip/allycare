# AP Care — Phase 1b Independent Merge Readiness Audit

| Field | Value |
|---|---|
| **Document** | `PHASE_1B_MERGE_READINESS.md` |
| **Branch Audited** | `phase-1b-security-remediation` (`4bceffa80a077f31c1832fccd8247fbc24be3f8b`) |
| **Baseline Compared Against** | `main` (`3fba277a50c7462d6fd175a9597547db5271ddec`) |
| **Diff Scope** | 60 files changed, `+4,685` / `-439` |
| **Remote CI Status** | **`PASS`** — Run [`50944668122`](https://github.com/codesbymidnight-blip/allycare/actions/runs/50944668122) (`quality-and-security`, `secret-scan`, `sast` all `success`) |
| **Audit Date** | `2026-12-22` (UTC) |
| **Final Decision** | **`READY FOR MERGE WITH DOCUMENTED CONDITIONS`** |

---

## 1. Independent Security Diff Review (All 13 Required Areas)

| # | Audit Area | Verdict | Assessment |
|---:|---|---|---|
| 1 | **Migration `0003`** (`packages/db/drizzle/migrations/0003_phase1b_security_hardening.sql`) | **PASS** | Forward-only (`0001` & `0002` untouched). Adds `UNIQUE NULLS NOT DISTINCT`, 13-role `CHECK` constraints on `auth_sessions` & `audit_events`, `trg_tenant_memberships_guard`, and `trg_outbox_events_immutable_payload`. |
| 2 | **RLS Policies** (8/8 operational tables) | **PASS** *(minor hardening noted)* | `FORCE ROW LEVEL SECURITY` enabled on all 8 operational tables; fail-closed on missing/empty `app.current_tenant_id`/`app.current_user_id`. No circular policy recursion observed. See Minor Item #2 on `users_update`. |
| 3 | **Database Roles & Grants** (`init-roles.sql` + `0003`) | **PASS** | 4 distinct `NOSUPERUSER / NOCREATEDB / NOCREATEROLE / NOBYPASSRLS` roles (`ally_migrator`, `ally_app_rw`, `ally_auth_svc`, `ally_worker`). `schema_migrations` has zero runtime grants. Zero `DELETE`/`TRUNCATE` granted to any runtime role. |
| 4 | **Membership Role Changes** (`trg_tenant_memberships_guard` + `AuthService` + `MembershipRepository`) | **PASS** *(minor polish noted)* | Blocks `STUDENT` self-escalation (`rowCount = 0`), blocks peer inserts, blocks self-grant/self-reactivation, locks `user_id`/`tenant_id` immutable, and restricts elevated roles to `OPS_SUPER_ADMIN`/`SYSTEM_WORKER`. See Minor Item #1 (`403` pre-check on `updateMembershipRole`). |
| 5 | **Authentication & MFA** (`AuthService`, `PasswordService`, `TotpService`, `AuthGuard`) | **PASS** | Argon2id (`m=19456, t=2, p=1`), `MAX_PASSWORD_LENGTH=128`, constant-time dummy hash on unknown email, account lockout after 5 failures, token rotation after MFA/context-switch, single-use TOTP step tracking (in-memory — see `R-01`), `synthetic:` TOTP rejected in `production`. |
| 6 | **CSRF Handling** (`CsrfGuard`, `auth.controller.ts`, `mfa-form.tsx`) | **PASS** *(deployment note)* | Double-submit `ap_care_csrf` cookie + `timingSafeEqual` check on `x-csrf-token` + `Origin` match against `WEB_ORIGIN` for mutating methods (`POST`/`PUT`/`PATCH`/`DELETE`). See Minor Item #3 regarding shared origin. |
| 7 | **Session Management** (`auth_sessions`, `auth.repository.ts`) | **PASS** | Opaque random 32-byte tokens stored SHA-256 hashed (`token_hash`). `HttpOnly; SameSite=Lax; Path=/` (`Secure` in prod). Immediate DB revocation on logout. Idle TTLs per `ROLE_POLICY_METADATA`. |
| 8 | **Audit Access** (`audit_events`, `AuditService`, `AuditRepository`) | **PASS** | `SELECT` restricted at BOTH DB RLS (`audit_events_select`) and API (`PolicyEngine`) strictly to `QA_AUDITOR` & `OPS_SUPER_ADMIN`. `UPDATE`/`DELETE` revoked from all runtime roles + blocked by `trg_audit_events_immutable` even for superuser. Opaque cursor pagination capped at 100. |
| 9 | **Outbox Security** (`outbox-safety.policy.ts`, `outbox_events`) | **PASS** | Recursive array scan + case-insensitive/separator-stripped key normalization blocking PII/PHI/secrets. `ally_app_rw` lacks `UPDATE` grant; `ally_worker` blocked by `trg_outbox_events_immutable_payload` from altering identity/payload columns. |
| 10 | **Tenant Repository Queries** (`tenant.repository.ts`) | **PASS** *(minor UX polish)* | All queries wrapped in `withTenantTransaction` using `set_config(..., true)`. Optimistic concurrency (`expectedVersion` → `409`), cross-tenant/missing ID → `404` anti-enumeration, atomic `audit_events` + `outbox_events` on tenant creation. See Minor Item #4 (`23505` mapping). |
| 11 | **API Authorization** (`PolicyEngine`, `AuthGuard`, controllers) | **PASS** | Deny-by-default. Auth + MFA + `PolicyEngine` evaluated **before** input validation (`401` not `400`/`422` pre-auth). Structured unexpired `breakGlassGrant` required for Ops clinical reads (`FR-055`). |
| 12 | **Frontend Authentication** (`sign-in-form.tsx`, `mfa-form.tsx`) | **PASS** | Explicit `method="post"` + `fetch POST` with `credentials: "include"` and `X-CSRF-Token`; zero credentials or OTP codes ever placed in URLs. Clears password/code state after success. WCAG 2.2 AA (`min-h-[44px]`, `autoComplete`, `role="alert"`). |
| 13 | **CI Pipeline** (`.github/workflows/ci.yml`) | **PASS** | Single pnpm source (`packageManager`), PG16 readiness check, 4-role bootstrap, build DB CLI before migrate, seed under `FORCE RLS`, `REQUIRE_DB_TESTS=true`, lint, typecheck, OpenAPI drift, prod build, `audit --prod --audit-level=high`, Gitleaks, and Semgrep all green in Run `50944668122`. |

---

## 2. Independent Review — Minor Non-Exploitable Findings

No HIGH or exploitable regression was introduced by Phase 1b. Five minor follow-up items were noted:

1. **`AuthService.updateMembershipRole` (`auth.service.ts:411-432`):** Performs `policy.assertCan(actor, "membership:manage")` without pre-loading `existing` to pass `targetUserId` / `targetRole` / `targetTenantId` into `PolicyEngine`. **Zero exploit** because DB RLS + `trg_tenant_memberships_guard` still reject unauthorized/self-escalation attempts (`42501`), but those rejections currently surface as safe HTTP `500` instead of `403 ERR_SELF_GRANT_FORBIDDEN`. *Fix in early Phase 2.*
2. **`users_update` table-wide `UPDATE` grant (`0003:242-252,396`):** `ally_app_rw` has table-wide `UPDATE` on `users` where `id = current_user_id`. No user profile-update endpoint exists today (**zero current exploit**), but column-level grants (`display_name`, `updated_at_utc`, `version`) must be tightened before adding profile edits (tracks `R-05`).
3. **Double-submit CSRF cookie origin coupling (`auth.controller.ts:51`, `mfa-form.tsx:22`):** Reading `ap_care_csrf` via `document.cookie` requires Web and `/api/v1/*` to share an origin behind Edge (consistent with `SYSTEM_ARCHITECTURE.md` §2.2) or configure cookie `Domain` + CORS carefully in staging/production.
4. **PostgreSQL `23505` unique-constraint mapping (`tenant.repository.ts`):** Duplicate tenant/org-unit codes throw an unhandled DB error returning safe HTTP `500` (zero info leak) instead of `409 Conflict`. *UX polish in Phase 2.*
5. **Remaining 2 moderate prod advisories:** `pnpm audit --prod --audit-level=high` exits `0` (`0` high/critical), leaving 2 moderate advisories to triage before staging.

---

## 3. Complete Residual Risk Classification (`R-01` – `R-09`)

*(All items preserved transparently from [`PHASE_1B_REMAINING_GAPS.md`](PHASE_1B_REMAINING_GAPS.md) — none removed or silently downgraded.)*

| ID | Risk Item | Actual Risk | Blocks Phase 2 Dev? | Blocks Staging? | Blocks Production? | Recommended Resolution Phase |
|---|---|---|---|---|---|---|
| **R-01** | In-memory `RateLimitService` & `lastUsedTotpStep` replay map | Single-instance state resets on restart and is not shared across API replicas (rate-limit bypass / TOTP replay across replicas). | No | **Yes** *(if multi-replica)* | **Yes** | Phase 2/5 (before multi-replica staging) — back with Redis 7 (`INCR/EXPIRE`, `SET NX EX`). |
| **R-02** | Synthetic `mfa_secret_ref` (no KMS envelope encryption yet) | Cannot enroll real users safely without KMS/Vault encryption (`synthetic:` prefix already throws/rejects in `production`). | No | **Yes** *(for real accounts)* | **Yes** | Phase 5 / Gate B prep — integrate KMS/Vault `AES-256-GCM` envelope encryption. |
| **R-03** | Background worker runtime (`worker.ts` skeleton) | No outbox relay or session-expiry sweeper running yet (`ally_worker` DB role & trigger already verified). | No | No *(until async features)* | **Yes** | Phase 2/5 — implement `FOR UPDATE SKIP LOCKED` relay + BullMQ consumers. |
| **R-04** | Web workspace route guards & live API wiring | 5 workspace dashboards are static Phase 1 shells displaying zero real/sensitive data. | No | **Yes** *(for demo usability)* | **Yes** | Phase 2–5 — add Next.js server-side session redirect middleware + bootstrap fetches. |
| **R-05** | Global `users` `UPDATE` column scoping | `ally_app_rw` / `ally_auth_svc` hold table-wide `UPDATE` on `users` rather than column-scoped grants. | No | No *(no profile API yet)* | **Yes** *(defense-in-depth)* | Early Phase 2 — narrow `GRANT UPDATE (...)` for `ally_auth_svc` and `ally_app_rw`. |
| **R-06** | Remote GitHub Actions CI run | **Now resolved:** Run [`50944668122`](https://github.com/codesbymidnight-blip/allycare/actions/runs/50944668122) on `4bceffa` passed all 3 jobs (`quality-and-security`, `secret-scan`, `sast`). | No *(cleared)* | No *(cleared)* | No *(cleared)* | **Closed (`4bceffa`)** — keep branch protection requiring all 3 jobs. |
| **R-07** | Global ESLint Next.js plugin warning | Non-fatal warning during `next build` (`@next/eslint-plugin-next` absent). | No | No | No | Opportunistic frontend hygiene. |
| **R-08** | OneDrive `apps/web/.next` `EINVAL readlink` flake | Local Windows/OneDrive rebuild quirk only (Linux CI unaffected). | No | No | No | Local dev note: clean `.next` or clone outside OneDrive. |
| **R-09** | Gate B Legal, Privacy, Clinical & MLSCN Blockers (`BLK-01`–`BLK-08`) | Live student health data, real PSPs, and external government/LIS integrations remain legally/clinically prohibited until signed off. | No *(synthetic dev only)* | No *(synthetic only)* | **Yes (HARD STOP)** | Gate B before any live pilot data. |

---

## 4. Final Merge Decision

### **`READY FOR MERGE WITH DOCUMENTED CONDITIONS`**

**Exact Remaining Actions Before Merging & Starting Phase 2:**
1. **Founder approval:** Explicitly approve merging `phase-1b-security-remediation` **at `4bceffa80a077f31c1832fccd8247fbc24be3f8b`** (NOT `f3bd8d0`) into `main`.
2. **Merge method:** Standard merge commit (preserving original Phase 1 checkpoint `3fba277a50c7462d6fd175a9597547db5271ddec` unchanged in ancestry; zero force-push).
3. **Commit/archive audit reports:** Optionally commit the untracked `PHASE_1_*.md` and `PHASE_1B_*` audit reports (`PHASE_1B_REMOTE_CI_REPORT.md`, `PHASE_1B_MERGE_READINESS.md`, `PHASE_1B_ARCHITECTURE_REVIEW.md`) after approval.
4. **Early Phase 2 hygiene:** Fix Minor Item #1 (`updateMembershipRole` `403` pre-check), Minor Item #2 (`R-05` `users` column-level `UPDATE` grants), Minor Item #4 (`23505` → `409`), and extract `AuthGuard` from `m01-identity/api/` to `shared/security/`.
5. **Hard downstream gates:** Resolve `R-01`, `R-02`, `R-03`, `R-04`, and moderate audit triage before production staging; clear `R-09` (`BLK-01`–`BLK-08`) before any live student data.

**STOPPED — `main` untouched, Phase 2 NOT started. Awaiting explicit founder approval.**
