# Ally Care — Competitor Feature Matrix

| Field | Value |
|---|---|
| **Document ID** | `MKT-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Market Research & Strategy Lead |
| **Source References** | `SRC-001` (Sections 3–9), `EXT-001`–`EXT-012` |
| **Dependencies** | [`COMPETITIVE_LANDSCAPE.md`](COMPETITIVE_LANDSCAPE.md), [`RESEARCH_SOURCE_REGISTER.md`](RESEARCH_SOURCE_REGISTER.md) |

---

## 1. Legend & Scoring Discipline

Cells reflect **publicly verified capabilities only** — no hidden/login-walled features are assumed.

| Symbol | Meaning |
|---|---|
| **Yes** | Publicly verified core capability |
| **Partial** | Adjacent, limited, or single-organisation variant publicly observed |
| **No** | Outside stated operating model or explicitly prohibited |
| **NPD** | Not publicly disclosed / cannot be verified from public sources |

---

## 2. Operating Model & Clinical Governance Matrix

| Capability / Boundary | Healthtracka | MyMedicalBank | MyLabScope | MDaaS / BeaconHealth | Clafiya | Helium Health | Reliance Health | SYNLAB Nigeria | Afriglobal Medicare | Medicat | CastleBranch | Point & Click | **Ally Care (PROPOSED)** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Country / Primary Market** | NG | NG | NG | NG | NG | NG/WA | NG | NG/Intl | NG | USA | USA | USA | **NG (Tertiary first)** |
| **Owns / Operates Testing Labs** | No (partners) | No (marketplace) | No (lab SaaS) | Yes | No (marketplace) | No (EMR SaaS) | Partial (clinics + network) | Yes | Yes | No | No | No | **No (Strictly excluded)** |
| **Collects Specimens Directly** | Yes (at-home) | Partial (partners) | No | Yes | Partial (partners) | No | Partial | Yes | Yes | Partial (clinic) | No | Partial (clinic) | **No (Strictly excluded)** |
| **Multi-Lab Vendor-Neutral Routing** | Partial | Yes | Partial | No | Partial | No | Partial | No | No | No | Yes | No | **Yes (Core)** |
| **Presumptive vs. Confirmatory State Separation** | NPD | NPD | NPD | NPD | NPD | NPD | NPD | NPD | NPD | NPD | Partial (drug panels) | NPD | **Yes (Mandatory rule)** |
| **Zero Automatic Punitive / Admission Action** | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | N/A | NPD | **No (SIS holds)** | **Yes (Mandatory rule)** |
| **Outcome-Neutral Fee Guarantee** | Yes (service fee) | Yes (service fee) | NPD | Yes (service fee) | NPD | Yes (SaaS) | N/A (HMO) | Yes (service fee) | Yes (service fee) | Yes (SaaS) | Yes (package fee) | Yes (SaaS) | **Yes (Mandatory rule)** |
| **Immutable Versioned Result Corrections** | NPD | NPD | NPD | NPD | NPD | Partial (EMR audit) | NPD | NPD | NPD | Partial (EHR) | NPD | Partial (EHR) | **Yes (Mandatory rule)** |

---

## 3. Workspace & Multi-Tenant Institution Matrix

Evaluates coverage against Ally Care's **5 exact workspaces**.

| Workspace Capability | Healthtracka | MyMedicalBank | MyLabScope | MDaaS / BeaconHealth | Clafiya | Helium Health | Reliance Health | SYNLAB Nigeria | Afriglobal Medicare | Medicat | CastleBranch | Point & Click | **Ally Care (PROPOSED)** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **1. Student / Patient Self-Service Portal** | Yes (consumer) | Yes (consumer) | Yes (booking) | Partial | Yes (consumer) | Partial (patient) | Yes (enrollee) | Yes (patient) | Yes (app/web) | **Yes (student)** | **Yes (student)** | **Yes (student)** | **Yes (Cohort-aware)** |
| **2. Partner Laboratory Portal** | NPD | Partial | **Yes** | Internal | NPD | Internal module | NPD | **Yes (`PathProvider`)** | NPD | No | NPD | No | **Yes (Credential-gated MLS)** |
| **3. University / Institution Dashboard** | Partial (corporate) | No | No | No | Partial (corporate) | Partial (clinic) | Partial (employer) | Partial (corporate) | Partial (corporate) | **Yes** | **Yes** | **Yes** | **Yes (Aggregate default)** |
| **4. Platform Operations Console** | Internal | Internal | Internal | Internal | Internal | Internal | Internal | Internal | Internal | Internal | Internal | Internal | **Yes (Zero blanket clinical access)** |
| **5. Quality & Audit Workspace** | NPD | NPD | NPD | NPD | NPD | Partial | NPD | Internal ISO QA | Internal ISO QA | NPD | Partial (compliance) | Partial (compliance) | **Yes (Dedicated workspace)** |
| **Multi-Tenant University Isolation** | NPD | No | Partial (per lab) | No | NPD | Yes (per clinic) | Partial (per employer) | Partial (accounts) | NPD | Yes | Yes | Yes | **Yes (Server-side enforced)** |
| **Aggregate-Only Default + Small-Group Suppression** | NPD | No | No | No | No | NPD | NPD | No | No | NPD | NPD | Partial (reporting) | **Yes (Mandatory rule)** |

---

## 4. Twelve Domain Modules Coverage Matrix

Evaluates coverage against Ally Care's **12 exact domain modules** (`SRC-001` Section 7).

| # | Domain Module | Healthtracka | MyMedicalBank | MyLabScope | MDaaS / BeaconHealth | Clafiya | Helium Health | Reliance Health | SYNLAB Nigeria | Afriglobal Medicare | Medicat | CastleBranch | Point & Click | **Ally Care (PROPOSED)** |
|---:|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **Identity & Membership** | Partial | Partial | Partial | NPD | Partial | Yes | Yes | Partial | Partial | Yes | Yes | Yes | **Yes (Multi-tenant RBAC)** |
| 2 | **Tenant & Institution** | Partial (corp) | No | Partial (lab) | No | Partial (corp) | Yes (hospital) | Partial (corp) | Partial (corp) | NPD | Yes | Yes | Yes | **Yes (NUC/NBTE/NCCE ready)** |
| 3 | **Programme Management** | Partial (wellness) | No | No | No | Partial (plans) | No | Partial (benefits) | No | No | Partial (immun.) | Yes (compliance) | Yes (compliance) | **Yes (Multi-programme)** |
| 4 | **Student Onboarding** | No | No | No | No | No | No | No | No | No | Yes | Yes | Yes | **Yes (Cohort & eligibility)** |
| 5 | **Provider Network** | Yes (labs) | Yes (marketplace) | Partial (network) | Own centres | Yes (mixed) | No | Yes (HMO network) | Own network | Own network | No | Yes (screening) | No | **Yes (MLSCN-verified)** |
| 6 | **Scheduling** | Yes | Yes | Yes | Yes | Yes | Yes (clinic) | Yes (tele/clinic) | Yes | Yes | Yes (clinic) | Partial | Yes (clinic) | **Yes (Slot/capacity-aware)** |
| 7 | **Screening Coordination** | Partial (orders) | Partial (orders) | Partial (orders) | Partial (clinic) | Partial (basic) | Partial (lab order) | No | Partial (orders) | Partial (orders) | Partial (immun.) | **Yes (drug screen)** | Partial (health) | **Yes (End-to-end state machine)** |
| 8 | **Results** | Yes (digital) | Partial | Yes (digital) | Yes | Partial | Yes (EMR) | Partial | Yes (`PathProvider`) | Yes | Yes (EHR) | Yes (compliance) | Yes (EHR) | **Yes (Versioned + confirmatory)** |
| 9 | **Finance (Split Ledger)** | Partial (checkout) | Partial (checkout) | NPD | NPD | Partial (wallet) | Yes (hospital bill) | Partial (claims) | Partial (pay) | Partial (pay) | NPD | Partial (pkg pay) | NPD | **Yes (Immutable double-entry)** |
| 10 | **Communications** | Yes (alerts) | NPD | NPD | NPD | Yes | Partial | Yes | Partial | Partial | Yes (portal) | Yes (portal) | Yes (portal) | **Yes (Neutral non-stigmatising)** |
| 11 | **Dashboards & Reports** | NPD | No | Partial (lab) | Internal | NPD | Yes (clinic) | Yes (employer) | Partial (B2B) | NPD | Yes (campus) | Yes (cohort) | Yes (public health) | **Yes (Aggregate + suppressed)** |
| 12 | **Quality, Support & Audit** | NPD | NPD | NPD | Internal | NPD | Partial (logs) | NPD | Internal ISO | Internal ISO | NPD | Partial | Partial | **Yes (Dedicated module/WS)** |

---

## 5. Nigerian Localisation & Readiness Summary

| Localisation Dimension | Nigerian DTC / Marketplaces | Nigerian Lab SaaS & Chains | Nigerian EMR / HMO | US Campus EHR / Compliance | **Ally Care (PROPOSED)** |
|---|---|---|---|---|---|
| **Local Payment Rails (NGN, bank/card/transfer)** | Yes | Yes / Partial | Yes | No | **Yes (Config-driven, no hardcoded fees)** |
| **MLSCN Act / ISO 15189 Partner Verification** | NPD | Partial / Yes (own ISO) | NPD | No | **Yes (Mandatory partner onboarding gate)** |
| **NDPA 2023 / NDPC GAID Design Target** | NPD | NPD | NPD | No (US HIPAA/FERPA) | **Yes (Pending qualified legal review)** |
| **TISHIP / Campus Health Centre Coexistence** | No | No | Partial (HMO) | No | **Yes (Referral-compatible, non-competing)** |
| **Low-Overhead Bootstrapped Campus Rollout** | Partial | Partial | No (enterprise EMR) | No (high USD SaaS) | **Yes (Modular monolith, web-first)** |

---

## 6. Key Analytical Takeaways

1. **No competitor covers all 12 modules for Nigerian tertiary screening.** Every verified rival either misses institutional tenancy (Nigerian DTC/marketplaces), misses vendor neutrality (SYNLAB, Afriglobal, BeaconHealth), misses screening-programme orchestration (Helium Health, Reliance Health), or misses Nigerian legal/payment/cost realities (Medicat, CastleBranch, Point and Click).
2. **Highest functional workflow benchmark:** `CastleBranch` (`EXT-011`) for cohort drug-screening tracking and `Medicat` (`EXT-010`) for student health portal clarity — **minus** US punitive/hold paradigms (`Point and Click` SIS holds).
3. **Highest partnership potential:** `SYNLAB Nigeria`, `Afriglobal Medicare`, `MDaaS / BeaconHealth`, and lab software providers like `MyLabScope` can serve as **ecosystem partners** supplying accredited lab capacity and laboratory-side workflow interoperability.
4. **Biggest execution risk reflected in matrix:** Building a comprehensive 12-module, 5-workspace platform as a bootstrapped team requires strict MVP phasing so core coordination, clinical safety, tenancy, and ledger integrity ship first without over-engineering. See [`PRODUCT_DIFFERENTIATION.md`](PRODUCT_DIFFERENTIATION.md).
