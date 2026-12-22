-- AP Care Phase 5 Migration 0007 — Communications, Analytics Exports, Support/Appeals, CAPA & Break-Glass (M10–M12)
-- Run strictly as `ally_migrator`. ZERO BYPASSRLS / SUPERUSER runtime roles.
-- Enables FORCE ROW LEVEL SECURITY on ALL 7 new tables (44/44 canonical operational tables!).
-- Preserves acyclic RLS graph (denormalized `recipient_user_id` / `requester_user_id` / `requested_by_user_id`).

-- =========================================================================
-- 1. notification_templates (Versioned privacy-safe templates; active freeze)
-- =========================================================================
CREATE TABLE IF NOT EXISTS notification_templates (
  id UUID PRIMARY KEY,
  template_code TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email', 'sms')),
  category TEXT NOT NULL CHECK (category IN ('security', 'legal', 'appointment', 'payment', 'result_ready', 'support', 'system')),
  subject_template TEXT NOT NULL,
  body_template TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'retired')),
  created_by_user_id UUID NOT NULL REFERENCES users(id),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_notification_templates_code_ver UNIQUE (template_code, version)
);

CREATE OR REPLACE FUNCTION fn_guard_notification_template_freeze() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'active' AND (
    NEW.subject_template IS DISTINCT FROM OLD.subject_template
    OR NEW.body_template IS DISTINCT FROM OLD.body_template
    OR NEW.channel IS DISTINCT FROM OLD.channel
    OR NEW.category IS DISTINCT FROM OLD.category
  ) THEN
    RAISE EXCEPTION 'IMMUTABLE_RECORD: active notification_templates content cannot be modified; create a new version';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_notification_templates_active_freeze ON notification_templates;
CREATE TRIGGER trg_notification_templates_active_freeze
  BEFORE UPDATE ON notification_templates
  FOR EACH ROW EXECUTE FUNCTION fn_guard_notification_template_freeze();

ALTER TABLE notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_templates FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS notif_templates_select ON notification_templates;
DROP POLICY IF EXISTS notif_templates_insert ON notification_templates;
DROP POLICY IF EXISTS notif_templates_update ON notification_templates;
CREATE POLICY notif_templates_select ON notification_templates FOR SELECT
  USING (
    COALESCE(current_setting('app.current_role', true), '') <> ''
    OR current_user = 'ally_worker'
  );
CREATE POLICY notif_templates_insert ON notification_templates FOR INSERT
  WITH CHECK (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );
CREATE POLICY notif_templates_update ON notification_templates FOR UPDATE
  USING (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_ONBOARDING', 'SYSTEM_WORKER')
  );

-- =========================================================================
-- 2. notifications (Tenant-scoped delivery log + DLQ; acyclic recipient_user_id)
-- =========================================================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  recipient_user_id UUID NOT NULL REFERENCES users(id),
  template_id UUID REFERENCES notification_templates(id),
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email', 'sms')),
  category TEXT NOT NULL CHECK (category IN ('security', 'legal', 'appointment', 'payment', 'result_ready', 'support', 'system')),
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'delivered', 'read', 'failed', 'dlq')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts >= 1 AND max_attempts <= 10),
  last_error_code TEXT,
  correlation_id UUID,
  read_at_utc TIMESTAMPTZ,
  sent_at_utc TIMESTAMPTZ,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_notifications_tenant_id_id UNIQUE (tenant_id, id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications (tenant_id, recipient_user_id, created_at_utc DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications (tenant_id, status);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS notifications_select ON notifications;
DROP POLICY IF EXISTS notifications_insert ON notifications;
DROP POLICY IF EXISTS notifications_update ON notifications;
CREATE POLICY notifications_select ON notifications FOR SELECT
  USING (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND (
        recipient_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_SUPPORT', 'QA_AUDITOR')
      )
    )
  );
CREATE POLICY notifications_insert ON notifications FOR INSERT
  WITH CHECK (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_SUPPORT', 'OPS_ONBOARDING', 'OPS_FINANCE', 'QA_AUDITOR')
    )
  );
CREATE POLICY notifications_update ON notifications FOR UPDATE
  USING (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND (
        recipient_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_SUPPORT')
      )
    )
  )
  WITH CHECK (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND (
        recipient_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_SUPPORT')
      )
    )
  );

-- =========================================================================
-- 3. notification_preferences (Per-user channel opt-in/out; legal/security locked ON in app)
-- =========================================================================
CREATE TABLE IF NOT EXISTS notification_preferences (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  user_id UUID NOT NULL REFERENCES users(id),
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  sms_enabled BOOLEAN NOT NULL DEFAULT true,
  in_app_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_notification_prefs_tenant_user UNIQUE (tenant_id, user_id)
);

ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS notif_prefs_select ON notification_preferences;
DROP POLICY IF EXISTS notif_prefs_insert ON notification_preferences;
DROP POLICY IF EXISTS notif_prefs_update ON notification_preferences;
CREATE POLICY notif_prefs_select ON notification_preferences FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_SUPPORT', 'SYSTEM_WORKER')
    )
  );
CREATE POLICY notif_prefs_insert ON notification_preferences FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
    )
  );
CREATE POLICY notif_prefs_update ON notification_preferences FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
    )
  );

-- =========================================================================
-- 4. async_exports (Dual-point AuthZ check + SYNTHETIC watermark + short expiry)
-- =========================================================================
CREATE TABLE IF NOT EXISTS async_exports (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  requested_by_user_id UUID NOT NULL REFERENCES users(id),
  requested_role_code TEXT NOT NULL,
  export_type TEXT NOT NULL CHECK (export_type IN ('cohort_aggregate_csv', 'finance_ledger_csv', 'audit_summary_csv')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'ready', 'failed', 'expired')),
  suppression_floor_k INTEGER NOT NULL DEFAULT 5 CHECK (suppression_floor_k >= 5),
  watermark_text TEXT NOT NULL,
  payload_csv TEXT,
  row_count INTEGER NOT NULL DEFAULT 0 CHECK (row_count >= 0),
  expires_at_utc TIMESTAMPTZ NOT NULL,
  downloaded_count INTEGER NOT NULL DEFAULT 0 CHECK (downloaded_count >= 0),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at_utc TIMESTAMPTZ,
  CONSTRAINT uq_async_exports_tenant_id_id UNIQUE (tenant_id, id)
);

ALTER TABLE async_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE async_exports FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS async_exports_select ON async_exports;
DROP POLICY IF EXISTS async_exports_insert ON async_exports;
DROP POLICY IF EXISTS async_exports_update ON async_exports;
CREATE POLICY async_exports_select ON async_exports FOR SELECT
  USING (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND (
        requested_by_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'QA_AUDITOR')
      )
    )
  );
CREATE POLICY async_exports_insert ON async_exports FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND requested_by_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN (
      'UNI_PROG_ADMIN',
      'UNI_FINANCE_OBSERVER',
      'UNI_CLINICAL_AUTH_VIEWER',
      'OPS_FINANCE',
      'OPS_SUPER_ADMIN',
      'QA_AUDITOR',
      'SYSTEM_WORKER'
    )
  );
CREATE POLICY async_exports_update ON async_exports FOR UPDATE
  USING (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND (
        requested_by_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'QA_AUDITOR')
      )
    )
  )
  WITH CHECK (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND (
        requested_by_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'QA_AUDITOR')
      )
    )
  );

-- =========================================================================
-- 5. support_tickets (SLA-tracked inquiries + confidential clinical appeals)
--    OPS_SUPPORT is strictly blocked from `is_confidential_clinical = true`!
-- =========================================================================
CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  requester_user_id UUID NOT NULL REFERENCES users(id),
  category TEXT NOT NULL CHECK (category IN ('general_inquiry', 'booking_help', 'payment_query', 'result_dispute_appeal', 'technical_issue')),
  is_confidential_clinical BOOLEAN NOT NULL DEFAULT false,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'closed')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  assigned_to_user_id UUID REFERENCES users(id),
  resolution_note TEXT,
  sla_due_at_utc TIMESTAMPTZ NOT NULL,
  resolved_at_utc TIMESTAMPTZ,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_support_appeal_confidential CHECK (
    category <> 'result_dispute_appeal' OR is_confidential_clinical = true
  ),
  CONSTRAINT uq_support_tickets_tenant_id_id UNIQUE (tenant_id, id)
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_tenant_status ON support_tickets (tenant_id, status, sla_due_at_utc);

ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS support_tickets_select ON support_tickets;
DROP POLICY IF EXISTS support_tickets_insert ON support_tickets;
DROP POLICY IF EXISTS support_tickets_update ON support_tickets;
CREATE POLICY support_tickets_select ON support_tickets FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      (
        current_setting('app.current_role', true) = 'STUDENT'
        AND requester_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      )
      OR (
        current_setting('app.current_role', true) = 'OPS_SUPPORT'
        AND is_confidential_clinical = false
      )
      OR current_setting('app.current_role', true) IN (
        'QA_AUDITOR',
        'OPS_SUPER_ADMIN',
        'UNI_CLINICAL_AUTH_VIEWER',
        'LAB_DIRECTOR_AUTH',
        'SYSTEM_WORKER'
      )
    )
  );
CREATE POLICY support_tickets_insert ON support_tickets FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      (
        requester_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        AND COALESCE(current_setting('app.current_role', true), '') <> ''
      )
      OR current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
    )
  );
CREATE POLICY support_tickets_update ON support_tickets FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      (
        current_setting('app.current_role', true) = 'OPS_SUPPORT'
        AND is_confidential_clinical = false
      )
      OR current_setting('app.current_role', true) IN (
        'QA_AUDITOR',
        'OPS_SUPER_ADMIN',
        'UNI_CLINICAL_AUTH_VIEWER',
        'LAB_DIRECTOR_AUTH',
        'SYSTEM_WORKER'
      )
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      (
        current_setting('app.current_role', true) = 'OPS_SUPPORT'
        AND is_confidential_clinical = false
      )
      OR current_setting('app.current_role', true) IN (
        'QA_AUDITOR',
        'OPS_SUPER_ADMIN',
        'UNI_CLINICAL_AUTH_VIEWER',
        'LAB_DIRECTOR_AUTH',
        'SYSTEM_WORKER'
      )
    )
  );

-- =========================================================================
-- 6. quality_incidents_capas (FR-054 CAPA register with Owner != Verifier SoD)
-- =========================================================================
CREATE TABLE IF NOT EXISTS quality_incidents_capas (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  partner_lab_id UUID REFERENCES partner_labs(id),
  incident_type TEXT NOT NULL CHECK (incident_type IN (
    'specimen_rejection_spike',
    'tat_breach',
    'amended_result_review',
    'eqa_deficiency',
    'privacy_near_miss',
    'other'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title TEXT NOT NULL,
  root_cause TEXT,
  corrective_action TEXT,
  evidence_object_ref TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'action_implemented', 'verified_closed')),
  owner_user_id UUID NOT NULL REFERENCES users(id),
  verifier_user_id UUID REFERENCES users(id),
  verified_at_utc TIMESTAMPTZ,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_quality_incidents_tenant_id_id UNIQUE (tenant_id, id)
);

CREATE OR REPLACE FUNCTION fn_guard_capa_verifier_sod() RETURNS trigger AS $$
BEGIN
  IF NEW.verifier_user_id IS NOT NULL AND NEW.verifier_user_id = NEW.owner_user_id THEN
    RAISE EXCEPTION 'ERR_DUAL_CONTROL_VIOLATION: CAPA verifier_user_id cannot equal owner_user_id'
      USING ERRCODE = '23514';
  END IF;
  IF NEW.status = 'verified_closed' THEN
    IF NEW.verifier_user_id IS NULL THEN
      RAISE EXCEPTION 'ERR_DUAL_CONTROL_VIOLATION: closing a CAPA requires an independent verifier_user_id'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.evidence_object_ref IS NULL OR length(btrim(NEW.evidence_object_ref)) = 0 THEN
      RAISE EXCEPTION 'ERR_VALIDATION_FAILED: closing a CAPA requires evidence_object_ref'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_capa_verifier_sod ON quality_incidents_capas;
CREATE TRIGGER trg_capa_verifier_sod
  BEFORE INSERT OR UPDATE ON quality_incidents_capas
  FOR EACH ROW EXECUTE FUNCTION fn_guard_capa_verifier_sod();

ALTER TABLE quality_incidents_capas ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_incidents_capas FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS qa_incidents_select ON quality_incidents_capas;
DROP POLICY IF EXISTS qa_incidents_insert ON quality_incidents_capas;
DROP POLICY IF EXISTS qa_incidents_update ON quality_incidents_capas;
CREATE POLICY qa_incidents_select ON quality_incidents_capas FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) = 'LAB_DIRECTOR_AUTH'
        AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
      )
    )
  );
CREATE POLICY qa_incidents_insert ON quality_incidents_capas FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) = 'LAB_DIRECTOR_AUTH'
        AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
      )
    )
  );
CREATE POLICY qa_incidents_update ON quality_incidents_capas FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );

-- =========================================================================
-- 7. break_glass_requests (FR-055 dual-approved expiring emergency access)
-- =========================================================================
CREATE TABLE IF NOT EXISTS break_glass_requests (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  requester_user_id UUID NOT NULL REFERENCES users(id),
  approver_user_id UUID REFERENCES users(id),
  target_resource_type TEXT NOT NULL CHECK (target_resource_type IN ('result', 'screening_order', 'support_appeal')),
  target_resource_id UUID NOT NULL,
  justification TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'expired', 'revoked')),
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes >= 5 AND duration_minutes <= 240),
  approved_at_utc TIMESTAMPTZ,
  expires_at_utc TIMESTAMPTZ,
  decision_note TEXT,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_break_glass_tenant_id_id UNIQUE (tenant_id, id)
);

CREATE OR REPLACE FUNCTION fn_guard_break_glass_sod() RETURNS trigger AS $$
BEGIN
  IF NEW.approver_user_id IS NOT NULL AND NEW.approver_user_id = NEW.requester_user_id THEN
    RAISE EXCEPTION 'ERR_DUAL_CONTROL_VIOLATION: break_glass approver_user_id cannot equal requester_user_id'
      USING ERRCODE = '23514';
  END IF;
  IF NEW.status = 'approved' THEN
    IF NEW.approver_user_id IS NULL OR NEW.approved_at_utc IS NULL OR NEW.expires_at_utc IS NULL THEN
      RAISE EXCEPTION 'ERR_DUAL_CONTROL_VIOLATION: approved break_glass requires approver_user_id, approved_at_utc, and expires_at_utc'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.expires_at_utc <= NEW.approved_at_utc THEN
      RAISE EXCEPTION 'ERR_VALIDATION_FAILED: break_glass expires_at_utc must be after approved_at_utc'
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_break_glass_sod ON break_glass_requests;
CREATE TRIGGER trg_break_glass_sod
  BEFORE INSERT OR UPDATE ON break_glass_requests
  FOR EACH ROW EXECUTE FUNCTION fn_guard_break_glass_sod();

ALTER TABLE break_glass_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE break_glass_requests FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS break_glass_select ON break_glass_requests;
DROP POLICY IF EXISTS break_glass_insert ON break_glass_requests;
DROP POLICY IF EXISTS break_glass_update ON break_glass_requests;
CREATE POLICY break_glass_select ON break_glass_requests FOR SELECT
  USING (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_SUPPORT', 'OPS_ONBOARDING', 'QA_AUDITOR')
    )
  );
CREATE POLICY break_glass_insert ON break_glass_requests FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND requester_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'OPS_SUPPORT', 'OPS_ONBOARDING')
  );
CREATE POLICY break_glass_update ON break_glass_requests FOR UPDATE
  USING (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN')
      AND requester_user_id <> NULLIF(current_setting('app.current_user_id', true), '')::uuid
    )
  )
  WITH CHECK (
    current_user = 'ally_worker'
    OR current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN')
      AND requester_user_id <> NULLIF(current_setting('app.current_user_id', true), '')::uuid
    )
  );

-- =========================================================================
-- Least-Privilege Grants for Phase 5 Tables (ZERO DELETE / TRUNCATE!)
-- =========================================================================
GRANT SELECT, INSERT, UPDATE ON
  notification_templates,
  notifications,
  notification_preferences,
  async_exports,
  support_tickets,
  quality_incidents_capas,
  break_glass_requests
TO ally_app_rw;

-- Narrow worker grants for R-03 outbox relay, session sweeper & async jobs
GRANT SELECT, INSERT, UPDATE ON
  notifications,
  async_exports,
  break_glass_requests
TO ally_worker;
GRANT SELECT ON
  notification_templates,
  tenants,
  tenant_configs
TO ally_worker;
