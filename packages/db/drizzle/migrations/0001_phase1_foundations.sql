-- AP Care Phase 1 Migration 0001 — Foundations (M01, M02, M12)
-- Run strictly as `ally_migrator` (DDL owner). Runtime `ally_app_rw` never runs DDL.

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at_utc TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- M02: Tenants (Institution root)
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  institution_type TEXT NOT NULL CHECK (institution_type IN ('university', 'polytechnic', 'college_of_education', 'other_tertiary')),
  status TEXT NOT NULL DEFAULT 'onboarding' CHECK (status IN ('onboarding', 'active', 'suspended', 'archived')),
  display_timezone TEXT NOT NULL DEFAULT 'Africa/Lagos',
  is_synthetic BOOLEAN NOT NULL DEFAULT false,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  archived_at_utc TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS institution_org_units (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  parent_unit_id UUID,
  unit_type TEXT NOT NULL CHECK (unit_type IN ('campus', 'faculty', 'department', 'academic_session', 'cohort')),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_org_units_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_org_units_tenant_code UNIQUE (tenant_id, code),
  CONSTRAINT fk_org_units_parent FOREIGN KEY (tenant_id, parent_unit_id)
    REFERENCES institution_org_units(tenant_id, id)
);

CREATE TABLE IF NOT EXISTS tenant_configs (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  version_number INT NOT NULL CHECK (version_number >= 1),
  suppression_floor_k INT NOT NULL DEFAULT 5 CHECK (suppression_floor_k >= 5),
  allow_complementary_suppression BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'superseded')),
  created_by_user_id UUID,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_tenant_configs_tenant_version UNIQUE (tenant_id, version_number)
);

-- M01: Users, Auth Sessions, Tenant Memberships
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email_normalized TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'locked', 'suspended')),
  mfa_enabled BOOLEAN NOT NULL DEFAULT false,
  mfa_secret_ref TEXT,
  failed_login_attempts INT NOT NULL DEFAULT 0 CHECK (failed_login_attempts >= 0),
  locked_until_utc TIMESTAMPTZ,
  is_synthetic BOOLEAN NOT NULL DEFAULT false,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tenant_memberships (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  tenant_id UUID REFERENCES tenants(id),
  provider_lab_id UUID,
  role_code TEXT NOT NULL CHECK (role_code IN (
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
  )),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'suspended')),
  granted_by_user_id UUID REFERENCES users(id),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at_utc TIMESTAMPTZ,
  CONSTRAINT uq_memberships_user_tenant_role UNIQUE (user_id, tenant_id, role_code),
  CONSTRAINT chk_membership_scope CHECK (
    (role_code IN ('OPS_SUPPORT', 'OPS_ONBOARDING', 'OPS_FINANCE', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER'))
    OR (role_code LIKE 'LAB_%' AND provider_lab_id IS NOT NULL)
    OR (tenant_id IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  active_membership_id UUID REFERENCES tenant_memberships(id),
  active_tenant_id UUID REFERENCES tenants(id),
  active_role TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  mfa_verified_at_utc TIMESTAMPTZ,
  last_seen_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at_utc TIMESTAMPTZ NOT NULL,
  revoked_at_utc TIMESTAMPTZ,
  revoke_reason TEXT,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- M12: Immutable Append-Only Audit Events & Transactional Outbox
CREATE TABLE IF NOT EXISTS audit_events (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  actor_user_id UUID,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  prior_state TEXT,
  new_state TEXT,
  reason_code TEXT,
  policy_version TEXT,
  correlation_id UUID NOT NULL,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  recorded_at_utc TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS outbox_events (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  event_type TEXT NOT NULL,
  aggregate_type TEXT NOT NULL,
  aggregate_id UUID NOT NULL,
  correlation_id UUID NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'failed', 'dead_letter')),
  attempt_count INT NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  next_retry_at_utc TIMESTAMPTZ,
  published_at_utc TIMESTAMPTZ,
  occurred_at_utc TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Query-pattern indexes
CREATE INDEX IF NOT EXISTS idx_org_units_tenant_parent ON institution_org_units(tenant_id, parent_unit_id);
CREATE INDEX IF NOT EXISTS idx_memberships_user_status ON tenant_memberships(user_id, status);
CREATE INDEX IF NOT EXISTS idx_memberships_tenant_role ON tenant_memberships(tenant_id, role_code) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_sessions_user_active ON auth_sessions(user_id) WHERE revoked_at_utc IS NULL;
CREATE INDEX IF NOT EXISTS idx_audit_tenant_recorded ON audit_events(tenant_id, recorded_at_utc DESC);
CREATE INDEX IF NOT EXISTS idx_audit_correlation ON audit_events(correlation_id);
CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox_events(status, next_retry_at_utc, occurred_at_utc) WHERE status = 'pending';

-- Append-only immutability trigger (blocks UPDATE and DELETE on audit_events forever)
CREATE OR REPLACE FUNCTION fn_reject_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'IMMUTABLE_RECORD: % is append-only (attempted %)', TG_TABLE_NAME, TG_OP;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_events_immutable ON audit_events;
CREATE TRIGGER trg_audit_events_immutable
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION fn_reject_mutation();
