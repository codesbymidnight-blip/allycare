-- AP Care Phase 1 Migration 0002 — FORCE ROW LEVEL SECURITY & Least-Privilege Grants
-- Fail-closed default: unset `app.current_tenant_id` returns ZERO rows!

ALTER TABLE institution_org_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE institution_org_units FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS org_units_tenant_isolation ON institution_org_units;
CREATE POLICY org_units_tenant_isolation ON institution_org_units
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );

ALTER TABLE tenant_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_configs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_configs_tenant_isolation ON tenant_configs;
CREATE POLICY tenant_configs_tenant_isolation ON tenant_configs
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
  );

ALTER TABLE tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_memberships FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS memberships_isolation ON tenant_memberships;
CREATE POLICY memberships_isolation ON tenant_memberships
  USING (
    user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    OR tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );

ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS audit_events_select ON audit_events;
CREATE POLICY audit_events_select ON audit_events FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    OR current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN')
  );
DROP POLICY IF EXISTS audit_events_insert ON audit_events;
CREATE POLICY audit_events_insert ON audit_events FOR INSERT
  WITH CHECK (
    tenant_id IS NULL
    OR tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );

ALTER TABLE outbox_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE outbox_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS outbox_events_isolation ON outbox_events;
CREATE POLICY outbox_events_isolation ON outbox_events
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
  )
  WITH CHECK (
    tenant_id IS NULL
    OR tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
  );

-- Explicit least-privilege grants to runtime role `ally_app_rw` (NOBYPASSRLS)
GRANT SELECT, INSERT, UPDATE ON tenants, institution_org_units, tenant_configs, users, tenant_memberships, auth_sessions, outbox_events TO ally_app_rw;
-- Strictly append-only on audit_events: NO UPDATE, NO DELETE!
GRANT SELECT, INSERT ON audit_events TO ally_app_rw;
REVOKE UPDATE, DELETE, TRUNCATE ON audit_events FROM ally_app_rw;
REVOKE DELETE, TRUNCATE ON tenants, institution_org_units, tenant_configs, users, tenant_memberships, auth_sessions, outbox_events FROM ally_app_rw;
