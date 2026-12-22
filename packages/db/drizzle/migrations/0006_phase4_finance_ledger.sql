-- AP Care Phase 4 Migration 0006 — Financial Integrity & Double-Entry Ledger (M09)
-- Run strictly as `ally_migrator`. ZERO BYPASSRLS / SUPERUSER runtime roles.
-- Enables FORCE ROW LEVEL SECURITY on ALL 10 new tables (37/37 operational tables).
-- Zero hardcoded AE-FUNAI prices or 30/70 defaults; ZERO outcome columns; ZERO PAN/CVV columns.

-- =========================================================================
-- 1. chart_of_accounts (16 canonical accounts — FINANCIAL_LEDGER_DESIGN.md §2)
-- =========================================================================
CREATE TABLE IF NOT EXISTS chart_of_accounts (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('asset', 'liability', 'revenue', 'contra_revenue', 'expense')),
  normal_balance TEXT NOT NULL CHECK (normal_balance IN ('DEBIT', 'CREDIT')),
  is_pass_through BOOLEAN NOT NULL DEFAULT false,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO chart_of_accounts (code, name, account_type, normal_balance, is_pass_through) VALUES
  ('1010', 'Ring-Fenced Settlement Cash', 'asset', 'DEBIT', true),
  ('1020', 'PSP Settlement Receivable', 'asset', 'DEBIT', true),
  ('1030', 'AP Care Operating Cash', 'asset', 'DEBIT', false),
  ('1040', 'Sponsor / Waiver Receivable', 'asset', 'DEBIT', true),
  ('2000', 'Unearned Screening Receipts Clearing', 'liability', 'CREDIT', true),
  ('2010', 'Partner Lab Payable', 'liability', 'CREDIT', true),
  ('2020', 'Institution Allocation Payable', 'liability', 'CREDIT', true),
  ('2030', 'Confirmatory Reserve Pool Liability', 'liability', 'CREDIT', true),
  ('2040', 'Taxes & Statutory Levies Payable', 'liability', 'CREDIT', true),
  ('2050', 'Refund Liability Payable', 'liability', 'CREDIT', true),
  ('2060', 'Chargeback / Dispute Suspense', 'liability', 'CREDIT', true),
  ('4010', 'AP Care Coordination Fee Revenue', 'revenue', 'CREDIT', false),
  ('4090', 'Refunds & Adjustments (Contra-Revenue)', 'contra_revenue', 'DEBIT', false),
  ('5010', 'Gateway Processing Fee Expense', 'expense', 'DEBIT', false),
  ('5015', 'Gateway Fee Input VAT (7.5%)', 'expense', 'DEBIT', false),
  ('5020', 'Payout / Bank Transfer Fee Expense', 'expense', 'DEBIT', false)
ON CONFLICT (code) DO NOTHING;

-- =========================================================================
-- 2. fee_schedules (Effective-dated, outcome-independent, 10,000 bps invariant)
-- =========================================================================
CREATE TABLE IF NOT EXISTS fee_schedules (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  programme_version_id UUID NOT NULL,
  version_number INT NOT NULL CHECK (version_number >= 1),
  currency_code TEXT NOT NULL DEFAULT 'NGN' CHECK (currency_code = 'NGN'),
  gross_amount_kobo BIGINT NOT NULL CHECK (gross_amount_kobo > 0),
  lab_share_bps INT NOT NULL CHECK (lab_share_bps >= 0),
  institution_share_bps INT NOT NULL CHECK (institution_share_bps >= 0),
  ally_care_share_bps INT NOT NULL CHECK (ally_care_share_bps >= 0),
  tax_share_bps INT NOT NULL CHECK (tax_share_bps >= 0),
  rounding_recipient TEXT NOT NULL DEFAULT 'ALLY_CARE_FEE' CHECK (rounding_recipient IN ('ALLY_CARE_FEE', 'INSTITUTION_ALLOCATION')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'superseded')),
  effective_from_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_user_id UUID NOT NULL REFERENCES users(id),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_fee_split_sum_10000 CHECK (
    lab_share_bps + institution_share_bps + ally_care_share_bps + tax_share_bps = 10000
  ),
  CONSTRAINT uq_fee_schedules_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_fee_schedules_prog_ver UNIQUE (tenant_id, programme_version_id, version_number),
  CONSTRAINT fk_fee_schedules_prog_version FOREIGN KEY (tenant_id, programme_version_id)
    REFERENCES programme_versions(tenant_id, id)
);

CREATE OR REPLACE FUNCTION fn_guard_fee_schedule_freeze() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'active' AND (
    NEW.gross_amount_kobo IS DISTINCT FROM OLD.gross_amount_kobo
    OR NEW.lab_share_bps IS DISTINCT FROM OLD.lab_share_bps
    OR NEW.institution_share_bps IS DISTINCT FROM OLD.institution_share_bps
    OR NEW.ally_care_share_bps IS DISTINCT FROM OLD.ally_care_share_bps
    OR NEW.tax_share_bps IS DISTINCT FROM OLD.tax_share_bps
    OR NEW.rounding_recipient IS DISTINCT FROM OLD.rounding_recipient
    OR NEW.currency_code IS DISTINCT FROM OLD.currency_code
  ) THEN
    RAISE EXCEPTION 'IMMUTABLE_RECORD: active fee_schedules figures cannot be modified; create a new version';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_fee_schedules_freeze_active ON fee_schedules;
CREATE TRIGGER trg_fee_schedules_freeze_active
  BEFORE UPDATE ON fee_schedules
  FOR EACH ROW EXECUTE FUNCTION fn_guard_fee_schedule_freeze();

-- =========================================================================
-- 3. invoices (Server-computed kobo amounts; acyclic `student_user_id`)
-- =========================================================================
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  student_id UUID NOT NULL,
  student_user_id UUID REFERENCES users(id),
  programme_version_id UUID NOT NULL,
  fee_schedule_id UUID NOT NULL,
  currency_code TEXT NOT NULL DEFAULT 'NGN' CHECK (currency_code = 'NGN'),
  gross_amount_kobo BIGINT NOT NULL CHECK (gross_amount_kobo > 0),
  waiver_amount_kobo BIGINT NOT NULL DEFAULT 0 CHECK (waiver_amount_kobo >= 0),
  total_due_kobo BIGINT NOT NULL CHECK (total_due_kobo >= 0),
  waiver_funding_source TEXT,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN (
    'unpaid',
    'verification_pending',
    'verified_paid',
    'waived',
    'refunded_partial',
    'refunded_full',
    'payment_mismatch'
  )),
  idempotency_key TEXT,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_invoices_due_math CHECK (total_due_kobo = gross_amount_kobo - waiver_amount_kobo),
  CONSTRAINT uq_invoices_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT fk_invoices_student FOREIGN KEY (tenant_id, student_id)
    REFERENCES students(tenant_id, id),
  CONSTRAINT fk_invoices_prog_version FOREIGN KEY (tenant_id, programme_version_id)
    REFERENCES programme_versions(tenant_id, id),
  CONSTRAINT fk_invoices_fee_schedule FOREIGN KEY (tenant_id, fee_schedule_id)
    REFERENCES fee_schedules(tenant_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_invoices_idempotency
  ON invoices(tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- =========================================================================
-- 4. payment_transactions (Hosted checkout only; ZERO PAN/CVV/PIN columns!)
-- =========================================================================
CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  invoice_id UUID NOT NULL,
  student_user_id UUID REFERENCES users(id),
  provider_code TEXT NOT NULL CHECK (provider_code IN (
    'sandbox_paystack',
    'sandbox_monnify',
    'sandbox_flutterwave',
    'sandbox_remita'
  )),
  provider_reference TEXT NOT NULL UNIQUE,
  hosted_checkout_url TEXT NOT NULL,
  currency_code TEXT NOT NULL DEFAULT 'NGN' CHECK (currency_code = 'NGN'),
  expected_amount_kobo BIGINT NOT NULL CHECK (expected_amount_kobo > 0),
  captured_amount_kobo BIGINT CHECK (captured_amount_kobo IS NULL OR captured_amount_kobo >= 0),
  gateway_fee_kobo BIGINT NOT NULL DEFAULT 0 CHECK (gateway_fee_kobo >= 0),
  gateway_vat_kobo BIGINT NOT NULL DEFAULT 0 CHECK (gateway_vat_kobo >= 0),
  status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN (
    'initiated',
    'verification_pending',
    'verified_paid',
    'amount_mismatch',
    'failed'
  )),
  idempotency_key TEXT,
  verified_at_utc TIMESTAMPTZ,
  version INT NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_payment_txns_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT fk_payment_txns_invoice FOREIGN KEY (tenant_id, invoice_id)
    REFERENCES invoices(tenant_id, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_payment_txns_idempotency
  ON payment_transactions(tenant_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- =========================================================================
-- 5. webhook_events (Strictly append-only replay & signature audit log)
-- =========================================================================
CREATE TABLE IF NOT EXISTS webhook_events (
  id UUID PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id),
  provider_code TEXT NOT NULL,
  provider_event_id TEXT NOT NULL,
  provider_reference TEXT,
  signature_valid BOOLEAN NOT NULL,
  payload_sha256 TEXT NOT NULL,
  processing_status TEXT NOT NULL CHECK (processing_status IN (
    'processed',
    'duplicate_ignored',
    'invalid_signature',
    'amount_mismatch',
    'unknown_reference'
  )),
  received_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_webhook_provider_event UNIQUE (provider_code, provider_event_id)
);

DROP TRIGGER IF EXISTS trg_webhook_events_immutable ON webhook_events;
CREATE TRIGGER trg_webhook_events_immutable
  BEFORE UPDATE OR DELETE ON webhook_events
  FOR EACH ROW EXECUTE FUNCTION fn_reject_mutation();

-- =========================================================================
-- 6. ledger_journals & 7. ledger_entries (Balanced, Immutable Double-Entry!)
-- =========================================================================
CREATE TABLE IF NOT EXISTS ledger_journals (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  source_event_type TEXT NOT NULL,
  source_event_id TEXT NOT NULL,
  reversal_of_journal_id UUID,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'posted')),
  description TEXT NOT NULL,
  posted_by_user_id UUID REFERENCES users(id),
  correlation_id UUID NOT NULL,
  posted_at_utc TIMESTAMPTZ,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_ledger_journals_tenant_id_id UNIQUE (tenant_id, id),
  CONSTRAINT uq_ledger_journals_source_event UNIQUE (tenant_id, source_event_type, source_event_id),
  CONSTRAINT fk_ledger_journals_reversal FOREIGN KEY (tenant_id, reversal_of_journal_id)
    REFERENCES ledger_journals(tenant_id, id)
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  journal_id UUID NOT NULL,
  account_code TEXT NOT NULL REFERENCES chart_of_accounts(code),
  component_tag TEXT NOT NULL CHECK (component_tag IN (
    'GROSS_AMOUNT',
    'TAXES_LEVIES',
    'GATEWAY_FEE',
    'LAB_PAYABLE',
    'ALLY_CARE_FEE',
    'INSTITUTION_ALLOCATION',
    'REFUNDS_ADJUSTMENTS',
    'NET_SETTLEMENT'
  )),
  entry_side TEXT NOT NULL CHECK (entry_side IN ('DEBIT', 'CREDIT')),
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  counterparty_ref TEXT NOT NULL,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_ledger_entries_journal FOREIGN KEY (tenant_id, journal_id)
    REFERENCES ledger_journals(tenant_id, id)
);

-- Posted journal immutability trigger
CREATE OR REPLACE FUNCTION fn_guard_posted_journal_immutable() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'IMMUTABLE_RECORD: ledger_journals cannot be deleted';
  END IF;
  IF OLD.status = 'posted' THEN
    RAISE EXCEPTION 'IMMUTABLE_RECORD: posted ledger_journals cannot be modified; post a compensating reversal';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ledger_journals_immutable ON ledger_journals;
CREATE TRIGGER trg_ledger_journals_immutable
  BEFORE UPDATE OR DELETE ON ledger_journals
  FOR EACH ROW EXECUTE FUNCTION fn_guard_posted_journal_immutable();

DROP TRIGGER IF EXISTS trg_ledger_entries_immutable ON ledger_entries;
CREATE TRIGGER trg_ledger_entries_immutable
  BEFORE UPDATE OR DELETE ON ledger_entries
  FOR EACH ROW EXECUTE FUNCTION fn_reject_mutation();

-- Deferred double-entry balance trigger: SUM(DEBIT) == SUM(CREDIT) with >= 2 lines!
CREATE OR REPLACE FUNCTION fn_assert_journal_balanced() RETURNS trigger AS $$
DECLARE
  v_journal_id UUID;
  v_status TEXT;
  v_debit_sum BIGINT;
  v_credit_sum BIGINT;
  v_line_count INT;
BEGIN
  IF TG_TABLE_NAME = 'ledger_entries' THEN
    v_journal_id := NEW.journal_id;
  ELSE
    v_journal_id := NEW.id;
  END IF;

  SELECT status INTO v_status FROM ledger_journals WHERE id = v_journal_id;

  IF v_status = 'posted' THEN
    SELECT
      COALESCE(SUM(CASE WHEN entry_side = 'DEBIT' THEN amount_kobo ELSE 0 END), 0),
      COALESCE(SUM(CASE WHEN entry_side = 'CREDIT' THEN amount_kobo ELSE 0 END), 0),
      COUNT(*)
    INTO v_debit_sum, v_credit_sum, v_line_count
    FROM ledger_entries
    WHERE journal_id = v_journal_id;

    IF v_line_count < 2 OR v_debit_sum = 0 OR v_debit_sum <> v_credit_sum THEN
      RAISE EXCEPTION 'ERR_LEDGER_IMBALANCE: journal % unbalanced (lines=%, dr=%, cr=%)',
        v_journal_id, v_line_count, v_debit_sum, v_credit_sum
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ledger_journals_balanced ON ledger_journals;
CREATE CONSTRAINT TRIGGER trg_ledger_journals_balanced
  AFTER INSERT OR UPDATE OF status ON ledger_journals
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION fn_assert_journal_balanced();

DROP TRIGGER IF EXISTS trg_ledger_entries_balanced ON ledger_entries;
CREATE CONSTRAINT TRIGGER trg_ledger_entries_balanced
  AFTER INSERT ON ledger_entries
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION fn_assert_journal_balanced();

-- =========================================================================
-- 8. refund_requests (Maker/Checker dual control SoD)
-- =========================================================================
CREATE TABLE IF NOT EXISTS refund_requests (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  invoice_id UUID NOT NULL,
  payment_transaction_id UUID NOT NULL,
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'approved', 'rejected')),
  maker_user_id UUID NOT NULL REFERENCES users(id),
  checker_user_id UUID REFERENCES users(id),
  reversal_journal_id UUID,
  decision_note TEXT,
  decided_at_utc TIMESTAMPTZ,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_refunds_invoice FOREIGN KEY (tenant_id, invoice_id)
    REFERENCES invoices(tenant_id, id),
  CONSTRAINT fk_refunds_txn FOREIGN KEY (tenant_id, payment_transaction_id)
    REFERENCES payment_transactions(tenant_id, id),
  CONSTRAINT fk_refunds_journal FOREIGN KEY (tenant_id, reversal_journal_id)
    REFERENCES ledger_journals(tenant_id, id)
);

CREATE OR REPLACE FUNCTION fn_guard_maker_checker_sod() RETURNS trigger AS $$
BEGIN
  IF NEW.checker_user_id IS NOT NULL AND NEW.checker_user_id = NEW.maker_user_id THEN
    RAISE EXCEPTION 'DUAL_CONTROL_VIOLATION: checker cannot be the same user as maker'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_refund_requests_maker_checker_sod ON refund_requests;
CREATE TRIGGER trg_refund_requests_maker_checker_sod
  BEFORE INSERT OR UPDATE ON refund_requests
  FOR EACH ROW EXECUTE FUNCTION fn_guard_maker_checker_sod();

-- =========================================================================
-- 9. reconciliation_exceptions & 10. settlement_batches (0-kobo payout gate!)
-- =========================================================================
CREATE TABLE IF NOT EXISTS reconciliation_exceptions (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  category TEXT NOT NULL CHECK (category IN (
    'missing_webhook',
    'duplicate_webhook',
    'amount_mismatch',
    'fee_variance',
    'delayed_settlement',
    'chargeback_dispute'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  variance_kobo BIGINT NOT NULL,
  provider_reference TEXT,
  statement_sha256 TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolution_journal_id UUID,
  maker_user_id UUID NOT NULL REFERENCES users(id),
  checker_user_id UUID REFERENCES users(id),
  resolved_at_utc TIMESTAMPTZ,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_recon_exc_journal FOREIGN KEY (tenant_id, resolution_journal_id)
    REFERENCES ledger_journals(tenant_id, id)
);

DROP TRIGGER IF EXISTS trg_recon_exceptions_sod ON reconciliation_exceptions;
CREATE TRIGGER trg_recon_exceptions_sod
  BEFORE INSERT OR UPDATE ON reconciliation_exceptions
  FOR EACH ROW EXECUTE FUNCTION fn_guard_maker_checker_sod();

CREATE TABLE IF NOT EXISTS settlement_batches (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  batch_ref TEXT NOT NULL,
  period_start_utc TIMESTAMPTZ NOT NULL,
  period_end_utc TIMESTAMPTZ NOT NULL,
  statement_sha256 TEXT NOT NULL,
  expected_net_kobo BIGINT NOT NULL,
  bank_net_kobo BIGINT NOT NULL,
  variance_kobo BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open_exceptions', 'balanced', 'approved_payout')),
  maker_user_id UUID NOT NULL REFERENCES users(id),
  checker_user_id UUID REFERENCES users(id),
  approved_at_utc TIMESTAMPTZ,
  created_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_settlement_batches_tenant_ref UNIQUE (tenant_id, batch_ref),
  CONSTRAINT chk_settlement_zero_variance_to_approve CHECK (
    status <> 'approved_payout' OR variance_kobo = 0
  )
);

DROP TRIGGER IF EXISTS trg_settlement_batches_sod ON settlement_batches;
CREATE TRIGGER trg_settlement_batches_sod
  BEFORE INSERT OR UPDATE ON settlement_batches
  FOR EACH ROW EXECUTE FUNCTION fn_guard_maker_checker_sod();

-- Query-pattern indexes (leading with tenant_id)
CREATE INDEX IF NOT EXISTS idx_fee_schedules_tenant_prog ON fee_schedules(tenant_id, programme_version_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant_student_user ON invoices(tenant_id, student_user_id) WHERE student_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payment_txns_tenant_invoice ON payment_transactions(tenant_id, invoice_id);
CREATE INDEX IF NOT EXISTS idx_ledger_journals_tenant_posted ON ledger_journals(tenant_id, posted_at_utc DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_tenant_journal ON ledger_entries(tenant_id, journal_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_tenant_acct ON ledger_entries(tenant_id, account_code);
CREATE INDEX IF NOT EXISTS idx_refund_requests_tenant_invoice ON refund_requests(tenant_id, invoice_id);
CREATE INDEX IF NOT EXISTS idx_recon_exc_tenant_status ON reconciliation_exceptions(tenant_id, status, severity);

-- =========================================================================
-- FORCE ROW LEVEL SECURITY Across ALL 10 Phase 4 Tables (37/37 Total!)
-- =========================================================================

-- 1. chart_of_accounts (global read for authenticated context)
ALTER TABLE chart_of_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE chart_of_accounts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS coa_select ON chart_of_accounts;
DROP POLICY IF EXISTS coa_write ON chart_of_accounts;
CREATE POLICY coa_select ON chart_of_accounts FOR SELECT
  USING (COALESCE(current_setting('app.current_role', true), '') <> '');
CREATE POLICY coa_write ON chart_of_accounts FOR ALL
  USING (current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER'))
  WITH CHECK (current_setting('app.current_role', true) IN ('OPS_SUPER_ADMIN', 'SYSTEM_WORKER'));

-- 2. fee_schedules
ALTER TABLE fee_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_schedules FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS fee_sched_select ON fee_schedules;
DROP POLICY IF EXISTS fee_sched_insert ON fee_schedules;
DROP POLICY IF EXISTS fee_sched_update ON fee_schedules;
CREATE POLICY fee_sched_select ON fee_schedules FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND COALESCE(current_setting('app.current_role', true), '') <> ''
  );
CREATE POLICY fee_sched_insert ON fee_schedules FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );
CREATE POLICY fee_sched_update ON fee_schedules FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'SYSTEM_WORKER')
  );

-- 3. invoices
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS invoices_select ON invoices;
DROP POLICY IF EXISTS invoices_insert ON invoices;
DROP POLICY IF EXISTS invoices_update ON invoices;
CREATE POLICY invoices_select ON invoices FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'UNI_FINANCE_OBSERVER', 'UNI_PROG_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'STUDENT' AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    )
  );
CREATE POLICY invoices_insert ON invoices FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_FINANCE', 'UNI_PROG_ADMIN', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'STUDENT' AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    )
  );
CREATE POLICY invoices_update ON invoices FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );

-- 4. payment_transactions
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pay_txns_select ON payment_transactions;
DROP POLICY IF EXISTS pay_txns_insert ON payment_transactions;
DROP POLICY IF EXISTS pay_txns_update ON payment_transactions;
CREATE POLICY pay_txns_select ON payment_transactions FOR SELECT
  USING (
    -- Webhook ingress resolves tenant_id strictly from globally unique provider_reference
    -- under internal SYSTEM_WORKER before binding transaction-local app.current_tenant_id.
    current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND (
        current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'QA_AUDITOR')
        OR (current_setting('app.current_role', true) = 'STUDENT' AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
      )
    )
  );
CREATE POLICY pay_txns_insert ON payment_transactions FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND (
      current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
      OR (current_setting('app.current_role', true) = 'STUDENT' AND student_user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
    )
  );
CREATE POLICY pay_txns_update ON payment_transactions FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );

-- 5. webhook_events (append-only; SYSTEM_WORKER inserts during webhook ingress)
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS webhook_events_select ON webhook_events;
DROP POLICY IF EXISTS webhook_events_insert ON webhook_events;
CREATE POLICY webhook_events_select ON webhook_events FOR SELECT
  USING (
    current_setting('app.current_role', true) = 'SYSTEM_WORKER'
    OR (
      tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
      AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'QA_AUDITOR')
    )
  );
CREATE POLICY webhook_events_insert ON webhook_events FOR INSERT
  WITH CHECK (current_setting('app.current_role', true) = 'SYSTEM_WORKER');

-- 6. ledger_journals
ALTER TABLE ledger_journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_journals FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ledger_journals_select ON ledger_journals;
DROP POLICY IF EXISTS ledger_journals_insert ON ledger_journals;
DROP POLICY IF EXISTS ledger_journals_update ON ledger_journals;
CREATE POLICY ledger_journals_select ON ledger_journals FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'UNI_FINANCE_OBSERVER', 'SYSTEM_WORKER')
  );
CREATE POLICY ledger_journals_insert ON ledger_journals FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );
CREATE POLICY ledger_journals_update ON ledger_journals FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );

-- 7. ledger_entries (strictly append-only)
ALTER TABLE ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_entries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ledger_entries_select ON ledger_entries;
DROP POLICY IF EXISTS ledger_entries_insert ON ledger_entries;
CREATE POLICY ledger_entries_select ON ledger_entries FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'UNI_FINANCE_OBSERVER', 'SYSTEM_WORKER')
  );
CREATE POLICY ledger_entries_insert ON ledger_entries FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );

-- 8. refund_requests
ALTER TABLE refund_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE refund_requests FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS refund_requests_select ON refund_requests;
DROP POLICY IF EXISTS refund_requests_insert ON refund_requests;
DROP POLICY IF EXISTS refund_requests_update ON refund_requests;
CREATE POLICY refund_requests_select ON refund_requests FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER')
  );
CREATE POLICY refund_requests_insert ON refund_requests FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );
CREATE POLICY refund_requests_update ON refund_requests FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );

-- 9. reconciliation_exceptions
ALTER TABLE reconciliation_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reconciliation_exceptions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS recon_exc_select ON reconciliation_exceptions;
DROP POLICY IF EXISTS recon_exc_insert ON reconciliation_exceptions;
DROP POLICY IF EXISTS recon_exc_update ON reconciliation_exceptions;
CREATE POLICY recon_exc_select ON reconciliation_exceptions FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'SYSTEM_WORKER')
  );
CREATE POLICY recon_exc_insert ON reconciliation_exceptions FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );
CREATE POLICY recon_exc_update ON reconciliation_exceptions FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );

-- 10. settlement_batches
ALTER TABLE settlement_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlement_batches FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS settlement_batches_select ON settlement_batches;
DROP POLICY IF EXISTS settlement_batches_insert ON settlement_batches;
DROP POLICY IF EXISTS settlement_batches_update ON settlement_batches;
CREATE POLICY settlement_batches_select ON settlement_batches FOR SELECT
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'OPS_SUPER_ADMIN', 'QA_AUDITOR', 'UNI_FINANCE_OBSERVER', 'SYSTEM_WORKER')
  );
CREATE POLICY settlement_batches_insert ON settlement_batches FOR INSERT
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );
CREATE POLICY settlement_batches_update ON settlement_batches FOR UPDATE
  USING (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  )
  WITH CHECK (
    tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
    AND current_setting('app.current_role', true) IN ('OPS_FINANCE', 'SYSTEM_WORKER')
  );

-- =========================================================================
-- Least-Privilege Grants for Phase 4 Tables (`ally_app_rw` ONLY; ZERO DELETE!)
-- =========================================================================
GRANT SELECT ON chart_of_accounts TO ally_app_rw;
GRANT SELECT, INSERT, UPDATE ON
  fee_schedules,
  invoices,
  payment_transactions,
  ledger_journals,
  refund_requests,
  reconciliation_exceptions,
  settlement_batches
TO ally_app_rw;
-- Strictly append-only on `webhook_events` and `ledger_entries` (NO UPDATE/DELETE!)
GRANT SELECT, INSERT ON webhook_events, ledger_entries TO ally_app_rw;
