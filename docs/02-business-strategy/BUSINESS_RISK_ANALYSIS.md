# Ally Care — Business Risk Analysis (`BUS-008`)

| Field | Value |
|---|---|
| **Document ID** | `BUS-008` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Founder / Strategy & Risk Lead |
| **Source References** | `SRC-001` (Sections 2–3, 9, 12, 14, 18); `SRC-002` (`SRC-CONFLICT-001`); [`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md) |
| **Dependencies** | [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`RISK_REGISTER.md`](../14-governance/RISK_REGISTER.md), [`BUSINESS_MODEL.md`](BUSINESS_MODEL.md) |

---

## 1. Purpose

This document analyses the **strategic, policy, commercial, supply-side, brand, legal/reputational, and bootstrapped-runway risks** affecting Ally Care's business viability. Technical/security/cyber risks are covered in security documentation; consolidated tracking and live status belong in [`RISK_REGISTER.md`](../14-governance/RISK_REGISTER.md).

---

## 2. Strategic Risk Heat Map Summary (`PROPOSED` Assessment)

*Ratings: **Likelihood** (L/M/H) × **Impact** (L/M/H/Critical). Canonical IDs (`RSK-001`–`RSK-003`) align directly with [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md). Additional commercial risks below are tagged `BUS-R-xx` as candidates for promotion into `RISK_REGISTER.md`.*

```mermaid
flowchart LR
    subgraph CRIT["CRITICAL / IMMEDIATE GATE"]
        R1["RSK-001: Naming & Trademark Conflict (ALLYCare / BAS Group)"]
        R3["RSK-003: Clinical, Privacy & Legal Liability"]
    end
    subgraph HIGH["HIGH — ACTIVE MANAGEMENT"]
        R2["RSK-002: Policy Volatility & Stakeholder Pushback (NANS/ASUU/CVC)"]
        BR1["BUS-R-01: Fee Sensitivity & Student Affordability Backlash"]
        BR2["BUS-R-02: Partner Lab / Confirmatory Capacity Shortage"]
        BR3["BUS-R-03: Bootstrapped Cash Runway & Long Institutional Cycles"]
    end
    subgraph MED["MEDIUM — MONITOR & MITIGATE"]
        BR4["BUS-R-04: Single-Gateway / Reconciliation Operational Failure"]
        BR5["BUS-R-05: Competitor or In-House Institutional Build"]
        BR6["BUS-R-06: Scope Creep Beyond Coordination Boundary"]
    end
```

---

## 3. Detailed Business Risk Register

| Risk Ref | Category | Risk Description | L × I | Trigger / Early Warning Signal | Concrete Mitigation Strategy | Owner |
|---|---|---|---|---|---|---|
| **`RSK-001`** *(Canonical)* | **Naming / Trademark / CAC** | Active Nigerian digital health brand **ALLYCare / ALLY Care** (BAS Technologies Limited / BAS Group) and **ALLY Healthcare Limited** (NHIA-accredited HMO, `allyhealthcare.ng`) create severe risk of CAC name rejection, trademark infringement claims, domain/app-store conflict, customer confusion, and forced rebrand cost. See [`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md). | **H × Critical** | CAC name reservation rejection; trademark registry conflict in Class 9/35/42/44; institutional buyer confuses Ally Care with BAS Group or HMO. | **Freeze irreversible brand spend** (domain, trademarks, print signage, app-store filings, final UI logos) until formal Nigerian CAC + Trademark Registry clearance is completed (`DEC-001`). Prepare 2–3 cleared fallback brand names ready before Pilot #1. | Founder + IP Counsel |
| **`RSK-002`** *(Canonical)* | **Policy & Adoption** | The July 2025 NDLEA / Federal Ministry of Education drug-testing announcement faces stakeholder scrutiny and pushback (NANS fee opposition, ASUU due-process/anti-punitive concerns, CVC operational-capacity limits), leading to uneven, delayed, or reversed institutional adoption. | **H × H** | Institutional freeze memos; NANS press statements opposing campus testing fees; regulatory clarification delaying policy rollout. | Never predicate viability on federal mandates or claimed endorsements. Position Ally Care around **voluntary, welfare-oriented campus health governance**. Architect the 12-module core as **multi-programme** (wellness, infectious disease, medical clearance) so revenue survives any drug-testing policy shift. | Founder + Strategy |
| **`RSK-003`** *(Canonical)* | **Clinical / Legal / Reputational** | Misclassification of presumptive positive as definitive diagnosis, absence of GC-MS / LC-MS/MS confirmatory access, unauthorised student-result disclosure, NDPA 2023 / GAID non-compliance, or an institution using results for summary expulsion — causing litigation, regulatory sanction, and severe student harm. | **M × Critical** | Institution asks for "instant expulsion list"; lab attempts to bypass confirmatory labelling; missing DPA or clinical sign-off close to launch. | Enforce all 15 non-negotiable rules server-side; **hard pre-live gate** requiring written Nigerian legal/DPCO + clinical-governance sign-off; contractual non-punitive clauses; aggregate-default dashboards; small-group suppression; immediate kill-switch for non-compliant partners. | Founder + Clinical Adviser + DPCO |
| **`BUS-R-01`** | **Fee Sensitivity & Commercial** | Student unions or parents reject participant-borne screening fees during economic strain; institutions refuse to approve new line-item charges or compare against unverified low-cost strip tests. | **H × H** | Pushback during Student Affairs briefing; payment conversion drops below pilot expectation; social-media complaints on hidden charges. | Prioritise institution-funded, hybrid, or sponsor-subsidised models; separate and explain quality value of MLSCN labs + confirmatory pathway vs. unverified strips; zero drip pricing; mandatory hardship waiver quota; no AE-FUNAI historical pricing anchor (`DEC-004`). | Partnerships + Finance |
| **`BUS-R-02`** | **Supply-Side Lab & Confirmatory Capacity** | Shortage of MLSCN-verified laboratories near regional campuses, especially **GC-MS / LC-MS/MS confirmatory reference labs**, causing backlog spikes during matriculation, expired licenses, or unacceptable turnaround times. | **M × H** | Peak booking utilisation >85%; turnaround exceeds SLA; confirmatory lab turnaround drags beyond policy window; MLS license lapses. | Dual-source screening labs per campus before go-live; pre-contract regional confirmatory reference lab **as a Pilot Gate**; enforce automated credential-expiry scheduling locks; load-balance slots dynamically ([`PROGRAMME_OPERATIONS.md`](../11-operations/PROGRAMME_OPERATIONS.md)). | Ops / QA Lead |
| **`BUS-R-03`** | **Bootstrapped Runway & Sales Cycle** | Nigerian tertiary-institution procurement, Bursary approvals, Senate/Council reviews, and legal sign-offs routinely span months — draining founder cash and time before first settled cohort. | **H × H** | Discovery-to-MOU exceeds target cycle; unpaid custom feature requests pile up; legal/cloud fixed burn outpaces pilot pipeline. | Keep fixed infra burn ultra-lean; avoid premature enterprise hiring or custom builds before written MOU; use Pilot #1 lightweight scope; qualify institutions strictly (scorecard in [`GO_TO_MARKET_STRATEGY.md`](GO_TO_MARKET_STRATEGY.md)); maintain clear personal/company runway buffer (`FIN-002`). | Founder |
| **`BUS-R-04`** | **Payment, Settlement & Financial Trust** | Gateway downtime during peak matriculation payment window, webhook loss/replay, manual Bursary mismatch, or delayed lab payout erodes institutional and lab trust overnight. | **M × H** | Unmatched payment exception queue > 0 older than 24h; gateway error spike; late lab settlement inquiry. | Server-side idempotency & double-entry ledger; automated daily reconciliation job; adapter architecture supporting gateway fallback (Paystack/Monnify/Flutterwave/Remita); dual-control payout approval; manual backup escalation SOP. | Finance + Tech Lead |
| **`BUS-R-05`** | **Competitive / In-House Substitution** | Larger health-tech platforms, existing university portal vendors, or campus ICT units attempt to bundle basic scheduling forms/payment collection for free, treating screening as a commodity add-on. | **M × M** | RFP demands "bundled with existing school portal" at zero separate coordination fee. | Differentiate on **clinical/compliance depth** (MLSCN verification gates, confirmatory workflow, immutable result versioning, small-group suppression, audit trails, non-punitive governance) that generic ERP/payment forms lack. Offer optional API/SSO coexistence instead of fighting the campus ERP. | Strategy / Product |
| **`BUS-R-06`** | **Scope Creep / Boundary Drift** | Commercial pressure tempts Ally Care to operate pop-up collection booths, offer diagnostic "interpretation," sell anonymised-but-risky analytics, or introduce outcome-linked fees/treatment referrals. | **M × H** | Partner asks Ally Care staff to "help collect samples" or "add a risk score for admissions." | Reject explicitly under Charter rules 1–15. Any proposal to operate labs or clinical services requires a separate regulated entity, licensing, insurance, and formal founder/board re-charter. | Founder + QA Lead |
| **`BUS-R-07`** | **FX / Inflation Volatility** | NGN depreciation and local inflation raise USD-billed cloud hosting, domain, security, and SMS costs while institutional/student NGN fee schedules remain fixed mid-cohort. | **M × M** | Cloud/SaaS USD invoice exceeds budgeted `%` of coordination fee; SMS gateway tariff hike. | Keep cloud stack lean/portable; include annual/cohort fee-review clauses in contracts; monitor unit cost drivers in NGN/USD quarterly ([`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md)). | Finance Lead |
| **`BUS-R-08`** | **Reputational / Misinformation Crisis** | Viral social-media rumours claim the university "sold student medical data," "is spying with NDLEA," or "wrongly expelled innocent students using a buggy app." | **M × H** | Negative campus social-media spike; NANS inquiry; journalist outreach. | Pre-launch proactive stakeholder transparency kit (FAQ, privacy notice, clear non-punitive policy); rapid factual crisis-comms playbook tied to [`INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md); zero defensive exaggeration; demonstrable immutable audit logs. | Founder + Comms |

---

## 4. Risk Review Cadence (`PROPOSED`)

- **Pre-Launch:** Bi-weekly founder review of `RSK-001`, `RSK-002`, `RSK-003`, legal/clinical gate status, and cash runway.
- **During Active Pilot:** Weekly operational & risk review covering SLA, exception queues, stakeholder feedback, and lab credentials.
- **Post-Pilot / Steady State:** Monthly risk-register refresh aligned with reconciliation close-out and QA/CAPA review.

---

## 5. Cross-References

- Master risk register: [`RISK_REGISTER.md`](../14-governance/RISK_REGISTER.md)
- Decision gates: [`DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md)
- Naming conflict research: [`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md)
- Incident response & CAPA: [`INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md), [`INCIDENT_RESPONSE_PLAN.md`](../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md)
