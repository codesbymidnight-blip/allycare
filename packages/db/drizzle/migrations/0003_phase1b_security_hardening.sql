-- AP Care Phase 1b Migration 0003 — Security Hardening, Complete FORCE RLS,
-- Anti-Privilege-Escalation Guard, Outbox Immutability & Role-Segmented Grants.
-- Run strictly as `ally_migrator` (DDL owner). Zero BYPASSRLS / SUPERUSER roles.

-- Ensure least-privilege roles exist even when applied to pre-existing DBs.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ally_auth_svc') THEN
    CREATE ROLE ally_auth_svc WITH NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ally_worker') THEN
    CREATE ROLE ally_worker WITH NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;

-- 1. Schema Integrity Hardening (F-10)
-- Prevent duplicate global (tenant_id IS NULL) memberships in PostgreSQL 15+.
ALTER TABLE tenant_memberships DROP CONSTRAINT IF EXISTS uq_memberships_user_tenant_role;
ALTER TABLE tenant_memberships
  ADD CONSTRAINT uq_memberships_user_tenant_role
  UNIQUE NULLS NOT DISTINCT (user_id, tenant_id, role_code);

ALTER TABLE auth_sessions DROP CONSTRAINT IF EXISTS chk_auth_sessions_active_role;
ALTER TABLE auth_sessions
  ADD CONSTRAINT chk_auth_sessions_active_role CHECK (active_role IN (
    'STUDENT',
    'LAB_RECEPTION',
    'LAB_SCIENTIST_MLS',
    'LAB_DIRECTOR_AUTH',
    'UNI_PROG_ADMIN',
    'UNI_FINANCE_OBSERVER',
    'UNI_CLINICAL_AUTH_VIEWER',
    'OPS_SUPPORT',
    'OPS_ONBOARDING',
    'OPS_FINANCE',
    'OPS_SUPER_ADMIN',
    'QA_AUDITOR',
    'SYSTEM_WORKER'
  ));

ALTER TABLE audit_events DROP CONSTRAINT IF EXISTS chk_audit_events_actor_role;
ALTER TABLE audit_events
  ADD CONSTRAINT chk_audit_events_actor_role CHECK (actor_role IN (
    'STUDENT',
    'LAB_RECEPTION',
    'LAB_SCIENTIST_MLS',
    'LAB_DIRECTOR_AUTH',
    'UNI_PROG_ADMIN',
    'UNI_FINANCE_OBSERVER',
    'UNI_CLINICAL_AUTH_VIEWER',
    'OPS_SUPPORT',
    'OPS_ONBOARDING',
    'OPS_FINANCE',
    'OPS_SUPER_ADMIN',
    'QA_AUDITOR',
    'SYSTEM_WORKER'
  ));

-- 2. Anti-Privilege-Escalation Guard Trigger on tenant_memberships (P0 / F-02)
CREATE OR REPLACE FUNCTION fn_guard_tenant_memberships() RETURNS trigger AS $$
DECLARE
  v_actor_id UUID := NULLIF(current_setting('app.current_user_id', true), '')::uuid;
  v_actor_role TEXT := COALESCE(current_setting('app.current_role', true), '');
  v_tenant_id UUID := NULLIF(current_setting('app.current_tenant_id', true), '')::uuid;
BEGIN
  IF v_actor_role NOT IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'UNI_PROG_ADMIN', 'SYSTEM_WORKER') THEN
    RAISE EXCEPTION 'PRIVILEGE_ESCALATION_FORBIDDEN: role % cannot modify tenant_memberships', v_actor_role
      USING ERRCODE = '42501';
  END IF;

  -- Block self-grant and self-escalation (Separation of Duties, SEC-006 / FR-009).
  IF v_actor_id IS NOT NULL AND NEW.user_id = v_actor_id THEN
    IF TG_OP = 'INSERT' THEN
      RAISE EXCEPTION 'PRIVILEGE_ESCALATION_FORBIDDEN: users cannot grant memberships to themselves'
        USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'UPDATE' AND (
      NEW.role_code IS DISTINCT FROM OLD.role_code
      OR (NEW.status = 'active' AND OLD.status <> 'active')
    ) THEN
      RAISE EXCEPTION 'PRIVILEGE_ESCALATION_FORBIDDEN: users cannot escalate or self-reactivate their own membership'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Prevent reassigning ownership/tenant binding of an existing membership row.
  IF TG_OP = 'UPDATE' AND (
    NEW.user_id IS DISTINCT FROM OLD.user_id
    OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
  ) THEN
    RAISE EXCEPTION 'PRIVILEGE_ESCALATION_FORBIDDEN: membership user_id and tenant_id are immutable'
      USING ERRCODE = '42501';
  END IF;

  -- Elevated privileged roles require OPS_SUPER_ADMIN or SYSTEM_WORKER.
  IF NEW.role_code IN ('OPS_SUPER_ADMIN', 'UNI_CLINICAL_AUTH_VIEWER', 'QA_AUDITOR', 'LAB_DIRECTOR_AUTH', 'SYSTEM_WORKER')
     AND v_actor_role NOT IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER') THEN
    RAISE EXCEPTION 'PRIVILEGE_ESCALATION_FORBIDDEN: role % cannot assign %', v_actor_role, NEW.role_code
      USING ERRCODE = '42501';
  END IF;

  -- UNI_PROG_ADMIN is strictly limited to own active tenant and non-clinical institutional roles.
  IF v_actor_role = 'UNI_PROG_ADMIN' THEN
    IF v_tenant_id IS NULL OR NEW.tenant_id IS DISTINCT FROM v_tenant_id THEN
      RAISE EXCEPTION 'PRIVILEGE_ESCALATION_FORBIDDEN: UNI_PROG_ADMIN cannot modify memberships outside active tenant'
        USING ERRCODE = '42501';
    END IF;
    IF NEW.role_code NOT IN ('STUDENT', 'UNI_FINANCE_OBSERVER', 'UNI_PROG_ADMIN') THEN
      RAISE EXCEPTION 'PRIVILEGE_ESCALATION_FORBIDDEN: UNI_PROG_ADMIN cannot assign role %', NEW.role_code
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_tenant_memberships_guard ON tenant_memberships;
CREATE TRIGGER trg_tenant_memberships_guard
  BEFORE INSERT OR UPDATE ON tenant_memberships
  FOR EACH ROW EXECUTE FUNCTION fn_guard_tenant_memberships();

-- 3. Immutable Outbox Payload Guard Trigger (F-05)
CREATE OR REPLACE FUNCTION fn_guard_outbox_payload_immutable() RETURNS trigger AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
     OR NEW.event_type IS DISTINCT FROM OLD.event_type
     OR NEW.aggregate_type IS DISTINCT FROM OLD.aggregate_type
     OR NEW.aggregate_id IS DISTINCT FROM OLD.aggregate_id
     OR NEW.correlation_id IS DISTINCT FROM OLD.correlation_id
     OR NEW.payload_json IS DISTINCT FROM OLD.payload_json
     OR NEW.occurred_at_utc IS DISTINCT FROM OLD.occurred_at_utc THEN
    RAISE EXCEPTION 'IMMUTABLE_RECORD: outbox_events identity and payload columns cannot be modified';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_outbox_events_immutable_payload ON outbox_events;
CREATE TRIGGER trg_outbox_events_immutable_payload
  BEFORE UPDATE ON outbox_events
  FOR EACH ROW EXECUTE FUNCTION fn_guard_outbox_payload_immutable();

-- 4. Complete FORCE ROW LEVEL SECURITY Across ALL 8 Operational Tables (P0 / F-02, F-03, F-04)
-- Table classification:
--   Tenant-scoped      : institution_org_units, tenant_configs
--   Global-restricted  : tenants, users, auth_sessions, tenant_memberships
--   Audit (append-only): audit_events
--   Worker / Outbox    : outbox_events
--   Internal DDL-only  : schema_migrations (zero runtime role grants)

-- 4a. tenants (global root, restricted read + ops-only writes)
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenants_select ON tenants;
DROP POLICY IF EXISTS tenants_insert ON tenants;
DROP POLICY IF EXISTS tenants_update ON tenants;
CREATE POLICY tenants_select ON tenants FOR SELECT
  USING (
    id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    OR current_user = 'ally_auth_svc'
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'OPS_FINANCE', 'QA_AUDITOR', 'SYSTEM_WORKER')
  );
CREATE POLICY tenants_insert ON tenants FOR INSERT
  WITH CHECK (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );
CREATE POLICY tenants_update ON tenants FOR UPDATE
  USING (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );

-- 4b. institution_org_units (strict tenant-scoped)
ALTER TABLE institution_org_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE institution_org_units FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS org_units_tenant_isolation ON institution_org_units;
DROP POLICY IF EXISTS org_units_select ON institution_org_units;
DROP POLICY IF EXISTS org_units_insert ON institution_org_units;
DROP POLICY IF EXISTS org_units_update ON institution_org_units;
CREATE POLICY org_units_select ON institution_org_units FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );
CREATE POLICY org_units_insert ON institution_org_units FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );
CREATE POLICY org_units_update ON institution_org_units FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );

-- 4c. tenant_configs (strict tenant-scoped)
ALTER TABLE tenant_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_configs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_configs_tenant_isolation ON tenant_configs;
DROP POLICY IF EXISTS tenant_configs_select ON tenant_configs;
DROP POLICY IF EXISTS tenant_configs_insert ON tenant_configs;
DROP POLICY IF EXISTS tenant_configs_update ON tenant_configs;
CREATE POLICY tenant_configs_select ON tenant_configs FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );
CREATE POLICY tenant_configs_insert ON tenant_configs FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );
CREATE POLICY tenant_configs_update ON tenant_configs FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );

-- 4d. users (global-restricted identity table)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS users_select ON users;
DROP POLICY IF EXISTS users_insert ON users;
DROP POLICY IF EXISTS users_update ON users;
CREATE POLICY users_select ON users FOR SELECT
  USING (
    id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    OR current_user = 'ally_auth_svc'
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'QA_AUDITOR', 'SYSTEM_WORKER')
  );
CREATE POLICY users_insert ON users FOR INSERT
  WITH CHECK (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );
CREATE POLICY users_update ON users FOR UPDATE
  USING (
    current_user = 'ally_auth_svc'
    OR id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_SUPPORT', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    current_user = 'ally_auth_svc'
    OR id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_SUPPORT', 'SYSTEM_WORKER')
  );

-- 4e. auth_sessions (global-restricted session table)
ALTER TABLE auth_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_sessions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS auth_sessions_select ON auth_sessions;
DROP POLICY IF EXISTS auth_sessions_insert ON auth_sessions;
DROP POLICY IF EXISTS auth_sessions_update ON auth_sessions;
CREATE POLICY auth_sessions_select ON auth_sessions FOR SELECT
  USING (
    user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    OR current_user = 'ally_auth_svc'
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );
CREATE POLICY auth_sessions_insert ON auth_sessions FOR INSERT
  WITH CHECK (
    current_user = 'ally_auth_svc'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
  );
CREATE POLICY auth_sessions_update ON auth_sessions FOR UPDATE
  USING (
    current_user IN ('ally_auth_svc', 'ally_worker')
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    current_user IN ('ally_auth_svc', 'ally_worker')
    OR user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );

-- 4f. tenant_memberships (split command-level policies — NO student peer read or self-escalation!)
ALTER TABLE tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_memberships FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS memberships_isolation ON tenant_memberships;
DROP POLICY IF EXISTS memberships_select ON tenant_memberships;
DROP POLICY IF EXISTS memberships_insert ON tenant_memberships;
DROP POLICY IF EXISTS memberships_update ON tenant_memberships;
CREATE POLICY memberships_select ON tenant_memberships FOR SELECT
  USING (
    user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    OR current_user = 'ally_auth_svc'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) = 'UNI_PROG_ADMIN'
    )
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'QA_AUDITOR', 'SYSTEM_WORKER')
  );
CREATE POLICY memberships_insert ON tenant_memberships FOR INSERT
  WITH CHECK (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) = 'UNI_PROG_ADMIN'
      AND role_code IN ('STUDENT', 'UNI_FINANCE_OBSERVER', 'UNI_PROG_ADMIN')
    )
  );
CREATE POLICY memberships_update ON tenant_memberships FOR UPDATE
  USING (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) = 'UNI_PROG_ADMIN'
      AND role_code IN ('STUDENT', 'UNI_FINANCE_OBSERVER', 'UNI_PROG_ADMIN')
    )
  )
  WITH CHECK (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) = 'UNI_PROG_ADMIN'
      AND role_code IN ('STUDENT', 'UNI_FINANCE_OBSERVER', 'UNI_PROG_ADMIN')
    )
  );

-- 4g. audit_events (append-only; READ strictly restricted to QA_AUDITOR & OPS_SUPER_ADMIN per SEC-006)
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS audit_events_select ON audit_events;
DROP POLICY IF EXISTS audit_events_insert ON audit_events;
CREATE POLICY audit_events_select ON audit_events FOR SELECT
  USING (
    current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN')
  );
CREATE POLICY audit_events_insert ON audit_events FOR INSERT
  WITH CHECK (
    (
      tenant_id IS NULL
      AND (
        current_user IN ('ally_auth_svc', 'ally_worker')
        OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'OPS_FINANCE', 'QA_AUDITOR', 'SYSTEM_WORKER')
      )
    )
    OR (
      tenant_id IS NOT NULL
      AND tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND COALESCE(current_setting('app.current_role', true), '') <> ''
    )
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );

-- 4h. outbox_events (strictly worker-only UPDATE; tenant/ops/qa read; payload immutable via trigger)
ALTER TABLE outbox_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE outbox_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS outbox_events_isolation ON outbox_events;
DROP POLICY IF EXISTS outbox_events_select ON outbox_events;
DROP POLICY IF EXISTS outbox_events_insert ON outbox_events;
DROP POLICY IF EXISTS outbox_events_update ON outbox_events;
CREATE POLICY outbox_events_select ON outbox_events FOR SELECT
  USING (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'QA_AUDITOR')
    )
  );
CREATE POLICY outbox_events_insert ON outbox_events FOR INSERT
  WITH CHECK (
    (
      tenant_id IS NOT NULL
      AND tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND COALESCE(current_setting('app.current_role', true), '') <> ''
    )
    OR current_user IN ('ally_auth_svc', 'ally_worker')
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );
CREATE POLICY outbox_events_update ON outbox_events FOR UPDATE
  USING (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
  )
  WITH CHECK (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
  );

-- 5. Strict Role-Segmented Least-Privilege Grants
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, ally_app_rw, ally_auth_svc, ally_worker;

-- Ordinary runtime API role (`ally_app_rw`): NO DELETE, NO TRUNCATE, NO audit/outbox UPDATE, NO schema_migrations.
GRANT SELECT, INSERT, UPDATE ON tenants, institution_org_units, tenant_configs, users, tenant_memberships, auth_sessions TO ally_app_rw;
GRANT SELECT, INSERT ON audit_events, outbox_events TO ally_app_rw;

-- Auth/session service role (`ally_auth_svc`): strictly scoped identity/session operations ONLY.
GRANT SELECT, UPDATE ON users TO ally_auth_svc;
GRANT SELECT, INSERT, UPDATE ON auth_sessions TO ally_auth_svc;
GRANT SELECT ON tenants, tenant_memberships TO ally_auth_svc;
GRANT INSERT ON audit_events TO ally_auth_svc;

-- Background worker role (`ally_worker`): outbox relay + session expiry cleanup + audit append ONLY.
GRANT SELECT, INSERT, UPDATE ON outbox_events TO ally_worker;
GRANT SELECT, UPDATE ON auth_sessions TO ally_worker;
GRANT INSERT ON audit_events TO ally_worker;
