-- AP Care Phase 3 Migration 0005 — Clinical Safety & Results (M07, M08) + P2-RLS-1 Closure
-- Run strictly as `ally_migrator`. ZERO BYPASSRLS / SUPERUSER runtime roles.
-- Enables FORCE ROW LEVEL SECURITY on ALL 6 new tables (27/27 operational tables).
-- Strictly acyclic RLS graph (zero 42P17 recursion) via immutable `student_user_id` ownership column.

-- =========================================================================
-- 0. Acyclic `student_user_id` ownership on `appointments` (enables P2-RLS-1)
--    + composite UNIQUE (tenant_id, id) on `student_authorisations`
-- =========================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_student_authorisations_tenant_id_id'
  ) THEN
    ALTER TABLE student_authorisations
      ADD CONSTRAINT uq_student_authorisations_tenant_id_id UNIQUE (tenant_id, id);
  END IF;
END $$;

ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS student_user_id UUID REFERENCES users(id);

UPDATE appointments a
SET student_user_id = s.user_id
FROM students s
WHERE a.student_id = s.id
  AND a.tenant_id = s.tenant_id
  AND a.student_user_id IS NULL
  AND s.user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_appointments_tenant_student_user
  ON appointments(tenant_id, student_user_id)
  WHERE student_user_id IS NOT NULL;

-- Rewrite `appointments` RLS to avoid querying `students` (breaks any potential cycle!).
DROP POLICY IF EXISTS appointments_select ON appointments;
DROP POLICY IF EXISTS appointments_insert ON appointments;
DROP POLICY IF EXISTS appointments_update ON appointments;

CREATE POLICY appointments_select ON appointments FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'UNI_CLINICAL_AUTH_VIEWER', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
      OR (current_setting('app.current_role', true) = 'STUDENT' AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    )
  );
CREATE POLICY appointments_insert ON appointments FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
      OR (current_setting('app.current_role', true) = 'STUDENT' AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    )
  );
CREATE POLICY appointments_update ON appointments FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
      OR (current_setting('app.current_role', true) = 'STUDENT' AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) LIKE 'LAB_%' AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid)
      OR (current_setting('app.current_role', true) = 'STUDENT' AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    )
  );

-- =========================================================================
-- M07 — Screening Coordination & Chain-of-Custody
-- =========================================================================
CREATE TABLE IF NOT EXISTS screening_orders (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  student_id UUID NOT NULL,
  student_user_id UUID REFERENCES users(id),
  programme_version_id UUID NOT NULL,
  authorisation_id UUID NOT NULL,
  appointment_id UUID,
  assigned_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  confirmatory_lab_id UUID REFERENCES partner_labs(id),
  status TEXT NOT NULL DEFAULT 'created' CHECK (status IN (
    'created',
    'checked_in',
    'specimen_collected',
    'recollection_required',
    'preliminary_pending',
    'confirmatory_required',
    'mro_review_pending',
    'completed',
    'cancelled'
  )),
  recollection_count INT NOT NULL DEFAULT 0 CHECK (recollection_count >= 0),
  recollection_fee_waived BOOLEAN NOT NULL DEFAULT true,
  is_synthetic BOOLEAN NOT NULL DEFAULT true,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_screening_orders_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT fk_orders_student FOREIGN KEY (tenant_id, student_id)
    REFERENCES students(tenant_id, id),
  CONSTRAINT fk_orders_prog_version FOREIGN KEY (tenant_id, programme_version_id)
    REFERENCES programme_versions(tenant_id, id),
  CONSTRAINT fk_orders_authorisation FOREIGN KEY (tenant_id, authorisation_id)
    REFERENCES student_authorisations(tenant_id, id),
  CONSTRAINT fk_orders_appointment FOREIGN KEY (tenant_id, appointment_id)
    REFERENCES appointments(tenant_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_one_active_per_student_prog
  ON screening_orders(tenant_id, student_id, programme_version_id)
  WHERE status <> 'cancelled';

CREATE TABLE IF NOT EXISTS specimens (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  screening_order_id UUID NOT NULL,
  partner_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  specimen_code TEXT NOT NULL,
  specimen_type TEXT NOT NULL DEFAULT 'urine' CHECK (specimen_type IN ('urine', 'oral_fluid', 'blood', 'hair')),
  seal_barcode TEXT,
  temperature_ok BOOLEAN,
  split_sample BOOLEAN NOT NULL DEFAULT false,
  collection_status TEXT NOT NULL DEFAULT 'assigned' CHECK (collection_status IN (
    'assigned',
    'collected',
    'rejected',
    'dispatched_confirmatory',
    'received_confirmatory',
    'archived'
  )),
  rejection_reason_code TEXT CHECK (rejection_reason_code IS NULL OR rejection_reason_code IN (
    'insufficient_volume',
    'seal_compromised',
    'temp_out_of_range',
    'label_mismatch',
    'leaked_transit',
    'container_damaged'
  )),
  rejection_note TEXT,
  collected_by_user_id UUID REFERENCES users(id),
  collected_at_utc TIMESTAMPTZ,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_specimen_code_non_pii CHECK (specimen_code ~ '^SP-[A-Z0-9]{8,20}$'),
  CONSTRAINT uq_specimens_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_specimens_tenant_code UNIQUE (tenant_id, specimen_code),
  CONSTRAINT fk_specimens_order FOREIGN KEY (tenant_id, screening_order_id)
    REFERENCES screening_orders(tenant_id, id)
);

CREATE TABLE IF NOT EXISTS chain_of_custody_events (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  screening_order_id UUID NOT NULL,
  specimen_id UUID NOT NULL,
  partner_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  event_type TEXT NOT NULL CHECK (event_type IN (
    'check_in_assigned',
    'collected',
    'sealed',
    'rejected',
    'dispatched_confirmatory',
    'received_confirmatory',
    'clarification'
  )),
  actor_user_id UUID NOT NULL REFERENCES users(id),
  seal_intact BOOLEAN,
  courier_ref TEXT,
  notes TEXT,
  correlation_id UUID NOT NULL,
  occurred_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_coc_order FOREIGN KEY (tenant_id, screening_order_id)
    REFERENCES screening_orders(tenant_id, id),
  CONSTRAINT fk_coc_specimen FOREIGN KEY (tenant_id, specimen_id)
    REFERENCES specimens(tenant_id, id)
);

DROP TRIGGER IF EXISTS trg_coc_events_immutable ON chain_of_custody_events;
CREATE TRIGGER trg_coc_events_immutable
  BEFORE UPDATE OR DELETE ON chain_of_custody_events
  FOR EACH ROW EXECUTE FUNCTION fn_reject_mutation();

-- =========================================================================
-- M08 — Results, Dual-Control Auth, Immutable Amendments & Releases
-- =========================================================================
CREATE TABLE IF NOT EXISTS results (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  screening_order_id UUID NOT NULL,
  student_user_id UUID REFERENCES users(id),
  specimen_id UUID NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('preliminary', 'confirmatory')),
  performing_lab_id UUID NOT NULL REFERENCES partner_labs(id),
  confirmatory_lab_id UUID REFERENCES partner_labs(id),
  parent_result_id UUID,
  confirmatory_method TEXT CHECK (confirmatory_method IS NULL OR confirmatory_method IN ('gc_ms', 'lc_ms_ms')),
  workflow_status TEXT NOT NULL DEFAULT 'draft' CHECK (workflow_status IN (
    'draft',
    'pending_second_auth',
    'authorised',
    'mro_review_pending',
    'released',
    'superseded'
  )),
  current_version_number INT NOT NULL DEFAULT 1 CHECK (current_version_number >= 1),
  entered_by_user_id UUID NOT NULL REFERENCES users(id),
  primary_authoriser_user_id UUID REFERENCES users(id),
  secondary_authoriser_user_id UUID REFERENCES users(id),
  released_at_utc TIMESTAMPTZ,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_results_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_results_tenant_order_stage UNIQUE (tenant_id, screening_order_id, stage),
  CONSTRAINT fk_results_order FOREIGN KEY (tenant_id, screening_order_id)
    REFERENCES screening_orders(tenant_id, id),
  CONSTRAINT fk_results_specimen FOREIGN KEY (tenant_id, specimen_id)
    REFERENCES specimens(tenant_id, id),
  CONSTRAINT fk_results_parent FOREIGN KEY (tenant_id, parent_result_id)
    REFERENCES results(tenant_id, id),
  CONSTRAINT chk_results_confirmatory_method CHECK (
    (stage = 'preliminary' AND confirmatory_method IS NULL)
    OR (stage = 'confirmatory' AND confirmatory_method IS NOT NULL)
  )
);

-- Separation of Duties trigger: authorisers cannot duplicate each other.
CREATE OR REPLACE FUNCTION fn_guard_results_dual_control_sod() RETURNS trigger AS $$
BEGIN
  IF NEW.primary_authoriser_user_id IS NOT NULL
     AND NEW.secondary_authoriser_user_id IS NOT NULL
     AND NEW.primary_authoriser_user_id = NEW.secondary_authoriser_user_id THEN
    RAISE EXCEPTION 'DUAL_CONTROL_VIOLATION: secondary authoriser must be distinct from primary authoriser'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_results_dual_control_sod ON results;
CREATE TRIGGER trg_results_dual_control_sod
  BEFORE INSERT OR UPDATE ON results
  FOR EACH ROW EXECUTE FUNCTION fn_guard_results_dual_control_sod();

CREATE TABLE IF NOT EXISTS result_versions (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  result_id UUID NOT NULL,
  screening_order_id UUID NOT NULL,
  version_number INT NOT NULL CHECK (version_number >= 1),
  parent_version_id UUID,
  stage TEXT NOT NULL CHECK (stage IN ('preliminary', 'confirmatory')),
  outcome_code TEXT NOT NULL,
  is_amendment BOOLEAN NOT NULL DEFAULT false,
  correction_reason_code TEXT CHECK (correction_reason_code IS NULL OR correction_reason_code IN (
    'clerical_entry_error',
    'instrument_calibration_issue',
    'specimen_id_mismatch',
    'mro_reclassification',
    'qc_failure'
  )),
  correction_note TEXT,
  clinical_summary TEXT NOT NULL,
  author_user_id UUID NOT NULL REFERENCES users(id),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_result_versions_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_result_versions_res_ver UNIQUE (tenant_id, result_id, version_number),
  CONSTRAINT fk_result_versions_result FOREIGN KEY (tenant_id, result_id)
    REFERENCES results(tenant_id, id),
  CONSTRAINT fk_result_versions_order FOREIGN KEY (tenant_id, screening_order_id)
    REFERENCES screening_orders(tenant_id, id),
  CONSTRAINT fk_result_versions_parent FOREIGN KEY (tenant_id, parent_version_id)
    REFERENCES result_versions(tenant_id, id),
  CONSTRAINT chk_result_versions_parent_required CHECK (
    (version_number = 1 AND parent_version_id IS NULL)
    OR (version_number > 1 AND parent_version_id IS NOT NULL)
  ),
  -- Non-negotiable preliminary vs confirmatory outcome taxonomy (FR-035, SEC-005).
  CONSTRAINT chk_result_versions_outcome_taxonomy CHECK (
    (stage = 'preliminary' AND outcome_code IN ('negative', 'presumptive_positive', 'invalid', 'inconclusive'))
    OR (stage = 'confirmatory' AND outcome_code IN ('confirmed_negative', 'confirmed_positive', 'confirmatory_inconclusive'))
  )
);

DROP TRIGGER IF EXISTS trg_result_versions_immutable ON result_versions;
CREATE TRIGGER trg_result_versions_immutable
  BEFORE UPDATE OR DELETE ON result_versions
  FOR EACH ROW EXECUTE FUNCTION fn_reject_mutation();

CREATE TABLE IF NOT EXISTS result_releases (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  result_id UUID NOT NULL,
  result_version_id UUID NOT NULL,
  screening_order_id UUID NOT NULL,
  recipient_scope TEXT NOT NULL CHECK (recipient_scope IN (
    'student',
    'university_clinical_authorised',
    'confirmatory_lab_referral'
  )),
  released_by_user_id UUID NOT NULL REFERENCES users(id),
  correlation_id UUID NOT NULL,
  released_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_result_releases_result FOREIGN KEY (tenant_id, result_id)
    REFERENCES results(tenant_id, id),
  CONSTRAINT fk_result_releases_version FOREIGN KEY (tenant_id, result_version_id)
    REFERENCES result_versions(tenant_id, id),
  CONSTRAINT fk_result_releases_order FOREIGN KEY (tenant_id, screening_order_id)
    REFERENCES screening_orders(tenant_id, id)
);

DROP TRIGGER IF EXISTS trg_result_releases_immutable ON result_releases;
CREATE TRIGGER trg_result_releases_immutable
  BEFORE UPDATE OR DELETE ON result_releases
  FOR EACH ROW EXECUTE FUNCTION fn_reject_mutation();

-- Query-pattern indexes (leading with tenant_id)
CREATE INDEX IF NOT EXISTS idx_orders_tenant_assigned_lab ON screening_orders(tenant_id, assigned_lab_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_tenant_conf_lab ON screening_orders(tenant_id, confirmatory_lab_id, status) WHERE confirmatory_lab_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_tenant_student_user ON screening_orders(tenant_id, student_user_id) WHERE student_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_specimens_tenant_order ON specimens(tenant_id, screening_order_id);
CREATE INDEX IF NOT EXISTS idx_coc_tenant_specimen ON chain_of_custody_events(tenant_id, specimen_id, occurred_at_utc ASC);
CREATE INDEX IF NOT EXISTS idx_results_tenant_order ON results(tenant_id, screening_order_id);
CREATE INDEX IF NOT EXISTS idx_result_versions_tenant_result ON result_versions(tenant_id, result_id, version_number DESC);
CREATE INDEX IF NOT EXISTS idx_result_releases_tenant_order ON result_releases(tenant_id, screening_order_id);

-- =========================================================================
-- FORCE ROW LEVEL SECURITY Across ALL 6 Phase 3 Tables (27/27 Total!)
-- =========================================================================

-- M07: screening_orders
ALTER TABLE screening_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE screening_orders FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS screening_orders_select ON screening_orders;
DROP POLICY IF EXISTS screening_orders_insert ON screening_orders;
DROP POLICY IF EXISTS screening_orders_update ON screening_orders;

CREATE POLICY screening_orders_select ON screening_orders FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'UNI_CLINICAL_AUTH_VIEWER', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND (
          assigned_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
          OR confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
        )
      )
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      )
    )
  );
CREATE POLICY screening_orders_insert ON screening_orders FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND assigned_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
      )
    )
  );
CREATE POLICY screening_orders_update ON screening_orders FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND (
          assigned_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
          OR confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
        )
      )
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND (
          assigned_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
          OR confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
        )
      )
    )
  );

-- M07: specimens
ALTER TABLE specimens ENABLE ROW LEVEL SECURITY;
ALTER TABLE specimens FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS specimens_select ON specimens;
DROP POLICY IF EXISTS specimens_insert ON specimens;
DROP POLICY IF EXISTS specimens_update ON specimens;

CREATE POLICY specimens_select ON specimens FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND EXISTS (
          SELECT 1 FROM screening_orders o
          WHERE o.tenant_id = specimens.tenant_id
            AND o.id = specimens.screening_order_id
            AND (
              o.assigned_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
              OR o.confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
            )
        )
      )
    )
  );
CREATE POLICY specimens_insert ON specimens FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
      )
    )
  );
CREATE POLICY specimens_update ON specimens FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND EXISTS (
          SELECT 1 FROM screening_orders o
          WHERE o.tenant_id = specimens.tenant_id
            AND o.id = specimens.screening_order_id
            AND (
              o.assigned_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
              OR o.confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
            )
        )
      )
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR current_setting('app.current_role', true) LIKE 'LAB_%'
    )
  );

-- M07: chain_of_custody_events (append-only)
ALTER TABLE chain_of_custody_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE chain_of_custody_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS coc_select ON chain_of_custody_events;
DROP POLICY IF EXISTS coc_insert ON chain_of_custody_events;

CREATE POLICY coc_select ON chain_of_custody_events FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('QA_AUDITOR', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND EXISTS (
          SELECT 1 FROM screening_orders o
          WHERE o.tenant_id = chain_of_custody_events.tenant_id
            AND o.id = chain_of_custody_events.screening_order_id
            AND (
              o.assigned_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
              OR o.confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
            )
        )
      )
    )
  );
CREATE POLICY coc_insert ON chain_of_custody_events FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
        AND actor_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      )
    )
  );

-- M08: results (strict clinical RBAC — ZERO rows for UNI_PROG_ADMIN, LAB_RECEPTION, OPS without Break-Glass!)
ALTER TABLE results ENABLE ROW LEVEL SECURITY;
ALTER TABLE results FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS results_select ON results;
DROP POLICY IF EXISTS results_insert ON results;
DROP POLICY IF EXISTS results_update ON results;

CREATE POLICY results_select ON results FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('QA_AUDITOR', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) IN ('OPS_SUPPORT', 'OPS_SUPER_ADMIN')
        AND NULLIF(current_setting('app.break_glass_grant_id', true), '') IS NOT NULL
      )
      OR (
        current_setting('app.current_role', true) = 'UNI_CLINICAL_AUTH_VIEWER'
        AND workflow_status = 'released'
      )
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        AND workflow_status = 'released'
      )
      OR (
        current_setting('app.current_role', true) IN ('LAB_SCIENTIST_MLS', 'LAB_DIRECTOR_AUTH')
        AND (
          performing_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
          OR confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
        )
      )
    )
  );
CREATE POLICY results_insert ON results FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) IN ('LAB_SCIENTIST_MLS', 'LAB_DIRECTOR_AUTH')
        AND performing_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
        AND entered_by_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      )
    )
  );
CREATE POLICY results_update ON results FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) IN ('LAB_SCIENTIST_MLS', 'LAB_DIRECTOR_AUTH')
        AND performing_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
      )
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) IN ('LAB_SCIENTIST_MLS', 'LAB_DIRECTOR_AUTH')
        AND performing_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
      )
    )
  );

-- M08: result_versions (strictly append-only + strict clinical payload isolation!)
ALTER TABLE result_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE result_versions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS result_versions_select ON result_versions;
DROP POLICY IF EXISTS result_versions_insert ON result_versions;

CREATE POLICY result_versions_select ON result_versions FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('QA_AUDITOR', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) IN ('OPS_SUPPORT', 'OPS_SUPER_ADMIN')
        AND NULLIF(current_setting('app.break_glass_grant_id', true), '') IS NOT NULL
      )
      OR EXISTS (
        SELECT 1 FROM results r
        WHERE r.tenant_id = result_versions.tenant_id
          AND r.id = result_versions.result_id
          AND (
            (
              current_setting('app.current_role', true) = 'UNI_CLINICAL_AUTH_VIEWER'
              AND r.workflow_status = 'released'
            )
            OR (
              current_setting('app.current_role', true) = 'STUDENT'
              AND r.student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
              AND r.workflow_status = 'released'
            )
            OR (
              current_setting('app.current_role', true) IN ('LAB_SCIENTIST_MLS', 'LAB_DIRECTOR_AUTH')
              AND (
                r.performing_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
                OR r.confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
              )
            )
          )
      )
    )
  );
CREATE POLICY result_versions_insert ON result_versions FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) IN ('LAB_SCIENTIST_MLS', 'LAB_DIRECTOR_AUTH')
        AND author_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        AND EXISTS (
          SELECT 1 FROM results r
          WHERE r.tenant_id = result_versions.tenant_id
            AND r.id = result_versions.result_id
            AND r.performing_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
        )
      )
    )
  );

-- M08: result_releases (strictly append-only)
ALTER TABLE result_releases ENABLE ROW LEVEL SECURITY;
ALTER TABLE result_releases FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS result_releases_select ON result_releases;
DROP POLICY IF EXISTS result_releases_insert ON result_releases;

CREATE POLICY result_releases_select ON result_releases FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('QA_AUDITOR', 'UNI_CLINICAL_AUTH_VIEWER', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) IN ('LAB_SCIENTIST_MLS', 'LAB_DIRECTOR_AUTH')
        AND EXISTS (
          SELECT 1 FROM results r
          WHERE r.tenant_id = result_releases.tenant_id
            AND r.id = result_releases.result_id
            AND (
              r.performing_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
              OR r.confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
            )
        )
      )
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND recipient_scope = 'student'
        AND EXISTS (
          SELECT 1 FROM results r
          WHERE r.tenant_id = result_releases.tenant_id
            AND r.id = result_releases.result_id
            AND r.student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
        )
      )
    )
  );
CREATE POLICY result_releases_insert ON result_releases FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) = 'SYSTEM_WORKER'
      OR (
        current_setting('app.current_role', true) IN ('LAB_SCIENTIST_MLS', 'LAB_DIRECTOR_AUTH')
        AND released_by_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      )
    )
  );

-- =========================================================================
-- P2-RLS-1 Closure — Tighten `students` RLS (Strictly Acyclic!)
--  1. STUDENT sees/updates ONLY their own claimed row (NO `OR user_id IS NULL`!)
--  2. LAB_% sees ONLY students with an appointment or screening order assigned to their lab!
-- =========================================================================
DROP POLICY IF EXISTS students_select ON students;
DROP POLICY IF EXISTS students_update ON students;

CREATE POLICY students_select ON students FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'UNI_CLINICAL_AUTH_VIEWER', 'OPS_ONBOARDING', 'OPS_SUPPORT', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      )
      OR (
        current_setting('app.current_role', true) LIKE 'LAB_%'
        AND (
          EXISTS (
            SELECT 1 FROM appointments a
            WHERE a.tenant_id = students.tenant_id
              AND a.student_id = students.id
              AND a.partner_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
          )
          OR EXISTS (
            SELECT 1 FROM screening_orders o
            WHERE o.tenant_id = students.tenant_id
              AND o.student_id = students.id
              AND (
                o.assigned_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
                OR o.confirmatory_lab_id = NULLIF(current_setting('app.current_lab_id', true), '')::uuid
              )
          )
        )
      )
    )
  );

CREATE POLICY students_update ON students FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      )
    )
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('UNI_PROG_ADMIN', 'OPS_ONBOARDING', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
      OR (
        current_setting('app.current_role', true) = 'STUDENT'
        AND user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid
      )
    )
  );

-- =========================================================================
-- Least-Privilege Grants for Phase 3 Tables (`ally_app_rw` ONLY; ZERO DELETE!)
-- =========================================================================
GRANT SELECT, INSERT, UPDATE ON screening_orders, specimens, results TO ally_app_rw;
GRANT SELECT, INSERT ON chain_of_custody_events, result_versions, result_releases TO ally_app_rw;
