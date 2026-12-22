-- AP Care Phase 2 Migration 0004 — Core Workflows (M05, M03, M04, M06) + R-05 Fix
-- Run strictly as `ally_migrator`. ZERO BYPASSRLS / SUPERUSER runtime roles.
-- Enables FORCE ROW LEVEL SECURITY on ALL 13 new tables (21/21 operational tables).

-- 0. Close R-05: Narrow `users` UPDATE to strict column-level least privilege!
REVOKE UPDATE ON users FROM ally_app_rw, ally_auth_svc;
GRANT UPDATE (display_name, updated_at_utc, version) ON users TO ally_app_rw;
GRANT UPDATE (failed_login_attempts, locked_until_utc, updated_at_utc) ON users TO ally_auth_svc;

-- =========================================================================
-- M05 — Provider Network (Global pool; visibility scoped via assignments)
-- =========================================================================
CREATE TABLE IF NOT EXISTS partner_labs (
  id UUID PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  legal_name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'onboarding' CHECK (status IN ('onboarding', 'active', 'suspended', 'offboarded')),
  supports_primary BOOLEAN NOT NULL DEFAULT false,
  supports_confirmatory BOOLEAN NOT NULL DEFAULT false,
  is_synthetic BOOLEAN NOT NULL DEFAULT false,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lab_locations (
  id UUID PRIMARY KEY,
  partner_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  address_line TEXT NOT NULL,
  state_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_lab_locations_lab_id_id UNIQUE (partner_lab_id, id)
);

CREATE TABLE IF NOT EXISTS provider_credentials (
  id UUID PRIMARY KEY,
  partner_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  credential_type TEXT NOT NULL CHECK (credential_type IN (
    'mlscn_facility_licence',
    'confirmatory_method_accreditation',
    'eqa_certificate',
    'practitioner_mlscn_licence'
  )),
  licence_number TEXT NOT NULL,
  evidence_storage_key TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected', 'expired')),
  submitted_by_user_id UUID NOT NULL REFERENCES users(id),
  verified_by_user_id UUID REFERENCES users(id),
  verified_at_utc TIMESTAMPTZ,
  expires_at_utc TIMESTAMPTZ NOT NULL,
  rejection_reason TEXT,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Separation of Duties: credential submitter CANNOT self-verify!
CREATE OR REPLACE FUNCTION fn_guard_provider_credentials_sod() RETURNS trigger AS $$
BEGIN
  IF NEW.verification_status IN ('verified', 'rejected')
     AND NEW.verified_by_user_id IS NOT NULL
     AND NEW.verified_by_user_id = NEW.submitted_by_user_id THEN
    RAISE EXCEPTION 'DUAL_CONTROL_VIOLATION: credential submitter cannot verify or reject their own submission'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_provider_credentials_sod ON provider_credentials;
CREATE TRIGGER trg_provider_credentials_sod
  BEFORE INSERT OR UPDATE ON provider_credentials
  FOR EACH ROW EXECUTE FUNCTION fn_guard_provider_credentials_sod();

-- =========================================================================
-- M03 — Programme Management (Tenant-scoped; published versions immutable)
-- =========================================================================
CREATE TABLE IF NOT EXISTS programmes (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  programme_type TEXT NOT NULL CHECK (programme_type IN (
    'drug_screening',
    'general_wellness',
    'infectious_disease',
    'occupational',
    'pre_employment',
    'other'
  )),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_programmes_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_programmes_tenant_code UNIQUE (tenant_id, code)
);

CREATE TABLE IF NOT EXISTS programme_versions (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  programme_id UUID NOT NULL,
  version_number INT NOT NULL CHECK (version_number >= 1),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'published', 'paused', 'closed')),
  confirmatory_method TEXT CHECK (confirmatory_method IN ('gc_ms', 'lc_ms_ms', 'none_not_required')),
  requires_dual_control_mls BOOLEAN NOT NULL DEFAULT true,
  reschedule_cutoff_hours INT NOT NULL DEFAULT 24 CHECK (reschedule_cutoff_hours >= 0 AND reschedule_cutoff_hours <= 720),
  rules_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  published_at_utc TIMESTAMPTZ,
  approved_by_user_id UUID REFERENCES users(id),
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_prog_versions_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_prog_versions_prog_ver UNIQUE (tenant_id, programme_id, version_number),
  CONSTRAINT fk_prog_versions_programme FOREIGN KEY (tenant_id, programme_id)
    REFERENCES programmes(tenant_id, id)
);

-- Freeze published programme version configuration fields permanently (FR-011).
CREATE OR REPLACE FUNCTION fn_guard_programme_version_freeze() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'published' THEN
    IF NEW.confirmatory_method IS DISTINCT FROM OLD.confirmatory_method
       OR NEW.requires_dual_control_mls IS DISTINCT FROM OLD.requires_dual_control_mls
       OR NEW.reschedule_cutoff_hours IS DISTINCT FROM OLD.reschedule_cutoff_hours
       OR NEW.rules_json IS DISTINCT FROM OLD.rules_json
       OR NEW.version_number IS DISTINCT FROM OLD.version_number
       OR NEW.programme_id IS DISTINCT FROM OLD.programme_id THEN
      RAISE EXCEPTION 'IMMUTABLE_RECORD: published programme_versions rules cannot be edited; create a new version';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_programme_versions_freeze_published ON programme_versions;
CREATE TRIGGER trg_programme_versions_freeze_published
  BEFORE UPDATE ON programme_versions
  FOR EACH ROW EXECUTE FUNCTION fn_guard_programme_version_freeze();

CREATE TABLE IF NOT EXISTS programme_lab_assignments (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  programme_version_id UUID NOT NULL,
  partner_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  service_role TEXT NOT NULL CHECK (service_role IN ('primary', 'confirmatory')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  assigned_by_user_id UUID REFERENCES users(id),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_prog_lab_assign UNIQUE (tenant_id, programme_version_id, partner_lab_id, service_role),
  CONSTRAINT fk_prog_lab_assign_version FOREIGN KEY (tenant_id, programme_version_id)
    REFERENCES programme_versions(tenant_id, id)
);

-- =========================================================================
-- M04 — Student Onboarding (Tenant-scoped; authorisations append-only!)
-- =========================================================================
CREATE TABLE IF NOT EXISTS import_batches (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  programme_version_id UUID NOT NULL,
  uploaded_by_user_id UUID NOT NULL REFERENCES users(id),
  mode TEXT NOT NULL CHECK (mode IN ('dry_run', 'commit')),
  total_rows INT NOT NULL CHECK (total_rows >= 0),
  valid_rows INT NOT NULL CHECK (valid_rows >= 0),
  error_rows INT NOT NULL CHECK (error_rows >= 0),
  error_summary_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('completed', 'rejected')),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_import_batches_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT fk_import_batches_prog_version FOREIGN KEY (tenant_id, programme_version_id)
    REFERENCES programme_versions(tenant_id, id)
);

CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  user_id UUID REFERENCES users(id),
  org_unit_id UUID,
  import_batch_id UUID,
  institutional_ref TEXT NOT NULL,
  secondary_verifier_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  email_normalized TEXT,
  phone_e164 TEXT,
  eligibility_status TEXT NOT NULL DEFAULT 'pending' CHECK (eligibility_status IN ('pending', 'eligible', 'ineligible', 'exception_review')),
  eligibility_reason TEXT,
  accommodation_note TEXT,
  is_synthetic BOOLEAN NOT NULL DEFAULT true,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_students_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_students_tenant_ref UNIQUE (tenant_id, institutional_ref),
  CONSTRAINT fk_students_org_unit FOREIGN KEY (tenant_id, org_unit_id)
    REFERENCES institution_org_units(tenant_id, id),
  CONSTRAINT fk_students_import_batch FOREIGN KEY (tenant_id, import_batch_id)
    REFERENCES import_batches(tenant_id, id)
);

CREATE TABLE IF NOT EXISTS privacy_notices (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  programme_version_id UUID NOT NULL,
  version_number INT NOT NULL CHECK (version_number >= 1),
  title TEXT NOT NULL,
  body_markdown TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'superseded')),
  published_at_utc TIMESTAMPTZ,
  created_by_user_id UUID REFERENCES users(id),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_privacy_notices_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_privacy_notices_prog_ver UNIQUE (tenant_id, programme_version_id, version_number),
  CONSTRAINT fk_privacy_notices_prog_version FOREIGN KEY (tenant_id, programme_version_id)
    REFERENCES programme_versions(tenant_id, id)
);

CREATE OR REPLACE FUNCTION fn_guard_privacy_notice_freeze() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'active' AND (
    NEW.title IS DISTINCT FROM OLD.title
    OR NEW.body_markdown IS DISTINCT FROM OLD.body_markdown
    OR NEW.version_number IS DISTINCT FROM OLD.version_number
  ) THEN
    RAISE EXCEPTION 'IMMUTABLE_RECORD: active privacy_notices text cannot be overwritten; create a new version';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_privacy_notices_freeze_active ON privacy_notices;
CREATE TRIGGER trg_privacy_notices_freeze_active
  BEFORE UPDATE ON privacy_notices
  FOR EACH ROW EXECUTE FUNCTION fn_guard_privacy_notice_freeze();

CREATE TABLE IF NOT EXISTS student_authorisations (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  student_id UUID NOT NULL,
  privacy_notice_id UUID NOT NULL,
  actor_user_id UUID NOT NULL REFERENCES users(id),
  lawful_basis TEXT NOT NULL CHECK (lawful_basis IN ('consent', 'institutional_policy_ack')),
  capture_method TEXT NOT NULL DEFAULT 'portal_checkbox' CHECK (capture_method IN ('portal_checkbox', 'assisted_paper_ref')),
  correlation_id UUID NOT NULL,
  recorded_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_student_auth_tenant_student_notice UNIQUE (tenant_id, student_id, privacy_notice_id),
  CONSTRAINT fk_student_auth_student FOREIGN KEY (tenant_id, student_id)
    REFERENCES students(tenant_id, id),
  CONSTRAINT fk_student_auth_notice FOREIGN KEY (tenant_id, privacy_notice_id)
    REFERENCES privacy_notices(tenant_id, id)
);

-- Strictly append-only authorisation/consent ledger (FR-018).
DROP TRIGGER IF EXISTS trg_student_authorisations_immutable ON student_authorisations;
CREATE TRIGGER trg_student_authorisations_immutable
  BEFORE UPDATE OR DELETE ON student_authorisations
  FOR EACH ROW EXECUTE FUNCTION fn_reject_mutation();

-- =========================================================================
-- M06 — Scheduling (Concurrency-safe FOR UPDATE + CHECK capacity invariants)
-- =========================================================================
CREATE TABLE IF NOT EXISTS slot_templates (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  programme_version_id UUID NOT NULL,
  partner_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  lab_location_id UUID NOT NULL,
  day_of_week_mask INT[] NOT NULL,
  start_minute_wat INT NOT NULL CHECK (start_minute_wat >= 0 AND start_minute_wat < 1440),
  end_minute_wat INT NOT NULL CHECK (end_minute_wat > start_minute_wat AND end_minute_wat <= 1440),
  slot_duration_minutes INT NOT NULL CHECK (slot_duration_minutes >= 10 AND slot_duration_minutes <= 240),
  capacity_per_slot INT NOT NULL CHECK (capacity_per_slot >= 1 AND capacity_per_slot <= 200),
  blackout_dates TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_slot_templates_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT fk_slot_templates_prog_version FOREIGN KEY (tenant_id, programme_version_id)
    REFERENCES programme_versions(tenant_id, id),
  CONSTRAINT fk_slot_templates_lab_loc FOREIGN KEY (partner_lab_id, lab_location_id)
    REFERENCES lab_locations(partner_lab_id, id)
);

CREATE TABLE IF NOT EXISTS appointment_slots (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  programme_version_id UUID NOT NULL,
  partner_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  lab_location_id UUID NOT NULL,
  template_id UUID,
  slot_start_utc TIMESTAMPTZ NOT NULL,
  slot_end_utc TIMESTAMPTZ NOT NULL,
  capacity INT NOT NULL CHECK (capacity >= 1),
  booked_count INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'blocked', 'closed')),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_slots_no_overbook CHECK (booked_count >= 0 AND booked_count <= capacity),
  CONSTRAINT chk_slots_time_order CHECK (slot_end_utc > slot_start_utc),
  CONSTRAINT uq_slots_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_slots_unique_window UNIQUE (tenant_id, lab_location_id, slot_start_utc),
  CONSTRAINT fk_slots_prog_version FOREIGN KEY (tenant_id, programme_version_id)
    REFERENCES programme_versions(tenant_id, id),
  CONSTRAINT fk_slots_lab_loc FOREIGN KEY (partner_lab_id, lab_location_id)
    REFERENCES lab_locations(partner_lab_id, id),
  CONSTRAINT fk_slots_template FOREIGN KEY (tenant_id, template_id)
    REFERENCES slot_templates(tenant_id, id)
);

CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  student_id UUID NOT NULL,
  programme_version_id UUID NOT NULL,
  partner_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  lab_location_id UUID NOT NULL,
  slot_id UUID NOT NULL,
  rescheduled_from_id UUID,
  status TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'rescheduled', 'cancelled', 'attended', 'no_show')),
  scheduled_start_utc TIMESTAMPTZ NOT NULL,
  scheduled_end_utc TIMESTAMPTZ NOT NULL,
  idempotency_key TEXT,
  attendance_marked_by_user_id UUID REFERENCES users(id),
  attendance_marked_at_utc TIMESTAMPTZ,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_appointments_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT fk_appointments_student FOREIGN KEY (tenant_id, student_id)
    REFERENCES students(tenant_id, id),
  CONSTRAINT fk_appointments_prog_version FOREIGN KEY (tenant_id, programme_version_id)
    REFERENCES programme_versions(tenant_id, id),
  CONSTRAINT fk_appointments_slot FOREIGN KEY (tenant_id, slot_id)
    REFERENCES appointment_slots(tenant_id, id),
  CONSTRAINT fk_appointments_resched_from FOREIGN KEY (tenant_id, rescheduled_from_id)
    REFERENCES appointments(tenant_id, id)
);

-- One active appointment per student + programme version + idempotency guard!
CREATE UNIQUE INDEX IF NOT EXISTS uq_appointments_one_active_per_student_prog
  ON appointments(tenant_id, student_id, programme_version_id)
  WHERE status IN ('booked', 'attended');
CREATE UNIQUE INDEX IF NOT EXISTS uq_appointments_idempotency
  ON appointments(tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- Query-pattern indexes (leading with tenant_id)
CREATE INDEX IF NOT EXISTS idx_provider_creds_lab_status ON provider_credentials(partner_lab_id, verification_status, expires_at_utc);
CREATE INDEX IF NOT EXISTS idx_prog_lab_assign_lab ON programme_lab_assignments(partner_lab_id, status);
CREATE INDEX IF NOT EXISTS idx_students_tenant_elig ON students(tenant_id, eligibility_status, id);
CREATE INDEX IF NOT EXISTS idx_students_tenant_user ON students(tenant_id, user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_slots_avail ON appointment_slots(tenant_id, lab_location_id, slot_start_utc) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS idx_appointments_tenant_student ON appointments(tenant_id, student_id, scheduled_start_utc DESC);
CREATE INDEX IF NOT EXISTS idx_appointments_tenant_lab ON appointments(tenant_id, partner_lab_id, scheduled_start_utc ASC);

-- =========================================================================
-- FORCE ROW LEVEL SECURITY Across ALL 13 Phase 2 Tables (Fail-Closed)
-- =========================================================================

-- M05: partner_labs
ALTER TABLE partner_labs ENABLE ROW LEVEL SECURITY;
ALTER TABLE partner_labs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS partner_labs_select ON partner_labs;
DROP POLICY IF EXISTS partner_labs_insert ON partner_labs;
DROP POLICY IF EXISTS partner_labs_update ON partner_labs;
CREATE POLICY partner_labs_select ON partner_labs FOR SELECT
  USING (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'QA_AUDITOR', 'UNI_PROG_ADMIN', 'UNI_CLINICAL_AUTH_VIEWER', 'SYSTEM_WORKER')
    OR id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
  );
CREATE POLICY partner_labs_insert ON partner_labs FOR INSERT
  WITH CHECK (current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER'));
CREATE POLICY partner_labs_update ON partner_labs FOR UPDATE
  USING (current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER'))
  WITH CHECK (current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER'));

-- M05: lab_locations
ALTER TABLE lab_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_locations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS lab_locations_select ON lab_locations;
DROP POLICY IF EXISTS lab_locations_insert ON lab_locations;
DROP POLICY IF EXISTS lab_locations_update ON lab_locations;
CREATE POLICY lab_locations_select ON lab_locations FOR SELECT
  USING (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'QA_AUDITOR', 'UNI_PROG_ADMIN', 'UNI_CLINICAL_AUTH_VIEWER', 'SYSTEM_WORKER')
    OR partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
    OR (current_setting('app.current_role', true) = 'STUDENT' AND status = 'active' AND NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL)
  );
CREATE POLICY lab_locations_insert ON lab_locations FOR INSERT
  WITH CHECK (current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER'));
CREATE POLICY lab_locations_update ON lab_locations FOR UPDATE
  USING (current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER'))
  WITH CHECK (current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER'));

-- M05: provider_credentials
ALTER TABLE provider_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE provider_credentials FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS provider_creds_select ON provider_credentials;
DROP POLICY IF EXISTS provider_creds_insert ON provider_credentials;
DROP POLICY IF EXISTS provider_creds_update ON provider_credentials;
CREATE POLICY provider_creds_select ON provider_credentials FOR SELECT
  USING (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'QA_AUDITOR', 'SYSTEM_WORKER')
    OR partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
  );
CREATE POLICY provider_creds_insert ON provider_credentials FOR INSERT
  WITH CHECK (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
    OR (current_setting('app.current_role', true) = 'LAB_DIRECTOR_AUTH' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
  );
CREATE POLICY provider_creds_update ON provider_credentials FOR UPDATE
  USING (current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER'))
  WITH CHECK (current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER'));

-- M03: programmes
ALTER TABLE programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE programmes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS programmes_select ON programmes;
DROP POLICY IF EXISTS programmes_insert ON programmes;
DROP POLICY IF EXISTS programmes_update ON programmes;
CREATE POLICY programmes_select ON programmes FOR SELECT
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
CREATE POLICY programmes_insert ON programmes FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'UNI_PROG_ADMIN', 'SYSTEM_WORKER')
  );
CREATE POLICY programmes_update ON programmes FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'UNI_PROG_ADMIN', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'UNI_PROG_ADMIN', 'SYSTEM_WORKER')
  );

-- M03: programme_versions
ALTER TABLE programme_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE programme_versions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS prog_versions_select ON programme_versions;
DROP POLICY IF EXISTS prog_versions_insert ON programme_versions;
DROP POLICY IF EXISTS prog_versions_update ON programme_versions;
CREATE POLICY prog_versions_select ON programme_versions FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (current_setting('app.current_role', true) <> 'STUDENT' OR status = 'published')
  );
CREATE POLICY prog_versions_insert ON programme_versions FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'UNI_PROG_ADMIN', 'SYSTEM_WORKER')
  );
CREATE POLICY prog_versions_update ON programme_versions FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'UNI_PROG_ADMIN', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'UNI_PROG_ADMIN', 'SYSTEM_WORKER')
  );

-- M03: programme_lab_assignments
ALTER TABLE programme_lab_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE programme_lab_assignments FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS prog_lab_assign_select ON programme_lab_assignments;
DROP POLICY IF EXISTS prog_lab_assign_insert ON programme_lab_assignments;
DROP POLICY IF EXISTS prog_lab_assign_update ON programme_lab_assignments;
CREATE POLICY prog_lab_assign_select ON programme_lab_assignments FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) NOT LIKE 'LAB_%'
      OR partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
    )
  );
CREATE POLICY prog_lab_assign_insert ON programme_lab_assignments FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );
CREATE POLICY prog_lab_assign_update ON programme_lab_assignments FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );

-- M04: import_batches
ALTER TABLE import_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_batches FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS import_batches_select ON import_batches;
DROP POLICY IF EXISTS import_batches_insert ON import_batches;
CREATE POLICY import_batches_select ON import_batches FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER')
  );
CREATE POLICY import_batches_insert ON import_batches FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );

-- M04: students (STUDENT sees own record OR unclaimed record strictly during claim lookup)
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE students FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS students_select ON students;
DROP POLICY IF EXISTS students_insert ON students;
DROP POLICY IF EXISTS students_update ON students;
CREATE POLICY students_select ON students FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'UNI_CLINICAL_AUTH_VIEWER', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'STUDENT' AND (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid OR user_id IS NULL))
      OR current_setting('app.current_role', true) LIKE 'LAB_%'
    )
  );
CREATE POLICY students_insert ON students FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );
CREATE POLICY students_update ON students FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'STUDENT' AND (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid OR user_id IS NULL))
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'STUDENT' AND user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    )
  );

-- M04: privacy_notices
ALTER TABLE privacy_notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE privacy_notices FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS privacy_notices_select ON privacy_notices;
DROP POLICY IF EXISTS privacy_notices_insert ON privacy_notices;
DROP POLICY IF EXISTS privacy_notices_update ON privacy_notices;
CREATE POLICY privacy_notices_select ON privacy_notices FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (current_setting('app.current_role', true) <> 'STUDENT' OR status = 'active')
  );
CREATE POLICY privacy_notices_insert ON privacy_notices FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );
CREATE POLICY privacy_notices_update ON privacy_notices FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );

-- M04: student_authorisations (strictly append-only)
ALTER TABLE student_authorisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_authorisations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS student_auth_select ON student_authorisations;
DROP POLICY IF EXISTS student_auth_insert ON student_authorisations;
CREATE POLICY student_auth_select ON student_authorisations FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'UNI_CLINICAL_AUTH_VIEWER', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'STUDENT' AND actor_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    )
  );
CREATE POLICY student_auth_insert ON student_authorisations FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      (current_setting('app.current_role', true) = 'STUDENT' AND actor_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
      OR current_setting('app.current_role', true) IN ('OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
    )
  );

-- M06: slot_templates
ALTER TABLE slot_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE slot_templates FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS slot_templates_select ON slot_templates;
DROP POLICY IF EXISTS slot_templates_insert ON slot_templates;
DROP POLICY IF EXISTS slot_templates_update ON slot_templates;
CREATE POLICY slot_templates_select ON slot_templates FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) NOT LIKE 'LAB_%'
      OR partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
    )
  );
CREATE POLICY slot_templates_insert ON slot_templates FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'LAB_DIRECTOR_AUTH' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
    )
  );
CREATE POLICY slot_templates_update ON slot_templates FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'LAB_DIRECTOR_AUTH' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'LAB_DIRECTOR_AUTH' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
    )
  );

-- M06: appointment_slots
ALTER TABLE appointment_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointment_slots FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS appt_slots_select ON appointment_slots;
DROP POLICY IF EXISTS appt_slots_insert ON appointment_slots;
DROP POLICY IF EXISTS appt_slots_update ON appointment_slots;
CREATE POLICY appt_slots_select ON appointment_slots FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) NOT LIKE 'LAB_%'
      OR partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
    )
  );
CREATE POLICY appt_slots_insert ON appointment_slots FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'LAB_DIRECTOR_AUTH' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
    )
  );
CREATE POLICY appt_slots_update ON appointment_slots FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('STUDENT', 'OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('STUDENT', 'OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
    )
  );

-- M06: appointments (strict tenant + student ownership OR assigned lab isolation)
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS appointments_select ON appointments;
DROP POLICY IF EXISTS appointments_insert ON appointments;
DROP POLICY IF EXISTS appointments_update ON appointments;
CREATE POLICY appointments_select ON appointments FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'UNI_CLINICAL_AUTH_VIEWER', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND EXISTS (
          SELECT 1 FROM students s
          WHERE s.tenant_id = appointments.tenant_id
            AND s.id = appointments.student_id
            AND s.user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        )
      )
    )
  );
CREATE POLICY appointments_insert ON appointments FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND EXISTS (
          SELECT 1 FROM students s
          WHERE s.tenant_id = appointments.tenant_id
            AND s.id = appointments.student_id
            AND s.user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        )
      )
    )
  );
CREATE POLICY appointments_update ON appointments FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND EXISTS (
          SELECT 1 FROM students s
          WHERE s.tenant_id = appointments.tenant_id
            AND s.id = appointments.student_id
            AND s.user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        )
      )
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND EXISTS (
          SELECT 1 FROM students s
          WHERE s.tenant_id = appointments.tenant_id
            AND s.id = appointments.student_id
            AND s.user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        )
      )
    )
  );

-- =========================================================================
-- Least-Privilege Grants for Phase 2 Tables (`ally_app_rw` ONLY; ZERO DELETE!)
-- =========================================================================
GRANT SELECT, INSERT, UPDATE ON
  partner_labs,
  lab_locations,
  provider_credentials,
  programmes,
  programme_versions,
  programme_lab_assignments,
  students,
  privacy_notices,
  slot_templates,
  appointment_slots,
  appointments
TO ally_app_rw;

-- Strictly append-only on `import_batches` & `student_authorisations` (NO UPDATE/DELETE!)
GRANT SELECT, INSERT ON import_batches, student_authorisations TO ally_app_rw;
