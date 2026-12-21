# Ally Care — Market Opportunity & Policy Context

| Field | Value |
|---|---|
| **Document ID** | `MKT-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Market Research & Strategy Lead |
| **Source References** | `SRC-001` (Sections 2–3, 9), `EXT-015`–`EXT-024` |
| **Dependencies** | [`RESEARCH_SOURCE_REGISTER.md`](RESEARCH_SOURCE_REGISTER.md), [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md) |

---

## 1. Executive Summary

Nigeria operates one of Africa's largest tertiary education ecosystems (~750+ recognised universities, polytechnics, and colleges of education). Yet campus health screening, where adopted by individual institutions, remains largely fragmented, paper-heavy, privacy-fragile, and politically contentious.

**Important Discipline on Market Sizing:** This document deliberately **does NOT invent a Total Addressable Market (TAM) dollar figure**, assumed per-student fee, conversion rate, or historic institution pricing (specifically excluding historic AE-FUNAI proposed `₦30,000` or `30/70` split figures per `SRC-001`). Instead, it documents **approximate publicly reported institution counts**, explains the **volatile July 2025 NDLEA / Federal Ministry of Education policy context strictly as background**, highlights **stakeholder pushback**, and outlines a **phased pilot-first expansion path**.

---

## 2. Nigerian Tertiary Education Market Scale

*All figures below are **approximate, publicly reported statutory-regulator counts** (`EXT-015`–`EXT-017`). Actual addressable pilot cohort sizes must be validated directly with each target institution's Registry, Academic Planning, and Bursary offices prior to commercial forecasting.*

| Sub-Sector | Regulator | Approximate Institution Count | Sub-Sector Breakdown / Structural Notes | Key Implication for Ally Care |
|---|---|---:|---|---|
| **Universities** | **NUC** (`EXT-015`) | **~355** | ~77 federal, ~69 state, ~209 private; reported admission capacity **>1.5M slots**; total historical enrolment **>2.1M students** across full-time, part-time, and distance learning (incl. NOUN). | Primary Phase 1 beachhead. Private and state universities typically have faster procurement cycles than federal universities, though cohort sizes vary widely. |
| **Polytechnics & TVET** | **NBTE** (`EXT-016`) | **~194–207** | Accredited polytechnics, plus broader Technical & Vocational Education and Training (TVET) monotechnics, colleges of agriculture, and colleges of health sciences/technology. | Strong Phase 2 expansion segment; technical/health-technology programmes often manage structured clinical/practical screening requirements. |
| **Colleges of Education** | **NCCE** (`EXT-017`) | **~205–245** | Approved NCE-awarding institutions undergoing the **Dual Mandate** transition enabling qualifying colleges to award B.Ed. degrees. | Larger aggregate footprint across semi-urban and rural geographies where vendor-neutral multi-lab routing matters most. |
| **Combined Recognised Tertiary Sector** | NUC + NBTE + NCCE | **~750+** | Approximate combined count across Nigeria's three primary tertiary regulators (excluding overlap adjustments and unaccredited centres). | Establishes substantial **long-term multi-tenant SaaS headroom** — but Phase 1 executes strictly inside **one approved pilot institution**. |

### 2.1 Why Public Enrolment Figures Are Not Guaranteed Demand

1. **Distance / part-time learners** (e.g., NOUN) rarely undergo uniform physical campus screening.
2. **Institution-by-institution adoption:** Screening programmes are voluntary or locally mandated by individual Senates/Councils, not uniformly executed across all ~750+ institutions.
3. **Budget & fee sensitivity:** Public-institution students and parents push back strongly against perceived unsubsidised mandatory levies (`EXT-020`).
4. **Lab capacity distribution:** Many state, polytechnic, and college-of-education campuses sit outside Lagos/Abuja/Port Harcourt metro lab clusters, requiring careful partner-lab availability verification before onboarding an institution.

---

## 3. July 2025 NDLEA / Federal Ministry of Education Policy Context

> [!IMPORTANT]
> **Strict Non-Endorsement Notice:** The policy events below are documented **strictly as external public context**. Ally Care does **NOT** claim NDLEA or Federal Ministry of Education partnership, endorsement, regulatory approval, preferred-vendor status, guaranteed mandate demand, or any federal portal/API integration.

### 3.1 Summary of Publicly Reported Proposal (`EXT-018`)

In **July 2025**, a high-level meeting took place in Abuja between **NDLEA Chairman Brig. Gen. Mohamed Buba Marwa (rtd.)** and **Minister of Education Dr. Tunji Alausa**. Publicly reported proposals from that dialogue included:
- Compulsory and random **drug integrity testing** for incoming and returning tertiary students;
- Updated drug-prevention **curricula**;
- Establishment or strengthening of campus **Substance Use Prevention Units**;
- Appointment of campus **Drug Desk Officers**;
- Expansion of **War Against Drug Abuse (WADA)** clubs on campuses.

### 3.2 Actual Rollout Reality (`EXT-019`)

- **Fragmented and piecemeal, NOT a unified national portal:** Despite public headlines, rollout has occurred unevenly across individual institutions (e.g., publicly reported mandates at **Abubakar Tafawa Balewa University (ATBU)** and **Osun State University**).
- There is **no single uniform operational federal portal**, national testing standard, or binding nationwide live rollout confirmed in public sources reviewed.
- Individual institutions currently decide independently whether to implement screening, which student cohorts participate, how lab partners are selected, and how results link (or should link) to counselling versus disciplinary policy.

### 3.3 Stakeholder Reactions & Risk Signals (`EXT-020`)

| Stakeholder | Publicly Reported Position | Direct Product & Governance Implication for Ally Care |
|---|---|---|
| **NANS** (National Association of Nigerian Students) | Protested **student fee burdens**, citing concerns around reported mandatory testing levies (e.g., reported ₦10,000 fee concerns). | Pricing must be **transparent, configurable, institution-negotiated**, and never depend on hidden markups. Platform must support institutional/sponsor/TISHIP-adjacent subsidisation models alongside student-paid options — with **zero** hardcoded defaults. |
| **ASUU** (Academic Staff Union of Universities) | Opposed **mandatory punitive testing** as unscientific and harmful when divorced from counselling, rehabilitation, and clinical safeguards. | Directly validates Ally Care's **non-punitive clinical boundary**: zero automatic expulsion/admission denial, presumptive-vs-confirmatory separation (GC-MS / LC-MS/MS pathway), and supportive counselling referral visibility. |
| **CVC** (Committee of Vice-Chancellors) | Highlighted **underfunded campus health centres and counselling units**, limiting institutions' ability to administer large-scale programmes safely. | Ally Care must be **low-overhead, asset-light, and externally lab-coordinated** — reducing administrative burden on campus health centres without replacing clinicians or demanding heavy capex. |

### 3.4 Strategic Takeaway: Build for Resilience, Not Headlines

Ally Care's business model must **remain viable even if federal drug-testing proposals stall, change scope, or remain voluntary**:
1. **Multi-programme architecture from Day 1:** Drug-screening coordination is merely the initial *programme type*. The `Programme Management` domain module must accommodate **general wellness, infectious-disease screening, occupational health, and pre-employment screening** without architectural rework (`SRC-001` Section 2).
2. **Governance as a trust advantage:** When campus Senates, Vice-Chancellors, unions, and student bodies evaluate any vendor, Ally Care's explicit commitment to privacy, independent accredited labs, non-punitive welfare guardrails, and outcome-neutral pricing differentiates it from opportunistic, punitive fee-collection vendors.

---

## 4. Regulatory & Institutional Procurement Context (Summary Pointers)

Detailed legal, statutory, and compliance specifications are maintained in [`docs/09-security-and-compliance/REGULATORY_RESEARCH.md`](../09-security-and-compliance/REGULATORY_RESEARCH.md). Key market-access realities include:

| Framework / Gate | Market Impact | Primary Source |
|---|---|---|
| **MLSCN Act, 2003 (Sections 4(h), 19(d)) & MLSCN-AS (ISO 15189)** | Partner laboratories must hold valid Nigerian regulatory standing/registration; ISO 15189 accreditation via MLSCN-AS is a strong quality marker for high-integrity and confirmatory testing partners. | `EXT-021` |
| **NHIA & TISHIP** | Campus health centres deliver primary care and coordinate referrals via accredited HMOs under TISHIP. Ally Care complements — rather than replaces — TISHIP coverage and must confirm referral alignment per campus. | `EXT-022` |
| **NDPA 2023 & NDPC GAID** | Student health/drug-screening data constitutes sensitive personal data requiring lawful basis, Data Protection Impact Assessment (DPIA), strict purpose limitation, data-subject rights handling, and qualified Nigerian privacy counsel sign-off before live processing. | `EXT-023` |
| **Institutional Governance & Public Procurement** | Federal universities must comply with the **Public Procurement Act, 2007** and multi-stakeholder approvals (**Senate / Governing Council, Vice-Chancellor, Bursary, Directorate of Health Services, Legal**). State universities, polytechnics (**Rector**), and colleges of education (**Provost**) follow distinct statutory/internal approval gates. | `EXT-024` |

---

## 5. Multi-Phase Expansion Opportunity

```mermaid
flowchart TD
    P1["Phase 1: Single-Institution Pilot\n(1 Approved University • Drug-Screening Coordination\n• Synthetic-to-Reviewed Launch • Verified Lab Partners)"]
    P2["Phase 2: Multi-Institution Tertiary Expansion\n(Additional Universities, Polytechnics & Colleges of Ed\n• Wellness & Pre-Admission Health Check Programmes)"]
    P3["Phase 3: Broad Diagnostic Programme Platform\n(Infectious Disease, Maternal/Campus Wellness,\nHealth-Science Clinical Clearance)"]
    P4["Phase 4: Non-Campus Institutional Markets\n(Occupational Health, Corporate Pre-Employment,\nRegulated Industry Screening via Multi-Lab Network)"]

    P1 -->|"Demonstrated clinical safety,\nNDPA audit & unit economics"| P2
    P2 -->|"Proven multi-tenant scaling\n& regional lab density"| P3
    P3 -->|"Established accredited lab SLA\n& compliance trust"| P4
```

### Expansion Drivers Beyond Campus Drug Screening
- **General campus wellness:** Routine annual/freshers' medical check-up coordination (blood pressure, basic labs, vision/vitals at partner centres) carries far lower political friction than drug screening alone.
- **Infectious disease & public-health programmes:** Structured voluntary/institutional screening drives (e.g., Hepatitis B, HIV awareness referrals, TB screening coordination) with strict confidentiality and aggregate surveillance reporting.
- **Health-science student clinical clearance:** Nursing, medical, and allied-health cohorts requiring documented immunisation/health checks prior to hospital rotations (comparable to US `CastleBranch` workflows, `EXT-011`).
- **Occupational & pre-employment screening:** Corporate HR teams in Nigeria needing multi-city, vendor-neutral candidate screening with transparent billing and strict privacy separation.

---

## 6. Pilot Cohort & Commercial Validation Checklist

Before committing to commercial projections or multi-campus sales spend, validate the following **with the first prospective pilot institution**:

- [ ] **Exact target cohort size:** Incoming freshers vs. returning cohorts vs. specific faculties/programmes (e.g., voluntary pilot vs. institutional policy cohort).
- [ ] **Funding & payer structure:** Student-paid, institution-budgeted, split/subsidised, or sponsored — ensuring **no outcome-dependent fees** and explicit affordability review addressing NANS-style concerns.
- [ ] **Accredited lab proximity & capacity:** Number of verified MLSCN-compliant labs within reasonable student transit distance, plus **confirmed confirmatory testing capability** (GC-MS / LC-MS/MS or accredited referral partner) and turnaround SLA.
- [ ] **Institutional approval path:** Documented sign-off sequence across Directorate of Health Services, Legal, ICT/Data Protection Officer, Bursary, Counselling/Student Affairs, and VC/Provost/Rector (and Governing Council/Senate where applicable).
- [ ] **Counselling & welfare pathway:** Verified non-punitive referral SOP ensuring presumptive or confirmed results never trigger automated adverse administrative action.
- [ ] **Connectivity & device profile:** Proportion of students completing onboarding/booking on low-end Android smartphones, intermittent mobile data, or campus cybercafé/shared terminals.

*(No revenue projections or unit-economics assumptions should be treated as validated until the above inputs are collected from a real pilot institution and approved in `docs/02-business-strategy/`.)*
