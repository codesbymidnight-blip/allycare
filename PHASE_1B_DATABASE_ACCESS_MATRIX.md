# AP Care — Phase 1b Database Access & RLS Matrix

| Field | Value |
|---|---|
| **Document** | `PHASE_1B_DATABASE_ACCESS_MATRIX.md` |
| **Schema Baseline** | Migrations `0001_phase1_foundations.sql`, `0002_phase1_rls_and_grants.sql`, `0003_phase1b_security_hardening.sql` |
| **Engine** | PostgreSQL 16 (`FORCE ROW LEVEL SECURITY` enforced even on table owner) |
| **Date** | `2026-12-22` (UTC) |

---

## 1. Database Roles (All `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOBYPASSRLS`)

| Role | Purpose | Schema Privileges | Runtime Usage |
|---|---|---|---|
| `ally_migrator` | DDL owner ONLY (`CREATE`, `ALTER`, migrations, seed CLI) | `CREATE, USAGE` on `public` | CI/CD migrations & local synthetic seed only — **never runtime API/worker** |
| `ally_app_rw` | Ordinary runtime API role (tenant-scoped operations) | `USAGE` on `public` | `apps/api` (`TenantRepository`, `MembershipRepository`, `AuditRepository`, `/health/ready`) |
| `ally_auth_svc` | Narrow authentication & session service role | `USAGE` on `public` | `apps/api` (`AuthRepository` & `AuthGuard` ONLY) |
| `ally_worker` | Background outbox relay & session cleanup role | `USAGE` on `public` | `apps/api` worker runtime (`withWorkerTransaction`) |

---

## 2. Complete Table-to-RLS Classification & Trigger Inventory

| Table | Classification | `RLS` | `FORCE RLS` | Guard / Immutability Triggers | Runtime `DELETE`/`TRUNCATE` |
|---|---|---:|---:|---|---|
| `tenants` | Globally scoped, restricted | `t` | `t` | — | **Revoked** |
| `institution_org_units` | Tenant-scoped | `t` | `t` | Composite FK `(tenant_id, parent_unit_id)` | **Revoked** |
| `tenant_configs` | Tenant-scoped (versioned) | `t` | `t` | `CHECK (suppression_floor_k >= 5)` | **Revoked** |
| `users` | Globally scoped, restricted | `t` | `t` | — | **Revoked** |
| `auth_sessions` | Globally scoped, restricted | `t` | `t` | `chk_auth_sessions_active_role` (13 canonical roles) | **Revoked** |
| `tenant_memberships` | Globally scoped, restricted / tenant-managed | `t` | `t` | `UNIQUE NULLS NOT DISTINCT`, `chk_membership_scope`, **`trg_tenant_memberships_guard`** (blocks self-grant, self-escalation, ownership/tenant mutation, elevated role assignment by non-`OPS_SUPER_ADMIN`) | **Revoked** |
| `audit_events` | Append-only audit sink | `t` | `t` | `chk_audit_events_actor_role` (13 canonical roles), **`trg_audit_events_immutable`** (blocks `UPDATE`/`DELETE` even for superuser) | **Revoked** |
| `outbox_events` | Worker / transactional outbox | `t` | `t` | **`trg_outbox_events_immutable_payload`** (locks `id`, `tenant_id`, `event_type`, `aggregate_*`, `correlation_id`, `payload_json`, `occurred_at_utc`) | **Revoked** |
| `schema_migrations` | Internal DDL-only | `f` | `f` | DDL owner only (`ally_migrator`) | **Zero runtime grants** |

---

## 3. Exact Grant Matrix (`information_schema.role_table_grants`)

Verified live against PostgreSQL 16.16:

| Table | `ally_app_rw` | `ally_auth_svc` | `ally_worker` |
|---|---|---|---|
| `tenants` | `INSERT, SELECT, UPDATE` | `SELECT` | — *(denied)* |
| `institution_org_units` | `INSERT, SELECT, UPDATE` | — *(denied)* | — *(denied)* |
| `tenant_configs` | `INSERT, SELECT, UPDATE` | — *(denied)* | — *(denied)* |
| `users` | `INSERT, SELECT, UPDATE` | `SELECT, UPDATE` | — *(denied)* |
| `auth_sessions` | `INSERT, SELECT, UPDATE` | `INSERT, SELECT, UPDATE` | `SELECT, UPDATE` |
| `tenant_memberships` | `INSERT, SELECT, UPDATE` | `SELECT` | — *(denied)* |
| `audit_events` | `INSERT, SELECT` *(no `UPDATE`!)* | `INSERT` | `INSERT` |
| `outbox_events` | `INSERT, SELECT` *(no `UPDATE`!)* | — *(denied)* | `INSERT, SELECT, UPDATE` *(payload locked by trigger)* |
| `schema_migrations` | — *(denied)* | — *(denied)* | — *(denied)* |

---

## 4. Row-Level Security Policy Summary (Fail-Closed Default)

Every policy evaluates `NULLIF(current_setting('app.current_tenant_id', true), '')::uuid` (or `current_user_id`), returning `FALSE` (`0` rows) when context is missing or empty.

| Table | `SELECT` | `INSERT` | `UPDATE` |
|---|---|---|---|
| `tenants` | Active tenant `id`, `ally_auth_svc`, or `OPS_*` / `QA_AUDITOR` / `SYSTEM_WORKER` | `OPS_SUPER_ADMIN`, `OPS_ONBOARDING`, `SYSTEM_WORKER` | Same as `INSERT` |
| `institution_org_units` | `tenant_id = current_tenant_id` | `tenant_id = current_tenant_id` AND (`UNI_PROG_ADMIN`, `OPS_ONBOARDING`, `OPS_SUPER_ADMIN`, `SYSTEM_WORKER`) | Same as `INSERT` |
| `tenant_configs` | `tenant_id = current_tenant_id` | `tenant_id = current_tenant_id` AND (`UNI_PROG_ADMIN`, `OPS_ONBOARDING`, `OPS_SUPER_ADMIN`, `SYSTEM_WORKER`) | Same as `INSERT` |
| `users` | Self `id`, `ally_auth_svc`, or `OPS_SUPER_ADMIN` / `OPS_ONBOARDING` / `OPS_SUPPORT` / `QA_AUDITOR` / `SYSTEM_WORKER` | `OPS_SUPER_ADMIN`, `OPS_ONBOARDING`, `SYSTEM_WORKER` | `ally_auth_svc`, self `id`, or `OPS_SUPER_ADMIN` / `OPS_SUPPORT` / `SYSTEM_WORKER` |
| `auth_sessions` | Self `user_id`, `ally_auth_svc`, or `OPS_SUPER_ADMIN` / `SYSTEM_WORKER` | `ally_auth_svc` or `SYSTEM_WORKER` | `ally_auth_svc`, `ally_worker`, self `user_id`, or `OPS_SUPER_ADMIN` / `SYSTEM_WORKER` |
| `tenant_memberships` | Self `user_id`, `ally_auth_svc`, tenant-scoped `UNI_PROG_ADMIN`, or `OPS_SUPER_ADMIN` / `OPS_ONBOARDING` / `OPS_SUPPORT` / `QA_AUDITOR` / `SYSTEM_WORKER` | `OPS_SUPER_ADMIN` / `OPS_ONBOARDING` / `SYSTEM_WORKER`, OR tenant-scoped `UNI_PROG_ADMIN` for `STUDENT`/`UNI_FINANCE_OBSERVER`/`UNI_PROG_ADMIN` *(+ trigger SoD)* | Same as `INSERT` *(+ trigger SoD)* |
| `audit_events` | **Strictly `QA_AUDITOR` or `OPS_SUPER_ADMIN`** *(zero student/uni/ops-support reads)* | `tenant_id IS NULL` restricted to auth/worker/ops/qa/system; non-null requires `tenant_id = current_tenant_id` & non-empty role | **None** (denied) |
| `outbox_events` | `ally_worker`, `SYSTEM_WORKER`, or tenant-scoped `OPS_SUPER_ADMIN` / `QA_AUDITOR` | Non-null `tenant_id = current_tenant_id` & non-empty role, or auth/worker/ops/system | Strictly `ally_worker` or `SYSTEM_WORKER` *(+ payload trigger)* |
