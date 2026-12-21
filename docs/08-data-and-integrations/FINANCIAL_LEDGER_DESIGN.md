# Ally Care — Immutable Double-Entry Financial Ledger Design

| Field | Value |
|---|---|
| **Document ID** | `DAT-008` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Finance & Data Engineering Lead |
| **Source References** | `SRC-001` (Sections 3, 9, 12, 16) |
| **Dependencies** | [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md), [`../02-business-strategy/REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md), [`../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md) |

> **Tax & Accounting Disclaimer:** Account classifications, revenue-recognition timing (agent vs. principal), VAT applicability, WHT deductions, and EMTL/stamp duty treatments below are engineering ledger structures **subject to written confirmation by a qualified Nigerian Chartered Accountant / Tax Practitioner** prior to live invoicing (`FIN-001`).

---

## 1. Core Ledger Invariants

1. **Balanced Double-Entry Mandatory:** Every journal MUST satisfy **`SUM(DEBIT amount_kobo) == SUM(CREDIT amount_kobo)`** with at least `2` lines before database `COMMIT` (`FR-043`, `NFR-017`).
2. **Integer Minor Units Only:** `amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0)` with explicit `entry_side IN ('DEBIT', 'CREDIT')` — zero floating-point types and zero ambiguous negative signs.
3. **Immutable Posted Records:** Once `ledger_journals.status = 'posted'`, neither `ledger_journals` nor `ledger_entries` may ever be `UPDATE`d or `DELETE`d (enforced via revoked DB grants + `BEFORE UPDATE OR DELETE` trigger). Corrections, refunds, chargebacks, and adjustments post **new compensating reversal journals** linking `reversal_of_journal_id`.
4. **Canonical 8-Component Taxonomy (`BUS-006`):** Every entry tags one of: `GROSS_AMOUNT`, `TAXES_LEVIES`, `GATEWAY_FEE`, `LAB_PAYABLE`, `ALLY_CARE_FEE`, `INSTITUTION_ALLOCATION`, `REFUNDS_ADJUSTMENTS`, or `NET_SETTLEMENT`.
5. **Ring-Fenced Pass-Through Separation:** Funds owed to partner labs, institutions, confirmatory reserves, or tax authorities stay in **dedicated liability accounts and segregated bank accounts (`1010`)**, strictly separated from Ally Care operating cash (`1030`).
6. **Zero Outcome-Linked Pricing:** Fee schedules contain zero columns, rules, or joins referencing clinical outcomes (`WNT-002`).

---

## 2. Canonical Chart of Accounts (`chart_of_accounts`)

| Code | Account Name | Type | Normal Bal | Pass-Through? | Purpose |
|---|---|---|---|---|---|
| `1010` | **Ring-Fenced Settlement Cash** | `asset` | `DEBIT` | Yes | Dedicated bank account holding PSP deposits pending payout |
| `1020` | **PSP Settlement Receivable** | `asset` | `DEBIT` | Yes | Verified in-transit funds held by PSP prior to bank sweep |
| `1030` | **Ally Care Operating Cash** | `asset` | `DEBIT` | No | Unrestricted Ally Care cash (receives earned net fees only) |
| `1040` | **Sponsor / Waiver Receivable** | `asset` | `DEBIT` | Yes | Committed subsidy owed by institution/sponsor for waived cohorts |
| `2000` | **Unearned Screening Receipts Clearing** | `liability` | `CREDIT` | Yes | Gross collected receipt awaiting split accrual / service rule |
| `2010` | **Partner Lab Payable** *(sub-ledger by `lab_id`)* | `liability` | `CREDIT` | Yes | Outcome-independent fee owed to partner lab |
| `2020` | **Institution Allocation Payable** *(sub-ledger by `tenant_id`)* | `liability` | `CREDIT` | Yes | Optional contracted institutional share (`₦0` if uncontracted) |
| `2030` | **Confirmatory Reserve Pool Liability** | `liability` | `CREDIT` | Yes | Ring-fenced Option A neutral reserve (`₦0` Ally Care profit!) |
| `2040` | **Taxes & Statutory Levies Payable** | `liability` | `CREDIT` | Yes | Output VAT / WHT reserved for statutory remittance (*confirm rules*) |
| `2050` | **Refund Liability Payable** | `liability` | `CREDIT` | Yes | Approved refunds awaiting PSP/bank disbursement |
| `2060` | **Chargeback / Dispute Suspense** | `liability` | `CREDIT` | Yes | Disputed funds temporarily held during investigation |
| `4010` | **Ally Care Coordination Fee Revenue** | `revenue` | `CREDIT` | No | Platform coordination fee (outcome-independent) |
| `4090` | **Refunds & Adjustments (Contra-Revenue)** | `contra_revenue` | `DEBIT` | No | Reversals reducing Ally Care earned fee on refund |
| `5010` | **Gateway Processing Fee Expense** | `expense` | `DEBIT` | No | Base PSP fee (if platform-borne; pass-through if payer-borne) |
| `5015` | **Gateway Fee Input VAT (7.5%)** | `expense` / `asset` | `DEBIT` | No | 7.5% VAT charged on PSP fee *(confirm input-VAT recoverability)* |
| `5020` | **Payout / Bank Transfer Fee Expense** | `expense` | `DEBIT` | No | NIBSS/bulk payout fees (contracted bearer) |

---

## 3. Core Ledger Schema & Deferred Balance Trigger Blueprint

The 6 core accounting tables (`fee_schedules`, `ledger_journals`, `ledger_entries`, `chart_of_accounts`, `refund_requests`, `settlement_batches`) are fully defined in [`DATA_DICTIONARY.md`](DATA_DICTIONARY.md) §10. Below is the **conceptual PostgreSQL enforcement pattern** guaranteeing zero unbalanced journals can ever commit:

```sql
-- Conceptual PostgreSQL Blueprint (Documentation Only — NOT an executable migration)
CREATE FUNCTION fn_assert_journal_balanced() RETURNS trigger AS $$
DECLARE
    v_journal_id   UUID;
    v_status       TEXT;
    v_debit_sum    BIGINT;
    v_credit_sum   BIGINT;
    v_line_count   INT;
BEGIN
    v_journal_id := COALESCE(NEW.journal_id, NEW.id);
    SELECT status INTO v_status FROM ledger_journals WHERE id = v_journal_id;

    IF v_status = 'posted' THEN
        SELECT
            COALESCE(SUM(CASE WHEN entry_side = 'DEBIT'  THEN amount_kobo ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN entry_side = 'CREDIT' THEN amount_kobo ELSE 0 END), 0),
            COUNT(*)
        INTO v_debit_sum, v_credit_sum, v_line_count
        FROM ledger_entries
        WHERE journal_id = v_journal_id;

        IF v_line_count < 2 OR v_debit_sum = 0 OR v_debit_sum <> v_credit_sum THEN
            RAISE EXCEPTION 'ERR_LEDGER_IMBALANCE: journal % (lines=%, dr=%, cr=%)',
                v_journal_id, v_line_count, v_debit_sum, v_credit_sum;
        END IF;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Declared as CONSTRAINT TRIGGER ... DEFERRABLE INITIALLY DEFERRED
-- on ledger_journals (after UPDATE status -> 'posted') and ledger_entries (after INSERT).
```

**Odd-Kobo Percentage Rounding Rule (`NFR-017`):** When `fee_schedules` uses basis-point splits (`*_bps` summing to `10000`), calculate each share using `floor(gross_kobo * bps / 10000)` and assign any deterministic remainder (`1–2` kobo) explicitly to a designated contract rounding account (e.g., `ALLY_CARE_FEE` or `INSTITUTION_ALLOCATION`, documented in the fee schedule) so `SUM(shares) === gross_kobo` down to the exact single kobo.

---

## 4. Full Worked Synthetic Accounting Example

> [!WARNING]
> **SYNTHETIC EXAMPLE — NOT A DEFAULT, QUOTED, OR PROPOSED PRICE (`DEC-004`, `WNT-003`):**
> The figures below (**`₦20,000.00` = `2,000,000 kobo`** gross, illustrative non-`30/70` split) exist **solely to prove double-entry arithmetic down to `0 kobo` variance**. Never hardcode or quote these values as Ally Care or national benchmark pricing.
> - **Illustrative PSP Formula (Paystack local benchmark, platform-borne):** `1.5% × ₦20,000 + ₦100 = ₦400.00` (`40,000 kobo`) + **`7.5% VAT = ₦30.00` (`3,000 kobo`)** → Total GW deduction = **`₦430.00` (`43,000 kobo`)**.
> - **Illustrative Split:** `LAB_PAYABLE` = `₦12,000.00` (`1,200,000`) · `INSTITUTION_ALLOCATION` = `₦3,700.00` (`370,000`) · `ALLY_CARE_FEE` (pre-tax) = `₦4,000.00` (`400,000`) · Illustrative Output Tax on Ally Care Fee *(verify!)* = `₦300.00` (`30,000`). **Check:** `1,200,000 + 370,000 + 400,000 + 30,000 = 2,000,000 kobo`.

### 4.1 Event 1 — Verified Payment Collection (`JRN-SYN-001`)
*Triggered by signed webhook / S2S verify (`source_event_type = 'payment_verified'`).*

| Side | Account | Component | Counterparty | Debit (kobo) | Credit (kobo) |
|---|---|---|---|---:|---:|
| `DEBIT` | `1020` PSP Settlement Receivable | `NET_SETTLEMENT` | `psp:example` | `1,957,000` | — |
| `DEBIT` | `5010` Gateway Fee Expense | `GATEWAY_FEE` | `psp:example` | `40,000` | — |
| `DEBIT` | `5015` Gateway Fee Input VAT (7.5%) | `TAXES_LEVIES` | `psp:example` | `3,000` | — |
| `CREDIT` | `2000` Unearned Receipts Clearing | `GROSS_AMOUNT` | `invoice:SYN-01` | — | `2,000,000` |
| **Total** | | | | **`2,000,000`** | **`2,000,000`** |

### 4.2 Event 2 — Contract Split Accrual (`JRN-SYN-002`)
*Splits gross receipt cleanly into ring-fenced liabilities, tax reserve, and platform revenue.*

| Side | Account | Component | Counterparty | Debit (kobo) | Credit (kobo) |
|---|---|---|---|---:|---:|
| `DEBIT` | `2000` Unearned Receipts Clearing | `GROSS_AMOUNT` | `invoice:SYN-01` | `2,000,000` | — |
| `CREDIT` | `2010` Partner Lab Payable | `LAB_PAYABLE` | `lab:SYN-A` | — | `1,200,000` |
| `CREDIT` | `2020` Institution Allocation Payable | `INSTITUTION_ALLOCATION` | `tenant:SYN-U` | — | `370,000` |
| `CREDIT` | `4010` Ally Care Coordination Fee Revenue | `ALLY_CARE_FEE` | `ally_care` | — | `400,000` |
| `CREDIT` | `2040` Taxes & Statutory Levies Payable | `TAXES_LEVIES` | `firs_reserve` | — | `30,000` |
| **Total** | | | | **`2,000,000`** | **`2,000,000`** |

### 4.3 Event 3 — PSP Bank Sweep to Ring-Fenced Cash (`JRN-SYN-003`)
*When PSP deposits T+1/same-day batch into Ally Care's segregated Settlement Account.*

| Side | Account | Component | Debit (kobo) | Credit (kobo) |
|---|---|---|---:|---:|
| `DEBIT` | `1010` Ring-Fenced Settlement Cash | `NET_SETTLEMENT` | `1,957,000` | — |
| `CREDIT` | `1020` PSP Settlement Receivable | `NET_SETTLEMENT` | — | `1,957,000` |
| **Total** | | | **`1,957,000`** | **`1,957,000`** |

### 4.4 Event 4A — Dual-Approved Partial Refund (`25%` = `₦5,000.00` = `500,000 kobo`)
*`JRN-SYN-004` (`reversal_of_journal_id = JRN-SYN-002`) — proportionally unwinds every split without mutating `JRN-SYN-001` or `JRN-SYN-002`!*

| Side | Account | Component | Debit (kobo) | Credit (kobo) |
|---|---|---|---:|---:|
| `DEBIT` | `2010` Partner Lab Payable (`25%` of `1,200,000`) | `REFUNDS_ADJUSTMENTS` | `300,000` | — |
| `DEBIT` | `2020` Institution Allocation Payable (`25%` of `370,000`) | `REFUNDS_ADJUSTMENTS` | `92,500` | — |
| `DEBIT` | `4090` Refunds & Adjustments (Contra-Rev, `25%` of `400,000`) | `REFUNDS_ADJUSTMENTS` | `100,000` | — |
| `DEBIT` | `2040` Taxes & Levies Payable (`25%` of `30,000`) | `TAXES_LEVIES` | `7,500` | — |
| `CREDIT` | `2050` Refund Liability Payable | `REFUNDS_ADJUSTMENTS` | — | `500,000` |
| **Total** | | | **`500,000`** | **`500,000`** |

*Upon confirmed PSP/bank refund disbursement (`JRN-SYN-005`):* `DR 2050 Refund Liability Payable = 500,000` / `CR 1010 Ring-Fenced Settlement Cash = 500,000`.

### 4.5 Event 4B — Alternative Scenario: Full Refund (`100%` = `₦20,000.00` = `2,000,000 kobo`)
*Shown standalone on an un-refunded identical transaction (`JRN-SYN-FULL` reversing `JRN-SYN-002`):*
- `DR 2010 Partner Lab Payable` `1,200,000` · `DR 2020 Institution Allocation` `370,000` · `DR 4090 Contra-Revenue` `400,000` · `DR 2040 Taxes Payable` `30,000` / `CR 2050 Refund Liability` `2,000,000`.
- **PSP Fee Note:** Most Nigerian PSPs do **not** refund the `43,000 kobo` gateway fee + VAT on refunded transactions. Therefore Ally Care's contract must define whether the `43,000` kobo stays absorbed in `5010/5015` (funded from operating cash) or is deducted per disclosed cancellation terms.

### 4.6 Event 5 — Net Settlement Payouts & Earned Fee Sweep (Post-Event 4A Partial Refund)
*Balances remaining after Event 4A: Lab = `900,000` · Institution = `277,500` · Output Tax Reserve = `22,500` · Ally Earned Net Fee (less `43,000` GW fee borne) = `257,000`.*

| Journal | Debit Account | Credit Account | Amount (kobo) | Amount (NGN) |
|---|---|---|---:|---:|
| `JRN-SYN-006` | `2010` Partner Lab Payable | `1010` Ring-Fenced Settlement Cash | `900,000` | `₦9,000.00` |
| `JRN-SYN-007` | `2020` Institution Allocation Payable | `1010` Ring-Fenced Settlement Cash | `277,500` | `₦2,775.00` |
| `JRN-SYN-008` | `1030` Ally Care Operating Cash | `1010` Ring-Fenced Settlement Cash | `257,000` | `₦2,570.00` |

**Final Closing Cash Reconciliation Check (`1010 Ring-Fenced Settlement Cash`):**
`1,957,000 (deposit) − 500,000 (partial refund) − 900,000 (lab payout) − 277,500 (institution payout) − 257,000 (earned net fee sweep) = 22,500 kobo (₦225.00)`
**Remaining Open Liability (`2040 Taxes & Levies Payable`):** `30,000 − 7,500 = 22,500 kobo (₦225.00)`.
**Residual Unreconciled Variance:** **`0 kobo (₦0.00)`**.

---

## 5. Sub-Ledger Reporting Queries (Conceptual)

- **Partner Lab Payable Statement:** `SUM(CREDIT - DEBIT)` on `ledger_entries` WHERE `account_code = '2010'` AND `counterparty_id = :lab_id` grouped by `tenant_id` and `settlement_batch_id`.
- **Institution Allocation Statement:** Same query on `account_code = '2020'` scoped to `tenant_id`.
- **Trial Balance Integrity Check (Run Nightly & Pre-Close):** `SELECT SUM(CASE WHEN entry_side='DEBIT' THEN amount_kobo ELSE -amount_kobo END) FROM ledger_entries` — **MUST equal `0` across every tenant and globally**. Any non-zero value fires a `CRITICAL` security/integrity incident immediately.

---

## 6. Cross-References

- Payment gateway checkout & webhook security: [`PAYMENT_ARCHITECTURE.md`](PAYMENT_ARCHITECTURE.md)
- 3-way reconciliation & discrepancy resolution: [`FINANCIAL_RECONCILIATION.md`](FINANCIAL_RECONCILIATION.md)
- Financial controls & Segregation of Duties: [`../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md)
