# AP Care — Phase 1b Remaining Gaps & Residual Risks

| Field | Value |
|---|---|
| **Document** | `PHASE_1B_REMAINING_GAPS.md` |
| **Branch** | `phase-1b-security-remediation` |
| **Date** | `2026-12-22` (UTC) |
| **Purpose** | Transparent record of non-Phase-2 residual hardening items and pre-production requirements remaining after Phase 1b. |

---

## 1. Closed Phase 1 Gaps (No Longer Open)

- All 5 HIGH-severity findings (`F-01`–`F-05`), all 5 MEDIUM findings (`F-06`–`F-10`), and `F-11` are **closed and verified live against PostgreSQL 16.16**.
- M01 (`AuthController`, `MembershipsController`, `AuthGuard`), M02 (`OpsTenantsController`, `InstitutionController`), and M12 (`AuditController`) are **wired to Drizzle repositories and transaction-scoped RLS**.
- `/health/ready` now probes live PostgreSQL connectivity (`SELECT 1`).
- Windows CLI entry points (`migrate.ts`, `synthetic.seed.ts`), forced-RLS synthetic seeding, Docker port `55432`, and CI step ordering are **fixed**.

---

## 2. Remaining Non-Blocking / Pre-Production Items

| # | Item | Current Phase 1b Posture | Target Remediation Milestone | Risk Level |
|---|---|---|---|---|
| **R-01** | **In-memory `RateLimitService` & `lastUsedTotpStep` replay map** | Protects single-instance API (`apps/api/src/shared/security/rate-limit.service.ts`, `auth.service.ts:69`). State resets on process restart and is not shared across replicas. | Back both with **Redis 7** (`INCR/EXPIRE` + `SET NX EX`) before multi-replica staging/production. | Medium (prod scaling) |
| **R-02** | **Plaintext/synthetic `mfa_secret_ref` handling** | `synthetic:<base32>` marker is explicitly rejected when `APP_ENV === "production"` (`auth.service.ts:79-85`). No KMS envelope encryption wired yet. | Integrate KMS/Vault envelope encryption (`AES-256-GCM`) for TOTP secrets prior to staging/Gate B. | High (prior to real users; safe for synthetic) |
| **R-03** | **Background worker runtime (`apps/api/src/worker.ts`)** | `ally_worker` DB role and `withWorkerTransaction` + immutable `outbox_events` trigger are live and tested, but `worker.ts` still lacks the BullMQ polling relay loop and session expiry sweeper. | Implement outbox relay (`FOR UPDATE SKIP LOCKED`) + BullMQ workers in Phase 2/Phase 5 when async jobs begin. | Low (no async consumers yet) |
| **R-04** | **Web workspace route protection & API wiring** | `/auth/sign-in` and `/auth/mfa` are now secure `POST` forms with CSRF headers. Workspace dashboards (`/student/home`, `/lab/dashboard`, `/institution/dashboard`, `/ops/dashboard`, `/qa/dashboard`) remain static Phase 1 UI shells without Next.js server-side session redirect middleware. | Add server-side session check & workspace bootstrap API calls during Phase 5 workspace build-out (or incremental Phase 2 UI steps). | Low (static shells display zero real/sensitive data) |
| **R-05** | **Global `users` UPDATE column scoping** | `ally_app_rw` holds `UPDATE` on `users` (for profile fields), and `ally_auth_svc` holds `UPDATE` on `users` (for `failed_login_attempts`/`locked_until_utc`). Column-level `GRANT UPDATE (col1, ...)` is not yet narrowed. | Consider narrowing `ally_auth_svc` grant to `UPDATE (failed_login_attempts, locked_until_utc, updated_at_utc)` and restricting user status changes to `OPS_SUPER_ADMIN`. | Low–Medium (defense-in-depth) |
| **R-06** | **Remote GitHub Actions CI run** | `.github/workflows/ci.yml` step order and `REQUIRE_DB_TESTS=true` are updated locally, and all steps were executed locally against PG16.16. Remote GitHub Actions (plus Gitleaks & Semgrep jobs) execute once pushed. | Verify all 3 CI jobs turn green on `phase-1b-security-remediation` before merging to `main`. | Gate before merge |
| **R-07** | **Global ESLint Next.js plugin warning** | `next build` emits non-fatal warning: `The Next.js plugin was not detected in your ESLint configuration.` | Optional cleanup in future frontend pass. | Informational |
| **R-08** | **OneDrive `apps/web/.next` `EINVAL readlink` quirk** | Re-running `next build` in-place over an existing `.next` folder on OneDrive-synced Desktop occasionally throws `EINVAL readlink`. Clean build always succeeds. | Recommend relocating working copy outside OneDrive or deleting `apps/web/.next` prior to local rebuilds. | Informational |
| **R-09** | **Gate B Legal / Privacy / Clinical Blockers (`BLK-01`–`BLK-08`)** | Unchanged — live student data, real PSPs, and external government/LIS integrations remain **strictly blocked** pending formal CAC/trademark (`DEC-001`), NDPA/DPIA, clinical SOP, and MLSCN approvals. | Tracked in `docs/14-governance/OPEN_DECISIONS.md` & `RELEASE_CHECKLIST.md`. | Mandatory Gate B |

---

## 3. Out-of-Scope Phase 2+ Items (Intentionally Not Built in Phase 1b)

- `M03` Programmes, `M04` Student Onboarding/CSV/Consent, `M05` Partner Labs & MLSCN Credentials, `M06` Scheduling/Slots
- `M07` Screening Orders/CoC, `M08` Results/Confirmatory/Amendments
- `M09` Double-Entry Ledger/PSP Webhooks/Refunds
- `M10` Privacy-Safe Comms/DLQ, `M11` `k`-Suppressed Dashboards/Async Exports
- `M12` Support/Appeals, CAPA, Break-Glass approval workflows
