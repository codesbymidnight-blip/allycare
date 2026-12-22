# AP Care — Phase 3 Delivery Report (Clinical Safety & Results: M07–M08)

**Status:** COMPLETE — VERIFIED LOCALLY AGAINST LIVE POSTGRESQL 16 (PENDING REMOTE CI & FOUNDER APPROVAL)  
**Branch:** `phase-3-clinical-safety` (branched off `main` @ `4dfee92` after merging Phase 2 @ `ddbe4bc`)  
**Preserved Ancestor Checkpoints:**
- Original Phase 1 checkpoint: `3fba277a50c7462d6fd175a9597547db5271ddec` (intact in `main` ancestry)
- Phase 1b merged into `main`: `fbcc9b7`
- Phase 2 merged into `main`: `ddbe4bc` (`ddbe4bcb1e5bbe88f9eb273564e0f53eac0f00f2`)
- Central Hub committed on `main`: `4dfee92`

**Synthetic-Data Compliance (`WNT-006`):** 100% synthetic fixtures (`TEN-SYN-A`, `TEN-SYN-B`, `LAB-SYN-PRI`, `LAB-SYN-CONF`, `LAB-SYN-EXP`, `SP-*` pseudonymised barcodes, `.invalid` domains). Zero real student records, zero real clinical data, zero production credentials, zero external laboratory or government integrations, and zero Phase 4+ (`M09`–`M11`) financial ledger or communications delivery infrastructure.

---

## 1. Scope Delivered

### 1.1 `P2-RLS-1` Security Closure (Strictly Acyclic `students` RLS)
- Added immutable denormalized `student_user_id UUID REFERENCES users(id)` to `appointments` (backfilled in `0005`), `screening_orders`, and `results`, breaking any potential `42P17` circular RLS recursion.
- Updated `SchedulingRepository` (`bookSlotAtomic` and `rescheduleAtomic`) to populate `studentUserId`.
- Tightened `students_select` & `students_update` in `0005_phase3_clinical_safety.sql`:
  - Removed `OR user_id IS NULL` for `STUDENT` (students cannot read or enumerate unclaimed roster rows via SQL).
  - Replaced blanket `LAB_%` read with strict assigned-only check (`EXISTS` in `appointments` OR `EXISTS` in `screening_orders` for `app.current_lab_id`).
- Updated `OnboardingRepository.claimStudentRecord` to execute its exact `(tenant_id, institutional_ref, secondary_verifier_hash, user_id IS NULL)` claim lookup and link under narrow internal `SYSTEM_WORKER` context (preserving anti-enum `404`).

### 1.2 Shared Clinical Safety Error Codes & RBAC/ABAC Policy Extensions
- Added 5 canonical error codes in `packages/shared/src/errors/error-codes.ts`:
  - `ERR_SPECIMEN_CODE_INVALID`, `ERR_PRELIMINARY_LABEL_FORBIDDEN`, `ERR_SELF_AUTHORISATION_FORBIDDEN`, `ERR_RESULT_IMMUTABLE`, `ERR_BREAK_GLASS_REQUIRED`.
- Extended `PolicyEngine` (`apps/api/src/shared/security/policy.engine.ts`) with `screening_order:*`, `specimen:*`, `referral:read`, `result:draft`, `result:authorise`, `result:amend`, `result:student_read`, and `result:uni_clinical_read` (MFA + `X-Access-Purpose` header required).

### 1.3 Domain Modules Implemented (`M07` & `M08`)
Strict modular-monolith acyclic DAG preserved (`m08 -> m07 -> m06`, `m08 -> m05`, `m08 -> m03`, `m07 -> m03/m04/m06`); pure `domain/*` files have zero NestJS/Drizzle/Redis imports.

| Module | Directory | Highlights |
|---|---|---|
| **M07 Screening Coordination** | `apps/api/src/modules/m07-screening/` | `screening_orders` pinned to programme version & `student_authorisations`; cryptographic non-PII `SP-<12>` specimen barcodes; structured rejection reasons with fee-waived recollection (`recollectionFeeWaived = true`); append-only `chain_of_custody_events`; incoming confirmatory referrals scoped strictly to assigned `confirmatory_lab_id`; role-shaped `GET /api/v1/screening-orders/:id` (`OPS_SUPPORT` & `STUDENT` see zero clinical outcomes/specimens). |
| **M08 Results & Clinical Release** | `apps/api/src/modules/m08-results/` | Strict preliminary taxonomy guard (`negative`, `presumptive_positive`, `invalid`, `inconclusive` — rejects `positive`, `confirmed_positive`, `FAILED_TEST`, `drug_user`, `addicted`, `dirty` with `422 ERR_PRELIMINARY_LABEL_FORBIDDEN`); dual-control MLS authorisation (`FR-036`) with DB SoD trigger (`trg_results_dual_control_sod`) + `FR-022` lab credential re-check at sign-off; automatic `confirmatory_required` referral routing on `presumptive_positive`; immutable versioned amendments (`v+1`, `parent_version_id`, required `correctionReasonCode`); stigma-free plain-English summaries with **zero adverse/disciplinary hooks**; privacy-safe outbox payloads (`{ screeningOrderId, actionRequired }`); purpose-declared `FR-050` institutional clinical view logging `RESULT_VIEWED` audit events. |

Supporting facades added: `SchedulingFacade` (`m06-scheduling`), `ProgrammeFacade.getVersionClinicalConfig` (`m03-programme`), `OnboardingFacade.resolveAuthorisationForOrder` (`m04-onboarding`), `ScreeningFacade` (`m07-screening`).

### 1.4 Database Schema & Synthetic Seed
- **Migration `0005_phase3_clinical_safety.sql`:** Added composite `UNIQUE (tenant_id, id)` on `student_authorisations` (`uq_student_authorisations_tenant_id_id`), `student_user_id` on `appointments`, and 6 new tables (`screening_orders`, `specimens`, `chain_of_custody_events`, `results`, `result_versions`, `result_releases`) — **`27 / 27` operational tables verified with `FORCE ROW LEVEL SECURITY`**.
- **Drizzle Schemas:** `packages/db/src/schema/{m07-screening,m08-results}.ts` + updated `m06-scheduling.ts` and `schema/index.ts`.
- **Synthetic Seed (`packages/db/src/seed/synthetic.seed.ts`):** Extended idempotently from `10` → **`14` synthetic users** (added `syn.lab.mls1`, `syn.lab.mls2`, `syn.lab.conf.mls`, and `syn.uni.clinical`).

### 1.5 OpenAPI 3.1 Contract (`apps/api/openapi.json`)
- **`52` canonical paths** (`40` Phase 1/2 + `12` new Phase 3 clinical endpoints), zero drift (`GATE_OPENAPI_CHECK_EXIT=0`), zero legacy `/api/v1/university/*` paths.
- New Phase 3 paths: `/api/v1/lab/orders`, `/api/v1/screening-orders/{id}`, `/api/v1/lab/orders/{id}/check-in`, `/api/v1/lab/specimens/{id}/collection`, `/api/v1/lab/specimens/{id}/custody-events`, `/api/v1/lab/referrals`, `/api/v1/lab/orders/{id}/results/draft`, `/api/v1/lab/referrals/{orderId}/results/draft`, `/api/v1/lab/results/{id}/authorise`, `/api/v1/lab/results/{id}/amendments`, `/api/v1/student/results`, `/api/v1/institution/students/{studentId}/clinical-view`.

---

## 2. Local Verification Gate Results (Live PostgreSQL 16 + Redis)

Command run: `run-phase3-verify.ps1` (Docker Compose PostgreSQL 16 on `127.0.0.1:55432`, `REQUIRE_DB_TESTS=true`, clean `.next` build).

| Gate | Command / Check | Result | Exit Code |
|---|---|---|---|
| Production Build | `pnpm -r --sort build` (`shared`, `db`, `web`, `api`) | PASS | `0` |
| OpenAPI Generate | `node ./apps/api/dist/openapi/generate.js --write` | PASS (`52` paths) | `0` |
| Docker Health | `docker compose up -d postgres redis` | PASS (`postgres=healthy, redis=healthy` in `6s`) | `0` |
| Fresh Migration | `pnpm db:migrate` (`0001..0005`) | PASS (5 applied) | `0` |
| Migration Idempotency | `pnpm db:migrate` (rerun) | PASS (0 new applied) | `0` |
| Synthetic Seed | `pnpm db:seed:synthetic` | PASS (`2` tenants, `14` users, `3` labs) | `0` |
| Seed Idempotency | `pnpm db:seed:synthetic` (rerun) | PASS (idempotent) | `0` |
| Full Test Suite (`REQUIRE_DB_TESTS=true`) | `pnpm -r test` | PASS (`56/56`, `0` skipped) | `0` |
| `FORCE RLS` Inventory | `pg_class` check excluding `schema_migrations` | PASS (`27 / 27`) | `0` |
| Teardown | `docker compose down -v` | PASS | `0` |
| ESLint | `pnpm lint` | PASS | `0` |
| TypeScript Strict Check | `pnpm typecheck` | PASS | `0` |
| OpenAPI Drift Check | `pnpm openapi:check` | PASS (zero drift) | `0` |
| Production Dependency Audit | `pnpm audit --prod --audit-level=high` | PASS (`0` high/critical; `2` moderate) | `0` |

### Test Breakdown (`56/56 PASS`, `0` failed, `0` skipped)
- `@ap-care/shared`: `5/5`
- `@ap-care/web`: `4/4`
- `@ap-care/db`: `10/10` (live PG16 — **`27/27 FORCE RLS`**, `P2-RLS-1` unclaimed/unassigned student denials, zero-row `result_versions` isolation across 6 non-clinical/no-Break-Glass roles, append-only `chain_of_custody_events`/`result_versions`/`result_releases` denials, DB CHECK rejecting `confirmed_positive` on `preliminary` stage)
- `@ap-care/api`: `37/37` across 11 test files:
  - `phase3-clinical-domain.test.ts`: `5/5`
  - `phase3-clinical-workflows.integration.test.ts`: `1/1` (`4319ms`) — verifies check-in pseudonymised `SP-*` barcode, rejection → fee-waived recollection, CoC `sealed`, `LAB_RECEPTION` draft `403`, preliminary `confirmed_positive` `422 ERR_PRELIMINARY_LABEL_FORBIDDEN`, MLS dual-control SoD (`403 ERR_SELF_AUTHORISATION_FORBIDDEN` for draft author & duplicate 1st authoriser), auto-routing to `confirmatory_required`, zero clinical outcome strings in `outbox_events`, confirmatory lab referral + `received_confirmatory` CoC + `gc_ms` draft, cross-lab auth `404` anti-enum, post-release amendment preserving `v1` verbatim alongside `v2`, student peer isolation (`Student B` sees `0`), `UNI_PROG_ADMIN` `403`, and `UNI_CLINICAL_AUTH_VIEWER` `403 ERR_PURPOSE_REQUIRED` → `200` with `RESULT_VIEWED` audit log
  - `phase2-workflows.integration.test.ts`: `1/1` (`5009ms`) — zero regression on 15-way final-slot booking race
  - `api-security-persistence.integration.test.ts`: `5/5` + 7 remaining unit/contract suites (`25/25`)

---

## 3. Defects Caught & Fixed During Verification

1. `apps/api/src/modules/m08-results/application/results.service.ts:265`: Fixed `exactOptionalPropertyTypes: true` type mismatch passing optional `documentPurpose` to `PolicyEngine.assertCan`.
2. `packages/db/drizzle/migrations/0005_phase3_clinical_safety.sql:10-18`: Added missing composite `UNIQUE (tenant_id, id)` constraint `uq_student_authorisations_tenant_id_id` on `student_authorisations` required by `screening_orders.fk_orders_authorisation` (`42830`).

---

## 4. Residual Notes & Next Steps

- **No Phase 4+ scope started:** `M09` (Finance/Ledger/PSP), `M10` (Comms/DLQ), `M11` (`k`-Suppressed Dashboards/Exports), `M12` (Support/CAPA/Break-Glass UI), and full 50-screen UI remain untouched pending explicit founder approval.
- **Confirmatory 2nd-authoriser fixture note:** In `phase3-clinical-workflows.integration.test.ts`, `LAB-SYN-CONF` has 2 seeded clinical accounts (`syn.lab.conf.mls` drafting + `syn.lab.other` completing 1st auth → `pending_second_auth`). Adding a second confirmatory MLS fixture later can exercise full confirmatory release end-to-end as well (primary release + post-release amendment + student/clinical view are already tested live).
- **Stop condition respected:** Do **not** merge `phase-3-clinical-safety` into `main` or begin Phase 4 (`M09`) until remote CI turns green and explicit founder approval is granted.
