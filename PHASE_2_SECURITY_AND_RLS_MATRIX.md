# AP Care — Phase 2 Security & RLS Matrix (All 21 Operational Tables)

**Migrations Covered:** `0001_phase1_foundations.sql` through `0004_phase2_core_workflows.sql`  
**Verification Date:** `2026-12-22` (Live PostgreSQL 16 via Docker Compose `127.0.0.1:55432`)  
**Verified `FORCE RLS` Count:** **`21 / 21`** operational tables (`schema_migrations` excluded — zero runtime grants)

---

## 1. Database Roles (Least Privilege — Zero `BYPASSRLS` / `SUPERUSER`)

Verified live via `pg_roles` in `packages/db/test/rls-and-immutability.integration.test.ts`:

| Role | `rolsuper` | `rolcreatedb` | `rolcreaterole` | `rolbypassrls` | Purpose |
|---|---|---|---|---|---|
| `ally_migrator` | `false` | `false` | `false` | `false` | DDL owner; runs migrations only. Never used by API/worker. |
| `ally_app_rw` | `false` | `false` | `false` | `false` | Runtime API role. `DELETE` / `TRUNCATE` revoked across all operational tables. Zero access to `schema_migrations`. |
| `ally_auth_svc` | `false` | `false` | `false` | `false` | Narrow authentication/session role (`users` column-limited `UPDATE`, `auth_sessions`, read-only `tenants` & `tenant_memberships`, append `audit_events`). Zero access to `tenant_configs`, `institution_org_units`, or Phase 2 tables. |
| `ally_worker` | `false` | `false` | `false` | `false` | Background worker role (`outbox_events` relay, `auth_sessions` expiry cleanup, append `audit_events`). Zero access to `users` or business tables. |

---

## 2. Column-Level `UPDATE` Narrowing on `users` (Closes `R-05`)

Migration `0004_phase2_core_workflows.sql` revokes table-wide `UPDATE` on `users` and grants only the minimum columns required:

| Role | Permitted `UPDATE` Columns on `users` | Explicitly Denied (Verified Live) |
|---|---|---|
| `ally_app_rw` | `display_name`, `updated_at_utc`, `version` | `mfa_enabled`, `password_hash`, `status`, `email_normalized`, `totp_secret` (`permission denied`) |
| `ally_auth_svc` | `failed_login_attempts`, `locked_until_utc`, `updated_at_utc` | `password_hash`, `mfa_enabled`, `display_name`, `status` (`permission denied`) |
| `ally_worker` | *(none — zero `SELECT`/`INSERT`/`UPDATE`)* | All access (`permission denied`) |

---

## 3. Complete Table-to-RLS & Grants Matrix (`21` Operational + `1` Internal DDL)

| # | Table | Migration | Classification | RLS / `FORCE RLS` | `ally_app_rw` Grants | Key Policy / Guard / Invariant |
|---|---|---|---|---|---|---|
| 1 | `tenants` | `0001`/`0003` | Global-restricted | `true` / `true` | `SELECT, INSERT, UPDATE` | Read own active tenant, `ally_auth_svc`, or Ops/QA/System. Write: `OPS_SUPER_ADMIN`, `OPS_ONBOARDING`, `SYSTEM_WORKER`. |
| 2 | `institution_org_units` | `0001`/`0003` | Tenant-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | Strict `tenant_id = app.current_tenant_id` fail-closed. Write: `UNI_PROG_ADMIN`, `OPS_ONBOARDING`, `OPS_SUPER_ADMIN`, `SYSTEM_WORKER`. |
| 3 | `tenant_configs` | `0001`/`0003` | Tenant-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | Strict `tenant_id = app.current_tenant_id` fail-closed. Write: `UNI_PROG_ADMIN`, `OPS_ONBOARDING`, `OPS_SUPER_ADMIN`, `SYSTEM_WORKER`. |
| 4 | `users` | `0001`/`0003`/`0004` | Global-restricted | `true` / `true` | `SELECT, INSERT` + **col-level `UPDATE`** | Read own `id`, `ally_auth_svc`, or Ops/QA/System. Column-level `UPDATE` closes `R-05`. |
| 5 | `auth_sessions` | `0001`/`0003` | Global-restricted | `true` / `true` | `SELECT, INSERT, UPDATE` | Read own `user_id`, `ally_auth_svc`, `OPS_SUPER_ADMIN`, `SYSTEM_WORKER`. Insert: `ally_auth_svc` or `SYSTEM_WORKER`. Role `CHECK` across 13 canonical roles. |
| 6 | `tenant_memberships` | `0001`/`0003` | Global-restricted | `true` / `true` | `SELECT, INSERT, UPDATE` | Split policies + **`trg_tenant_memberships_guard`**: blocks self-grant, self-escalation, `user_id`/`tenant_id` reassignment, and privileged-role grants by non-super-admins. `UNIQUE NULLS NOT DISTINCT`. |
| 7 | `audit_events` | `0001`/`0003` | Audit (append-only) | `true` / `true` | `SELECT, INSERT` *(no `UPDATE`/`DELETE`)* | Read strictly `QA_AUDITOR`, `OPS_SUPER_ADMIN`. Immutable trigger `trg_audit_events_immutable` rejects `UPDATE`/`DELETE` even under superuser. Role `CHECK` across 13 canonical roles. |
| 8 | `outbox_events` | `0001`/`0003` | Worker / Outbox | `true` / `true` | `SELECT, INSERT` *(no `UPDATE`/`DELETE`)* | `UPDATE` limited to `ally_worker` / `SYSTEM_WORKER`. **`trg_outbox_events_immutable_payload`** freezes identity & payload columns permanently. |
| 9 | `partner_labs` | `0004` | Global pool (scoped) | `true` / `true` | `SELECT, INSERT, UPDATE` | Read: Ops/QA/Uni/System OR matching `app.current_lab_id`. Write: `OPS_SUPER_ADMIN`, `OPS_ONBOARDING`, `SYSTEM_WORKER`. |
| 10 | `lab_locations` | `0004` | Global pool (scoped) | `true` / `true` | `SELECT, INSERT, UPDATE` | Read: Ops/QA/Uni/System, matching `app.current_lab_id`, OR `STUDENT` (only `status = 'active'` with non-empty tenant). Composite `UNIQUE (partner_lab_id, id)`. |
| 11 | `provider_credentials` | `0004` | Global pool (restricted) | `true` / `true` | `SELECT, INSERT, UPDATE` | Read strictly `OPS_SUPER_ADMIN`, `OPS_ONBOARDING`, `QA_AUDITOR`, `SYSTEM_WORKER`, OR owning `app.current_lab_id`. **`UNI_PROG_ADMIN` denied SELECT.** **`trg_provider_credentials_sod`** blocks submitter self-verification (`42501 DUAL_CONTROL_VIOLATION`). |
| 12 | `programmes` | `0004` | Tenant-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | Strict `tenant_id` isolation. Write: `OPS_SUPER_ADMIN`, `OPS_ONBOARDING`, `UNI_PROG_ADMIN`, `SYSTEM_WORKER`. |
| 13 | `programme_versions` | `0004` | Tenant-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | Strict `tenant_id` isolation; `STUDENT` sees only `status = 'published'`. **`trg_programme_versions_freeze_published`** blocks edits to rules/methods/cutoffs once published (`FR-011`). |
| 14 | `programme_lab_assignments` | `0004` | Tenant-scoped + Lab-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | Strict `tenant_id` isolation; `LAB_%` roles see only their own `partner_lab_id`. Write: `OPS_SUPER_ADMIN`, `OPS_ONBOARDING`, `SYSTEM_WORKER`. |
| 15 | `import_batches` | `0004` | Tenant-scoped (append-only) | `true` / `true` | `SELECT, INSERT` *(no `UPDATE`/`DELETE`)* | Strict `tenant_id` isolation; read limited to `UNI_PROG_ADMIN`, `OPS_ONBOARDING`, `OPS_SUPER_ADMIN`, `QA_AUDITOR`, `SYSTEM_WORKER`. |
| 16 | `students` | `0004` | Tenant-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | Strict `tenant_id` isolation. `STUDENT` sees own record (`user_id = current_user_id`) or unclaimed rows strictly during claim flow; `WITH CHECK` prevents claiming into another `user_id`. |
| 17 | `privacy_notices` | `0004` | Tenant-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | Strict `tenant_id` isolation; `STUDENT` sees only `status = 'active'`. **`trg_privacy_notices_freeze_active`** prevents overwriting active notice text. |
| 18 | `student_authorisations` | `0004` | Tenant-scoped (append-only) | `true` / `true` | `SELECT, INSERT` *(no `UPDATE`/`DELETE`)* | Strict `tenant_id` isolation; **`trg_student_authorisations_immutable`** (`fn_reject_mutation`) enforces immutable consent history (`FR-018`). `STUDENT` can only read/insert own `actor_user_id`. |
| 19 | `slot_templates` | `0004` | Tenant-scoped + Lab-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | Strict `tenant_id` isolation; `LAB_%` roles restricted to own `partner_lab_id`. Write: `LAB_DIRECTOR_AUTH` (own lab) or Ops/System. |
| 20 | `appointment_slots` | `0004` | Tenant-scoped + Lab-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | **`CHECK (booked_count >= 0 AND booked_count <= capacity)`** & `CHECK (slot_end_utc > slot_start_utc)`. `FOR UPDATE` locks prevent overbooking under 15-way race. |
| 21 | `appointments` | `0004` | Tenant-scoped + Student/Lab-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` | `STUDENT` isolated via `EXISTS (SELECT 1 FROM students ... user_id = current_user_id)`. `LAB_%` isolated to `partner_lab_id = current_lab_id`. Partial unique index `uq_appointments_one_active_per_student_prog` & `uq_appointments_idempotency`. |
| — | `schema_migrations` | `0001` | Internal DDL-only | n/a | *(none — `permission denied`)* | Owned and accessed strictly by `ally_migrator`. |

---

## 4. Internal Narrow `SYSTEM_WORKER` Read Justification (`ProviderService.assertLabReadyForRole`)

When `UNI_PROG_ADMIN` invokes `POST /api/v1/programme-versions/:id/transitions { action: "approve" }`, `ProgrammeService.transitionVersion` must verify the `FR-022` lab-readiness gate (active lab status, primary/confirmatory capability, verified and unexpired credentials).

- **Why not widen `provider_creds_select` to `UNI_PROG_ADMIN`?** Doing so would violate least privilege by exposing raw `provider_credentials` rows, licence numbers, and private `evidence_storage_key` references to institutional administrators.
- **Control implemented:** `ProviderService.assertLabReadyForRole` (`apps/api/src/modules/m05-provider/application/provider.service.ts`) constructs an internal read-only actor with `role: "SYSTEM_WORKER"` strictly for `this.repo.findLabWithCredentials(...)`, preserving `activeTenantId` and `userId`. The method returns `Promise<void>` (pass or domain error `ERR_CREDENTIAL_EXPIRED` / `ERR_CREDENTIAL_UNVERIFIED` / `404`), ensuring zero credential metadata ever leaves `ProviderService`.
- **Residual note:** A future hardening enhancement may replace this internal `SYSTEM_WORKER` SELECT with a narrow `SECURITY DEFINER` PostgreSQL function returning only readiness booleans, if desired for defense-in-depth at the SQL layer.

---

## 5. Additional Security Controls Verified in Phase 2

- **No browser-supplied `tenant_id` trust:** All `M03`–`M06` repositories bind `SET LOCAL app.current_tenant_id` strictly from `SessionActor.activeTenantId` verified server-side from the PostgreSQL session.
- **Anti-enumeration (`404` vs `403`):** Cross-lab attendance marking, invalid student claim verifier, and invalid/missing foreign IDs return `404 ERR_RESOURCE_NOT_FOUND` rather than confirming existence.
- **CSV formula injection guard (`M04`):** `dry_run` and `commit` reject cells starting with formula prefixes (`=HYPERLINK(...)` verified live in `phase2-workflows.integration.test.ts`).
- **Consent-before-booking gate (`M04` → `M06`):** Verified live that booking prior to recording an immutable `student_authorisations` row fails `422 ERR_AUTHORISATION_REQUIRED`.
- **Deadlock-free atomic reschedule (`M06`):** Rescheduling locks old and new `appointment_slots` rows in ascending UUID order via `FOR UPDATE`, preventing lock-inversion deadlocks.
- **Separation of Duties (`M05`):** Both application-level check (`ERR_DUAL_CONTROL_VIOLATION`) and database trigger (`trg_provider_credentials_sod`) reject credential submitter self-verification.
- **Residual `students` note for Phase 3 review:** The `students_select` / `students_update` RLS policies allow `STUDENT` to match `user_id IS NULL` during the pre-claim lookup (`WITH CHECK` restricts `UPDATE` result to `user_id = app.current_user_id`), and `LAB_%` currently has tenant-scoped `SELECT` on `students`. Tighten `LAB_%` visibility in Phase 3 (`M07`) to **only students with an assigned appointment/order for `app.current_lab_id`** and narrow unclaimed-student lookup to an exact `institutional_ref` + hash function so no `STUDENT` can enumerate unclaimed roster rows directly via SQL.
