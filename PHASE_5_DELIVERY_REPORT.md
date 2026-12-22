# AP Care — Phase 5 Delivery Report (`M10`–`M12`, 5 Workspaces, `R-01`/`R-03`/`R-04` Closures)

| Field | Value |
|---|---|
| **Branch** | `phase-5-workspaces-comms-exports` (branched off `main` @ `a25c197`) |
| **Parent `main` Merge** | `86a89bb` (`phase-4-finance-ledger` @ `b0feffb`, CI Run `50967521078` **`success`**) |
| **Preserved Phase 1 Checkpoint** | `3fba277a50c7462d6fd175a9597547db5271ddec` |
| **Database Target Reached** | **44 / 44 canonical operational tables with `ENABLE` + `FORCE ROW LEVEL SECURITY`** (`0001`–`0007`) |
| **OpenAPI 3.1 Contract** | **86 canonical paths** (`+22` new Phase 5 paths; zero drift) |
| **Data Classification (`WNT-006`)** | **100% synthetic data only** (`2` tenants, `19` synthetic users, `3` partner labs, `3` privacy-safe templates, `2` sample notifications) |
| **Status** | **`COMPLETED — AWAITING FOUNDER MERGE APPROVAL`** |

---

## 1. Deliverables Completed

### 1.1 Database Migration `0007_phase5_comms_exports_qa.sql` & Drizzle Schemas
- Added **7 operational tables** (reaching exact **44 / 44** target):
  1. `notification_templates` (versioned privacy-safe templates + `trg_notification_templates_active_freeze`)
  2. `notifications` (acyclic `recipient_user_id`, delivery status + DLQ tracking)
  3. `notification_preferences` (per-user channel opt-in/out; security/legal locked ON)
  4. `async_exports` (dual-point AuthZ metadata, `suppression_floor_k >= 5`, `SYNTHETIC` watermark, 15-min expiry)
  5. `support_tickets` (acyclic `requester_user_id`, `chk_support_appeal_confidential`, `OPS_SUPPORT` RLS block on clinical appeals)
  6. `quality_incidents_capas` (`FR-054` CAPA register + `trg_capa_verifier_sod` enforcing Owner != Verifier + required `evidence_object_ref`)
  7. `break_glass_requests` (`FR-055` dual-approved expiring emergency access + `trg_break_glass_sod` enforcing Approver != Requester + valid expiry)
- Re-exported `m10-comms.ts`, `m11-reporting.ts`, and `m12-qa-support.ts` from `packages/db/src/schema/index.ts`.
- Extended `packages/db/src/seed/synthetic.seed.ts` to `19` synthetic users (adding `syn.qa.verifier@example.invalid` and `syn.ops.support@example.invalid`), `TEN-SYN-A` secondary memberships for `OPS_SUPER_ADMIN`/`QA_AUDITOR`/`QA_VERIFIER`, `3` active templates, and `2` sample notifications.

### 1.2 Residual Risk Closures (`R-01`, `R-03`, `R-04`)
- **`R-01` CLOSED (Redis 7 Security Store):** `apps/api/src/shared/security/redis-store.service.ts` backs `RateLimitService` (`INCR` + `PEXPIRE`) and `AuthService.verifyMfa` single-use TOTP replay claims (`SET ... PX 90000 NX`) via Redis 7 with deterministic in-memory fallback when `REDIS_URL` is absent. Proven across two simulated replicas sharing live Redis.
- **`R-03` CLOSED (Outbox Relay & Session Sweeper Worker):** `apps/api/src/shared/worker/outbox-relay.service.ts` uses `ally_worker` (`NOBYPASSRLS`) with `FOR UPDATE SKIP LOCKED` to relay `pending` `outbox_events` and mark expired `auth_sessions` as `revoked_at_utc = now()` (`revoke_reason = 'expired_swept'`), wired into `apps/api/src/worker.ts` with clean BullMQ queue lifecycle and shutdown hooks.
- **`R-04` CLOSED (Next.js Route Protection Middleware & 5 Live-Bootstrap Workspaces):** Added `apps/web/src/middleware.ts` protecting `/student/*`, `/lab/*`, `/institution/*`, `/ops/*`, `/qa/*` (open-redirect-sanitized redirect to `/auth/sign-in?next=...`), shared WCAG 2.2 AA components (`workspace-shell.tsx`, `status-chip.tsx`, `presumptive-positive-card.tsx`, `workspace-bootstrap-view.tsx`), and upgraded all 5 distinct role-specific workspace pages.

### 1.3 Backend Modules (`M10`, `M11`, Expanded `M12`)
- **`M10` Communications (`apps/api/src/modules/m10-comms/`):** Pure PHI/secret guard (`ERR_PHI_IN_COMMS_FORBIDDEN`), mandatory alert channel lock, sandbox `MockNotificationAdapter` (refuses live delivery when `INT_SMS_LIVE`/`INT_EMAIL_LIVE` flags are off/unapproved), DLQ routing, and bounded retry.
- **`M11` Reporting & Exports (`apps/api/src/modules/m11-reporting/`):** Pure `applySmallGroupSuppression` (primary `< k` + complementary suppression against subtraction attacks), **5 canonical role-gated workspace bootstrap endpoints**, `GET /api/v1/institution/analytics/cohorts`, and **dual-point AuthZ CSV exports** (`SYNTHETIC` watermark + formula-injection neutralization + `403 ERR_EXPORT_ACCESS_REVOKED` on role mismatch + `401` on revoked membership).
- **`M12` Support, CAPA & Break-Glass (`apps/api/src/modules/m12-quality-audit/`):** SLA-tracked support tickets with confidential `result_dispute_appeal` isolation from `OPS_SUPPORT`, `FR-054` CAPA closure SoD, and `FR-055` dual-approved expiring Break-Glass requests.

---

## 2. Local Live Verification Evidence (`run-phase5-verify.ps1`)

| Verification Gate | Result | Exit Code / Evidence |
|---|---|---|
| Docker Compose Reset (`postgres:16-alpine` on `55432` + `redis:7-alpine` on `6379`) | **`PASS`** | Exit `0`, both containers healthy |
| Build `@ap-care/shared` & `@ap-care/db` | **`PASS`** | Exit `0` |
| SQL Migrations (`0001`–`0007`) | **`PASS`** | Exit `0`, `7` migrations applied cleanly |
| Synthetic Seed (`TEN-SYN-A` & `TEN-SYN-B`) | **`PASS`** | Exit `0`, `2` tenants, `19` users, `3` labs |
| `@ap-care/db` Live RLS, SoD & Immutability Suite | **`PASS`** | Exit `0`, **`12/12` passed**, **`44/44 FORCE RLS`** |
| OpenAPI 3.1 Generation & Drift Check | **`PASS`** | Exit `0`, **`86` canonical paths**, zero drift |
| Full Monorepo Test Suite (`REQUIRE_DB_TESTS=true`, `0` skipped) | **`PASS`** | Exit `0`, **`79/79` passed** (`shared`: `5/5`, `web`: `7/7`, `db`: `12/12`, `api`: `55/55` across `15/15` files) |
| ESLint & Modular-Monolith Boundaries | **`PASS`** | Exit `0` (`0` errors, `0` warnings) |
| TypeScript Strict Typecheck | **`PASS`** | Exit `0` (`4/4` projects) |
| Clean `apps/web/.next` + Full Production Build | **`PASS`** | Exit `0` (Next.js 15.5.31 incl. `34.1 kB` Middleware) |
| Dependency Audit (`pnpm audit --prod --audit-level=high`) | **`PASS`** | Exit `0` (`0` high/critical; `2` moderate informational) |
| Docker Stack Teardown (`docker compose down -v`) | **`PASS`** | Exit `0`, clean state |

> **Issues Diagnosed & Resolved During Verification:**
> 1. `RedisSecurityStore` originally had an optional `string` constructor arg that NestJS DI tried to resolve during `openapi:generate` → switched to zero-arg constructor + static `RedisSecurityStore.forUrl(url)`.
> 2. Parallel Vitest files shared live Redis `R-01` rate limits and TOTP replay keys, causing cross-file `429`/`403` → set `fileParallelism: false` in `apps/api/vitest.config.ts` and added test-only `resetTestRedisSecurityKeys()` in `beforeAll` (zero production security weakening).
> 3. Updated `phase5-workspaces-comms-exports.integration.test.ts` context-switch route to `/api/v1/auth/context-switch` and verified both export revocation layers (`403 ERR_EXPORT_ACCESS_REVOKED` on role mismatch while session stays active, and `401` on revoked membership at `AuthGuard`).

---

## 3. Remaining Items (Phase 6 & Gate B)
- **Phase 6 (`Gate A` Hardening):** Full `TC-SEC-01`–`22`, `TC-ACC-01`–`10` + manual screen-reader checks, reproducible `k6` `TC-PERF-01`–`07` on `10,000` synthetic students, OWASP baseline, DR restore drill, KMS envelope encryption (`R-02`), and external pen-test booking (`DEC-024`).
- **Informational:** `2` moderate `pnpm audit --prod` advisories (`DEP-MOD`), non-fatal Next.js ESLint plugin warning (`R-07`), OneDrive `.next` rebuild flake (`R-08`).
- **Gate B Hard Stop (`R-09`):** Live student data remains **BLOCKED** pending external legal/CAC/NDPA/DPIA/clinical/MLSCN/pilot-MSA sign-offs (`DEC-001`, `016`–`019`, `021`, `022`).

*(STOP: Awaiting founder approval before merging Phase 5 into `main` or starting Phase 6.)*
