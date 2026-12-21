# Ally Care — Operational Playbook (`OPS-007`)

| Field | Value |
|---|---|
| **Document ID** | `OPS-007` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Operations Lead / Founder |
| **Source References** | `SRC-001` (Sections 2–4, 11–12, 18) |
| **Dependencies** | [`PROGRAMME_OPERATIONS.md`](PROGRAMME_OPERATIONS.md), [`SUPPORT_WORKFLOWS.md`](SUPPORT_WORKFLOWS.md), [`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md), [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md) |

---

## 1. Purpose

This playbook translates Ally Care's strategy and SOPs into **practical day-to-day execution for a lean bootstrapped team** — defining daily/weekly/monthly rhythms, minimum staffing roles (including dual-hatting guardrails so segregation of duties survives a small team), peak-admission surge handling, and business continuity / partner-lab outage fallbacks.

---

## 2. Lean Staffing Roles for a Bootstrapped Team (`PROPOSED`)

During Pilot #1 and Phase 1, Ally Care will operate with a small team. Some operational hats may be combined — **except where segregation of duties forbids combining them** (marked `[SOD]`):

| Role Hat | Core Responsibilities | Can Combine With (Pilot Phase)? | Must NOT Combine With `[SOD]` |
|---|---|---|---|
| **Founder / Managing Lead** | Executive relationships, MOU sign-off, commercial pricing approval, crisis comms, runway tracking, **Checker** for dual-control settlements/refunds | Strategy, Partnerships, Product Owner | Sole **Maker + Checker** on same bank payout or refund; clinical result validation |
| **Operations & Partnerships Lead** *(Founder or Hire #1)* | Institution & lab onboarding coordination, cohort slot balancing, check-in facilitation, SLA tracking, vendor comms | Programme Ops, Tier 1/2 Support intake | Authorising MLS role; releasing clinical results; solo refund payout approval |
| **Finance & Reconciliation Lead** *(Part-time Accountant / Co-founder)* | Fee schedule entry (**Maker**), daily gateway reconciliation, monthly settlement prep, VAT/WHT coordination with tax counsel | Ops admin (non-payout) | Approving own settlement batches/refunds `[SOD]`; accessing clinical result records |
| **QA & Compliance Lead** *(Fractional Specialist / Co-founder + Clinical Adviser)* | MLSCN/MLS verification, expiry alerts, Workspace 5 audit sampling, CAPA tracking, lab suspension triggers | Policy docs, PIR facilitation | Receiving sales commissions on lab volume; ignoring own conflict of interest |
| **Technical / Platform Lead** *(Engineer / Contractor)* | Uptime, deployments, backups/restore drills, security patching, monitoring, gateway adapter maintenance | Tier 2 tech escalation | Accessing production clinical data without audited break-glass; unilaterally altering financial ledger rows |
| **External Retained Advisers** *(Fractional / Per-Engagement)* | Nigerian Legal Counsel / DPCO (NDPA/DPIA/contracts), Tax Accountant (VAT/WHT), Clinical Governance Adviser (SOPs/confirmatory policy) | Independent sign-off only | Operational day-to-day execution (keeps independence clean) |

> [!WARNING]
> **Small-Team Dual-Control Reality:** When team headcount is only 2–3 people, **every refund, settlement payout, bank-detail change, and `SANDBOX → LIVE` tenant activation must still require two distinct named human approvals** (e.g., Ops/Finance Lead prepares → Founder approves via independent session, or Founder prepares → independent Co-founder/Accountant approves). Never disable maker-checker controls "because we are small."

---

## 3. Operational Rhythm (Day / Week / Month)

### 3.1 Daily Rhythm (Active Cohort Days — ~30–45 min baseline)
- **08:00 WAT (Start of Day Check):**
  - Review platform health dashboard (API latency, error rate, SMS/email delivery %, webhook backlog).
  - Check **Ops Console Finance Exception Queue** (any unmatched payments or duplicate charges from overnight?).
  - Check today's scheduled booking load per partner lab (any lab >85% utilisation or sudden staff shortage call-in?).
- **13:00 WAT (Midday Pulse):**
  - Verify morning check-in throughput at active partner labs; clear P1/P2 tickets; confirm no SMS delivery blockages on MTN/Airtel/Glo/9mobile.
  - Spot-check open confirmatory referral handoff SLA timers (flag >24h unacknowledged).
- **17:30 WAT (End of Day Close):**
  - Verify all P2 tickets updated; capture `NO_SHOW` / `REJECTED` counts (aggregate operational counts only); flag tomorrow's buffer slot availability.
  - Verify overnight automated backup succeeded alert rule is armed.

### 3.2 Weekly Rhythm (Every Friday / End of Week)
- **Operational & QA Sync (30 min):** Partner lab SLA scorecard, rejection-rate trend (anomaly check), upcoming credential expiries (`T-90/60/30`), open CAPAs, top student support friction themes.
- **Finance Weekly Sweep (30 min):** Match week's gateway settlement payouts against double-entry ledger, clear refund queue under dual control, verify SMS/cloud spend vs. unit-cost budget.
- **Institution Pulse Note (Pilot Phase):** Brief factual status note to Health Services & Bursary (scheduled, completed, pending, open operational issues — **no individual student data, no positivity counts unless separately authorised aggregate close-out**).

### 3.3 Monthly Rhythm (Close-Out & Governance)
- Full monthly financial reconciliation & dual-control sign-off ([`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md)).
- Partner lab & institutional settlement statement issuance and payout batch.
- Sample Workspace 5 immutable audit-log check (privileged student-level views, role changes, result corrections, small-group suppression spot check).
- Review business risk triggers (`RSK-001`–`RSK-003`, cash runway) and update unit-cost tracker.

---

## 4. Peak-Admission / Matriculation Surge Playbook

During Nigerian university admission and matriculation weeks, traffic arrives in **steep, bursty waves** (often triggered by a single campus memo or deadline countdown). Prepare **before** the deadline:

| Phase | Action |
|---|---|
| **Pre-Surge (T-10 Days)** | Stagger invitation windows by faculty/level (avoid one-day all-cohort stampede); confirm database/app auto-scaling headroom aligned to [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](../10-quality-assurance/PERFORMANCE_AND_LOAD_TEST_STRATEGY.md); top up SMS credits with 30% buffer; verify secondary gateway failover runbook; extend lab operating hours & extra MLS shift roster. |
| **During Surge (Live)** | Freeze non-urgent code deployments ("deploy freeze" during peak check-in hours); staff dedicated Tier 1 intake shift; monitor payment webhook lag + OTP latency continuously; throttle booking release waves if any lab passes 90% slot load; publish clear portal banner estimating support reply window. |
| **Overload Fallback** | If login/payment spikes slow UX: enable waiting-room/queue messaging; shift students politely to next-day slots (no penalty); keep **read-only check-in verification** prioritised so students physically standing at a lab are never stuck! |
| **Post-Surge (T+3 Days)** | Reconcile surge payment batch, process duplicate-charge refunds rapidly, capture lessons learned and peak latency metrics. |

---

## 5. Business Continuity & Outage Fallback Playbook

| Disruption Scenario | Immediate Manual / Fallback Procedure | Recovery Criteria |
|---|---|---|
| **Partner Lab Outage** (power/generator failure, reagent stockout, staff strike, sudden `SUSPENDED` status) | Immediately pause new slots for Lab A in Ops Console; notify scheduled students via neutral SMS/email (*"Venue update — log in to reschedule"*); redirect pending bookings to pre-verified **Partner Lab B** or open next-week buffer slots; if single-lab rural campus, agree temporary pause with Institution Health Director (never send students to an unverified lab!). | Lab A confirms power/reagent/MLS readiness (or QA clears CAPA) and completes test check-in. |
| **Confirmatory Lab Outage / Stockout** | Hold affected cases safely in `CONFIRMATORY_PENDING` (refrigerated/validated chain-of-custody per reference lab SOP — **never revert to presumptive=definitive!**); activate secondary regional GC-MS / LC-MS/MS partner SLA; proactively inform Institutional Health Director of SLA extension without naming students. | Sample custody verified transferred & TAT SLA reset documented. |
| **Payment Gateway Outage** | Display calm checkout banner (*"Payments temporarily slow — please do not retry repeatedly"*); prevent duplicate charges via idempotency keys; route urgent cohort payments via secondary configured gateway adapter (if live) or institution-approved temporary bank-transfer reconciliation flow (**strictly verified manually by Bursary/Finance before clearing token**). | Gateway status green + automated catch-up reconciliation clears queue to `0` unmatched. |
| **Platform / Cloud Outage** | **Never conduct unlogged testing on WhatsApp/paper without tracking.** Active labs hold walk-ins only with **pre-printed verified daily check-in manifest** exported securely earlier that morning (minimum necessary name/booking ref/token only — **zero clinical history!**), logging collection timestamps offline on controlled paper chain-of-custody sheet, then backfilling immediately once portal recovers. Shred paper manifest securely per DPA. | Service restored + synthetic smoke check passes + offline batch reconciled cleanly. |
| **SMS Provider Outage** | Switch transactional OTP/reminder traffic to backup SMS provider or email fallback; display in-portal status banner advising students to check email and portal directly. | Delivery rate >95% restored across major Nigerian networks. |
| **Key Founder / Ops Lead Unavailable** | Pre-designated backup custodian holds sealed emergency access instructions (password manager emergency share + banking co-signatory mandate + adviser phone sheet) reviewed semi-annually. | Primary lead returns and access audit reviewed. |

---

## 6. Cross-References

- Cohort launch & exceptions: [`PROGRAMME_OPERATIONS.md`](PROGRAMME_OPERATIONS.md)
- Support tiers & privacy rules: [`SUPPORT_WORKFLOWS.md`](SUPPORT_WORKFLOWS.md)
- Incident management & CAPA: [`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md)
- Financial controls: [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md)
- Load test targets: [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](../10-quality-assurance/PERFORMANCE_AND_LOAD_TEST_STRATEGY.md)
