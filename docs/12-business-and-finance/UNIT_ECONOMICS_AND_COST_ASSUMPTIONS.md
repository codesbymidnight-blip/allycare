# Ally Care — Unit Economics and Cost Assumptions (`FIN-002`)

| Field | Value |
|---|---|
| **Document ID** | `FIN-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Finance & Strategy Lead |
| **Source References** | `SRC-001` (Sections 2, 9, 12, 18); payment gateway fee benchmarks summarised from project research (record full source URLs in [`RESEARCH_SOURCE_REGISTER.md`](../01-market-research/RESEARCH_SOURCE_REGISTER.md)) |
| **Dependencies** | [`REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md), [`PRICING_FRAMEWORK.md`](../02-business-strategy/PRICING_FRAMEWORK.md), [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](FINANCIAL_CONTROLS_AND_GOVERNANCE.md) |

---

## 1. Purpose & Anti-Fabrication Rule

This document is a **decision-ready unit-economics framework and cost-driver worksheet** for Ally Care's bootstrapped launch.

> [!IMPORTANT]
> **No Fabricated Forecasts:** Rather than inventing speculative 3-year revenue projections, assumed market-capture percentages, or historic AE-FUNAI prices (`DEC-004`), unknown inputs are explicitly marked **`[TO BE POPULATED]`**. Populate them only with **signed vendor quotes, actual pilot lab pricing, and verified operating invoices**.

---

## 2. Verified Nigerian Payment Gateway Fee Benchmarks

*The table below reflects published baseline local-transaction fee benchmarks gathered during project research. Always verify current live commercial terms, subaccount/split pricing, payout transfer fees, settlement timelines, and **7.5% VAT on gateway fees** directly with the selected provider before contracting.*

| Payment Gateway | Published Local Fee Benchmark | Fee Cap (Local) | VAT on Gateway Fee | Transfer / Payout Fee Note | Suitability Notes (`PROPOSED`) |
|---|---|---|---|---|---|
| **Paystack** | `1.5% + ₦100` *(₦100 waived for transactions under ₦2,500 per standard schedule — verify current terms)* | `₦2,000` | `+ 7.5% VAT` on fee | Confirm current NIBSS transfer/subaccount settlement fees | Strong developer DX, reliable webhooks, virtual accounts, well-suited as primary candidate |
| **Monnify** | `1.5%` | `₦2,000` | `+ 7.5% VAT` on fee | Confirm transfer/payout charges & reserved account terms | Competitive flat percentage (no +₦100 fixed component); strong virtual-account support |
| **Flutterwave** | `2.0%` *(verify current Nigerian local card/transfer tier)* | Verify contractual cap with provider | `+ 7.5% VAT` on fee | Confirm payout/split fee schedule | Useful secondary adapter option; check updated local fee schedule before launch |
| **Remita** | **Custom quote** (negotiated institutional/collection pricing) | Custom / per agreement | `+ 7.5% VAT` on fee (confirm exemption/rules) | Confirm TSA/public-sector settlement mechanics | Strongly consider where **federal/public tertiary institutions** require TSA / Remita RRR collection |

*Note: Exact fee borne by student vs. Ally Care vs. institution is configured per contract — never hidden ([`PRICING_FRAMEWORK.md`](../02-business-strategy/PRICING_FRAMEWORK.md)).*

### 2.1 Gateway Fee Formula Check (Example Math Helper — Algebraic Only)

Using generic placeholder variable **`G`** (`GROSS_AMOUNT` in NGN) — *no hardcoded price*:
- **Paystack** (local `G >= ₦2,500`): `Base Fee = min(0.015 × G + 100, 2000)` → `Total w/ VAT = Base Fee × 1.075`
- **Monnify** (local): `Base Fee = min(0.015 × G, 2000)` → `Total w/ VAT = Base Fee × 1.075`
- **Flutterwave** (local benchmark): `Base Fee = 0.020 × G` *(subject to any negotiated cap)* → `Total w/ VAT = Base Fee × 1.075`
- **Remita**: `Per signed quote` → `Total w/ VAT` per quote & Nigerian tax counsel confirmation.

*(Verify cap interaction with VAT directly on provider invoice: some providers cap the **base fee** at ₦2,000 and add 7.5% VAT = ₦2,150 total!)*

---

## 3. Per-Participant Variable Unit Economics Worksheet (`[TO BE POPULATED]`)

Complete one copy per institution/programme contract before approving a Fee Schedule Exhibit:

| Line Item | Variable Symbol | Unit Basis | Value (NGN) | Source / Evidence Required |
|---|---|---|---:|---|
| **Partner Lab Screening Cost** | `C_LAB_SCR` | Per completed screen | `[TO BE POPULATED]` | Signed screening-lab quote (outcome-independent) |
| **Confirmatory Pool Allocation** *(if Option A)* | `C_CONF_POOL` | Per participant (ring-fenced neutral reserve) | `[TO BE POPULATED]` | Reference-lab quote × clinically advised reserve factor (`₦0` Ally Care profit!) |
| **Payment Gateway Fee (incl. 7.5% VAT)** | `C_GW` | Per paid transaction (`₦0` if bulk Bursary invoice) | `[TO BE POPULATED]` | Selected gateway contract formula (check payer-borne vs. absorbed) |
| **SMS Transactional Notifications** | `C_SMS` | Per participant (OTP + booking + reminders + alert — estimate N msgs × unit rate) | `[TO BE POPULATED]` | Signed Nigerian SMS aggregator tariff (DND transactional route) |
| **Email Notifications** | `C_EMAIL` | Per participant | `[TO BE POPULATED]` | Email provider plan (typically negligible at pilot volume) |
| **Direct Payout / Transfer Fee** | `C_PAYOUT` | Amortised per participant (batch payout ÷ cohort size) | `[TO BE POPULATED]` | Bank / gateway bulk-transfer tariff |
| **Variable Support & Campus Launch Ops** | `C_OPS_VAR` | Per participant (part-time support / launch day logistics) | `[TO BE POPULATED]` | Pilot staffing & transport estimate |
| **Recollection / Exception Contingency** | `C_EXC` | Per participant (non-lab-fault buffer if platform-funded) | `[TO BE POPULATED]` | Contract exception policy |
| **Total Variable Direct Cost** | `C_VAR_TOTAL` | Sum of applicable items above | **`[CALCULATED]`** | — |
| **Ally Care Coordination Fee (Net of Taxes)** | `R_ALLY` | Per participant (outcome-independent) | `[TO BE POPULATED]` | Approved Fee Schedule Exhibit (`DEC-004`) |
| **Applicable Output Tax on `R_ALLY`** | `T_OUT` | Per participant (if VATable — confirm!) | `[TO BE POPULATED]` | Written Nigerian tax counsel opinion |
| **Contribution Margin per Participant** | **`CM_UNIT`** | **`R_ALLY − Platform-Borne Variable Costs`** | **`[CALCULATED]`** | Must be `> 0` outside approved Pilot #1 concession |

*Zero Hardcoding Note:* Do **not** insert historic AE-FUNAI `₦30,000` or `30/70` splits into this worksheet (`DEC-004`).

---

## 4. Fixed & Semi-Fixed Operating Cost Drivers (Bootstrapped Burn Worksheet)

Track monthly fixed costs separately in **NGN** and **USD** (explicitly monitoring FX exposure — see `BUS-R-07` in [`BUSINESS_RISK_ANALYSIS.md`](../02-business-strategy/BUSINESS_RISK_ANALYSIS.md)):

| Category | Cost Driver | Billing Currency | Pilot Phase Est. (`NGN/mo` or One-Time) | Phase 2 Scale Driver |
|---|---|---|---:|---|
| **Cloud Hosting & Managed DB** | App compute, managed PostgreSQL, object storage, Redis/queue (if needed), automated backups/PITR, TLS/CDN | USD *(typically)* | `[TO BE POPULATED]` | Scales with peak matriculation concurrency & retention storage |
| **Monitoring, Logging & Security Tooling** | Error tracking, uptime alerts, immutable audit-log storage, MFA/email/domain DNS, secret manager | USD / NGN | `[TO BE POPULATED]` | Low fixed base; scales with log retention |
| **Domain, Trademark & CAC Incorporation** | Name search, CAC registration (`DEC-001`), trademark classes 9/35/42/44, SSL/email seats | NGN (one-time + renewals) | `[TO BE POPULATED]` | One-time pre-live gate + annual renewals |
| **Legal, NDPA 2023 & DPIA Compliance** | DPCO engagement, DPA & MOU drafting, clinical-governance adviser review, privacy notice sign-off | NGN (one-time + annual) | `[TO BE POPULATED]` | **Mandatory Pre-Live Gate** — do not cut! |
| **Accounting, Tax & External Audit** | Monthly bookkeeping, VAT/WHT opinion, annual statutory returns & financial audit | NGN | `[TO BE POPULATED]` | Required from first live revenue |
| **Quality Assurance & Lab Audits** | Physical site visits/inspections (transport, QA checklist tools), fractional QA/MLS reviewer stipend | NGN | `[TO BE POPULATED]` | Scales with number of partner labs & regional spread |
| **Core Bootstrapped Team / Stipends** | Founder draw (if any), Ops/Support contractor, Engineering maintenance retainer | NGN | `[TO BE POPULATED]` | Keep lean until Pilot #1 exit gate met |
| **Customer Support Phone / Connectivity** | Official support SIM/data line, power/internet backup for lean ops | NGN | `[TO BE POPULATED]` | Fixed small monthly |
| **Insurance (Optional / Contract-Driven)** | Cyber / E&O / professional indemnity (evaluate requirements with legal counsel) | NGN (annual) | `[TO BE POPULATED]` | Confirm requirement for Phase 1 vs. Phase 2 |
| **Marketing / Pilot Stakeholder Materials** | Minimal PDFs, institutional briefing transport, accessibility-checked print notices (post-`DEC-001`!) | NGN | `[TO BE POPULATED]` | Freeze print spend until `DEC-001` cleared |
| **Total Fixed Monthly Burn** | **`C_FIXED_MO`** | Combined NGN equiv. | **`[CALCULATED]`** | Track monthly vs. cash buffer |

---

## 5. Break-Even & Runway Formula Sheet (`[TO BE POPULATED]`)

Use these exact formulas once real pilot quotes are entered:

1. **Monthly Break-Even Participants:**
   ```text
   BEP_Participants_Per_Month = C_FIXED_MO / CM_UNIT
   ```
   *(Valid only when `CM_UNIT > 0`. If Pilot #1 offers a discounted `R_ALLY`, track pilot subsidy separately as Customer Acquisition / Validation Cost!)*
2. **Annualised Break-Even Campuses (Assuming Average Cohort Size `N_COHORT`):**
   ```text
   BEP_Annual_Participants = (12 × C_FIXED_MO) / CM_UNIT
   BEP_Cohorts_Per_Year    = BEP_Annual_Participants / N_COHORT
   ```
3. **Bootstrapped Cash Runway (Months):**
   ```text
   Runway_Months = Available_Unrestricted_Cash / (C_FIXED_MO + Planned_One_Time_PreLive_Costs_Amortised − Confirmed_Net_Contribution)
   ```
   *(Exclude ring-fenced client/lab/institution settlement balances from `Available_Unrestricted_Cash`!)*

---

## 6. Sensitivity Dimensions to Test Before Pilot MOU

When populating `[TO BE POPULATED]` cells inside a founder spreadsheet, stress-test at least **three downside scenarios**:
1. **Low Uptake / Slow Cohort Rollout:** Cohort completion is 50% of planned headcount while fixed cloud + legal + support costs remain 100%.
2. **FX Depreciation Shock:** USD-billed cloud/SaaS costs rise +25% to +40% mid-year while NGN fee schedules are locked.
3. **Higher SMS / Recollection / Support Volume:** Actual SMS retries per student double (carrier deliverability), and ticket rate hits 10–15% of participants during first matriculation week.

---

## 7. Cross-References

- Revenue component taxonomy: [`REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md)
- Pricing decision framework: [`PRICING_FRAMEWORK.md`](../02-business-strategy/PRICING_FRAMEWORK.md)
- Financial controls & tax flags: [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](FINANCIAL_CONTROLS_AND_GOVERNANCE.md)
- Runway & FX risks: [`BUSINESS_RISK_ANALYSIS.md`](../02-business-strategy/BUSINESS_RISK_ANALYSIS.md)
