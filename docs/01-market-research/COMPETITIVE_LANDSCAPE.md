# Ally Care — Competitive Landscape

| Field | Value |
|---|---|
| **Document ID** | `MKT-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Market Research & Strategy Lead |
| **Source References** | `SRC-001` (Sections 2–4, 7), `EXT-001`–`EXT-014` |
| **Dependencies** | [`RESEARCH_SOURCE_REGISTER.md`](RESEARCH_SOURCE_REGISTER.md), [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md) |

---

## 1. Executive Summary

No single verified competitor identified in public Nigerian sources combines: (1) **multi-tenant tertiary-institution programme orchestration**, (2) **independent partner-laboratory coordination** (without owning labs), (3) **clinical-safety guardrails separating presumptive immunoassay positives from confirmatory testing**, (4) **aggregate-by-default privacy dashboards with small-group suppression**, and (5) **outcome-neutral split-payment financial ledgering** localised for Nigerian universities, polytechnics, and colleges of education.

Instead, the competitive landscape splits into five adjacent clusters:
1. **Nigerian DTC & Corporate Diagnostic Marketplaces** (`Healthtracka`, `MyMedicalBank`, `Clafiya`).
2. **Nigerian Lab Workflow Software & Coordination Networks** (`MyLabScope`).
3. **Nigerian Diagnostic Chains & Tech-Enabled Clinics** (`MDaaS Global / BeaconHealth`, `SYNLAB Nigeria`, `Afriglobal Medicare`).
4. **Nigerian B2B Clinical Software & HMO/Benefits Platforms** (`Helium Health`, `Reliance Health`).
5. **International Higher-Education Compliance / EHR & Global Occupational Screening Benchmarks** (`Medicat`, `CastleBranch`, `Point and Click Solutions`, plus brief benchmarks for `Quest Diagnostics Employer Solutions` and `DISA Global Solutions`).

**Evidence Limitation:** Pricing, active transaction volumes, enterprise contracts, SLA terms, and verified customer reviews are often unpublished across private African health-tech vendors. Unknown figures are marked **`Not publicly disclosed`**; unavailable reviews are marked **`Not publicly verified in public sources reviewed`**. No competitor metrics are fabricated.

---

## 2. Market Positioning Map

```mermaid
flowchart LR
    subgraph Axes["Strategic Positioning Space"]
        direction TB
        C1["Nigerian DTC & Marketplaces\n(Healthtracka, MyMedicalBank, Clafiya)"]
        C2["Nigerian Lab Operators & Chains\n(MDaaS / BeaconHealth, SYNLAB, Afriglobal)"]
        C3["Nigerian Lab Ops / B2B Health SaaS & HMO\n(MyLabScope, Helium Health, Reliance Health)"]
        C4["US Higher-Ed Compliance & EHR\n(Medicat, CastleBranch, Point and Click)"]
        C5["Global Occupational TPAs\n(Quest Employer Solutions, DISA)"]
        AC["Ally Care (PROPOSED)\nNigeria Multi-Tenant Campus\nCoordination Layer (Asset-Light)"]
    end

    C1 -->|"Adds institutional tenancy &\nconfirmatory pathways"| AC
    C2 -->|"Decouples software from\nowned lab operations"| AC
    C3 -->|"Adds screening programme\n& student-privacy governance"| AC
    C4 -->|"Localises for Nigeria NDPA,\nMLSCN & split-payment rails"| AC
    C5 -->|"Adapts TPA neutrality for\nnon-punitive campus welfare"| AC
```

---

## 3. Detailed Profiles of 12 Verified Competitors & Comparables

Each profile covers all **17 required analytical fields** strictly anchored to `EXT-001`–`EXT-012`.

---

### 3.1 Healthtracka (`EXT-001`)

| Field | Assessment |
|---|---|
| **Product name** | Healthtracka |
| **Company** | Healthtracka |
| **Country** | Nigeria |
| **Website** | `https://healthtracka.com` |
| **Target customers** | Direct-to-consumer (DTC) individuals seeking private testing and corporate employers offering employee wellness/diagnostics. |
| **Main value proposition** | Discreet, convenient online booking for diagnostic lab tests with at-home sample collection or partner-lab walk-in, digital results in 24–48 hours, and optional remote doctor review. |
| **Core capabilities** | Online test catalogue and booking; home sample collection scheduling; walk-in partner lab routing; 24–48 hour digital result delivery; remote physician review. |
| **User roles** | Consumers/patients, corporate buyers, phlebotomists/collection staff (operational), partner laboratory staff, reviewing doctors. *(Exact internal RBAC not publicly disclosed.)* |
| **Customer onboarding** | Self-service web booking and checkout for DTC users; business/corporate sales onboarding for employers. |
| **Pricing** | Individual test prices shown dynamically at booking in catalogue; **corporate/institutional contract pricing: Not publicly disclosed.** |
| **Revenue model** | Fee-for-service diagnostic bookings (DTC) and corporate wellness/testing contracts. Exact partner lab margin splits: Not publicly disclosed. |
| **Mobile/web approach** | Web-first platform (`healthtracka.com`). Dedicated native app coverage not verified in primary brief. |
| **Integrations** | Payment gateways and partner laboratory routing (specific vendor names and public APIs: Not publicly disclosed). |
| **Strengths** | Strong consumer UX and brand trust for discreet testing in Nigeria; hybrid home/walk-in model; fast 24–48 hour digital turnaround; established corporate channel. |
| **Weaknesses** | Built primarily around DTC/corporate episodic test orders rather than multi-tenant tertiary-institution governance, cohort eligibility, confirmatory drug-screening state machines, or aggregate student-privacy dashboards. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | Ally Care targets institutional tertiary cohorts with aggregate-by-default privacy, small-group suppression, non-punitive presumptive-vs-confirmatory workflows, MLSCN-verified partner networks, and multi-party fee settlement — **without** operating specimen collection directly. |

---

### 3.2 MyMedicalBank (`EXT-002`)

| Field | Assessment |
|---|---|
| **Product name** | MyMedicalBank |
| **Company** | MyMedicalBank |
| **Country** | Nigeria |
| **Website** | `https://mymedicalbank.com` |
| **Target customers** | Consumers, families (including diaspora paying for relatives in Nigeria), diagnostic centres, hospitals, and healthcare providers. |
| **Main value proposition** | Digital health marketplace connecting consumers to home or facility-based lab tests, hospitals, and partner laboratories across Nigeria. |
| **Core capabilities** | Marketplace discovery and booking for lab tests and medical facilities; home and facility service options; broad provider listing and health-record coordination features. |
| **User roles** | Consumers/patients, independent providers/hospitals/labs, marketplace administrators. *(Exact RBAC not publicly disclosed.)* |
| **Customer onboarding** | Consumer sign-up via web marketplace; provider onboarding via marketplace registration/vetting. |
| **Pricing** | **Not publicly disclosed** (varies by listed provider/service). |
| **Revenue model** | Marketplace transaction/commission or provider-listing model. Exact fee structure: Not publicly disclosed. |
| **Mobile/web approach** | Web marketplace portal; additional mobile tooling not verified in primary brief. |
| **Integrations** | Partner lab/hospital bookings and payment rails (specific APIs/integrations: Not publicly disclosed). |
| **Strengths** | Multi-provider marketplace reach across Nigerian cities; lowers consumer friction comparing hospitals and diagnostic labs; asset-light coordination philosophy. |
| **Weaknesses** | Generalist consumer health marketplace lacking structured campus screening cohorts, institutional programme governance, student-level audit trails, or clinical presumptive/confirmatory enforcement. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | Ally Care narrows deeply into institutional screening governance (university/polytechnic/college tenants), structured immutable result versioning, and dedicated QA/Audit oversight. |

---

### 3.3 MyLabScope (`EXT-003`)

| Field | Assessment |
|---|---|
| **Product name** | MyLabScope |
| **Company** | MyLabScope |
| **Country** | Nigeria |
| **Website** | `https://mylabscope.com` |
| **Target customers** | Independent diagnostic laboratories in Nigeria and their patients. |
| **Main value proposition** | Laboratory software and coordination network helping Nigerian diagnostic labs manage patient bookings, operational workflows, and digital result delivery. |
| **Core capabilities** | Patient test booking; laboratory workflow management; digital result delivery and coordination across connected labs. |
| **User roles** | Laboratory administrators/staff, patients booking tests, platform operators. *(Granular clinical validation RBAC not publicly disclosed.)* |
| **Customer onboarding** | B2B onboarding for diagnostic laboratories; online self-service booking for patients. |
| **Pricing** | **Not publicly disclosed.** |
| **Revenue model** | Lab SaaS/network coordination model (exact subscription vs. per-test pricing: Not publicly disclosed). |
| **Mobile/web approach** | Web-based coordination portal. |
| **Integrations** | Internal lab workflow/result routing; third-party LIS, SIS, or payment API documentation: Not publicly disclosed. |
| **Strengths** | Local Nigerian focus on lab workflow digitisation; directly addresses patient booking and result delivery pain points for independent labs. |
| **Weaknesses** | Lab-centric operational software rather than an institution-first multi-tenant compliance/reporting platform; lacks publicly documented university dashboard, small-group suppression, or outcome-neutral multi-party ledger controls. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | **Potential partner or coopetition vector:** Ally Care can position itself *upstream* as the institutional coordination & governance layer that integrates with labs (including labs using software like MyLabScope) rather than competing to replace internal LIS tools. |

---

### 3.4 MDaaS Global / BeaconHealth (`EXT-004`)

| Field | Assessment |
|---|---|
| **Product name** | BeaconHealth Diagnostics (operated by MDaaS Global) |
| **Company** | MDaaS Global |
| **Country** | Nigeria |
| **Website** | `https://mdaas.io` |
| **Target customers** | Low- and middle-income patients, referring clinicians/hospitals, HMOs, and corporate/institutional healthcare buyers across Nigeria. |
| **Main value proposition** | Tech-enabled network of modern, accessible diagnostic centres (`BeaconHealth`) delivering reliable imaging and laboratory services across Nigeria. |
| **Core capabilities** | Physical diagnostic centre operations (BeaconHealth clinics), diagnostic lab & imaging services, technology-enabled operational scheduling and result delivery. |
| **User roles** | Walk-in/referred patients, clinicians, clinic/diagnostic staff, centre managers, corporate/HMO account buyers. |
| **Customer onboarding** | Physical clinic walk-ins, clinician referrals, and B2B/HMO contracting. |
| **Pricing** | **Not publicly disclosed** at institutional contract level. |
| **Revenue model** | Brick-and-mortar diagnostic service revenue (out-of-pocket, HMO, corporate contracts). |
| **Mobile/web approach** | Web presence plus clinic-side tech-enabled operations. |
| **Integrations** | HMO/corporate referral workflows (specific software APIs: Not publicly disclosed). |
| **Strengths** | Physical nationwide diagnostic footprint and brand trust; operational control over facility quality; strong healthcare access mission in Nigeria. |
| **Weaknesses** | Capital-intensive physical clinic model limits rapid asset-light elasticity across ~750+ tertiary institutions; owns/operates testing directly rather than offering neutral multi-lab software orchestration. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | **Potential launch partner lab network**, not a pure software rival. Ally Care explicitly avoids owning clinics/labs so networks like BeaconHealth can plug into Ally Care as verified service partners serving campus cohorts. |

---

### 3.5 Clafiya (`EXT-005`)

| Field | Assessment |
|---|---|
| **Product name** | Clafiya |
| **Company** | Clafiya |
| **Country** | Nigeria |
| **Website** | `https://clafiya.com` |
| **Target customers** | Individuals, families, SMEs, and employers in Nigeria seeking convenient primary care and wellness access. |
| **Main value proposition** | Primary care and digital health marketplace bundling virtual consultations, wellness services, medication delivery, basic diagnostics, and health savings tools. |
| **Core capabilities** | Virtual doctor consultations; wellness plans; pharmacy/drug delivery; basic diagnostic coordination; health savings wallets/features. |
| **User roles** | Consumers/patients, primary care clinicians, corporate/SME plan buyers, pharmacy/diagnostic fulfillment partners. |
| **Customer onboarding** | Digital self-service sign-up for individuals; sales-led onboarding for employers/groups. |
| **Pricing** | **Not publicly disclosed** for institutional screening programmes. |
| **Revenue model** | Health plan subscriptions, marketplace commissions, wellness/consultation fees. Exact splits: Not publicly disclosed. |
| **Mobile/web approach** | Web and mobile-oriented digital health experience. |
| **Integrations** | Diagnostic, pharmacy, and payment partners (public APIs: Not publicly disclosed). |
| **Strengths** | Holistic everyday primary-care & wellness positioning; integrates health savings concepts resonant with cost-sensitive Nigerian users. |
| **Weaknesses** | Breadth-focused primary care marketplace; not architected for regulated tertiary-institution screening programmes, confirmatory lab chain-of-custody, or NDPA aggregate institutional dashboards. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | Ally Care provides focused, auditable screening coordination, MLSCN partner gating, and strict non-punitive governance unsuitable for generic consumer wellness marketplaces. |

---

### 3.6 Helium Health (`EXT-006`)

| Field | Assessment |
|---|---|
| **Product name** | Helium Health (EMR/HMIS & Platform Suite) |
| **Company** | Helium Health |
| **Country** | Nigeria / West Africa |
| **Website** | `https://heliumhealth.com` |
| **Target customers** | Hospitals, clinics, diagnostic centres, pharmacies, payers, and public-health organisations across West Africa. |
| **Main value proposition** | Comprehensive B2B Electronic Medical Records (EMR) and Hospital Management Information System (HMIS) SaaS with integrated lab, imaging, billing, and healthcare financing solutions. |
| **Core capabilities** | EMR/HMIS clinical records; laboratory & imaging modules; hospital billing and revenue-cycle tools; analytics; healthcare financing offerings. |
| **User roles** | Hospital administrators, physicians, nurses, lab technicians, pharmacists, billing staff, public-health managers. |
| **Customer onboarding** | Enterprise B2B sales, implementation, staff training, and clinic workflow migration. |
| **Pricing** | **Not publicly disclosed.** |
| **Revenue model** | B2B SaaS licensing/subscriptions plus adjacent financing/platform services. Exact tiers: Not publicly disclosed. |
| **Mobile/web approach** | Cloud/web-based enterprise health software suite. |
| **Integrations** | Internal hospital lab/imaging/billing modules; payer/financing integrations. External SIS/university APIs: Not publicly disclosed. |
| **Strengths** | Deep B2B healthcare credibility in Nigeria and West Africa; mature clinical EMR footprint; strong enterprise security/operations maturity. |
| **Weaknesses** | Optimised for hospital/clinic **care delivery** inside a single provider organisation rather than multi-tenant university-to-external-lab screening coordination, split-fee student settlement, or non-punitive campus screening policies. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | Ally Care stays lean and purpose-built for **cross-organisational coordination** (Institution ↔ Student ↔ External Partner Lab) without forcing campus clinics or partner labs to rip out and replace existing EMR/LIS platforms. |

---

### 3.7 Reliance Health (`EXT-007`)

| Field | Assessment |
|---|---|
| **Product name** | Reliance Health |
| **Company** | Reliance Health |
| **Country** | Nigeria |
| **Website** | `https://getreliancehealth.com` |
| **Target customers** | Corporate employers, SMEs, retail members, and healthcare enrollees across Nigeria. |
| **Main value proposition** | Tech-enabled HMO and corporate health benefits platform combining software, telemedicine, proprietary clinics, and a partner lab/hospital network. |
| **Core capabilities** | Health insurance/HMO plan management; telemedicine; proprietary clinic network; vetted partner hospital & lab network; claims and benefits administration. |
| **User roles** | Corporate HR/benefits managers, enrollees/employees, clinicians, partner providers, HMO operations/claims teams. |
| **Customer onboarding** | Employer sales contracting and digital enrollee roster onboarding; self-service retail sign-up where applicable. |
| **Pricing** | **Not publicly disclosed** (tailored employer/retail benefit tiers). |
| **Revenue model** | Insurance/HMO premiums and corporate health-benefit administration fees. Exact loss ratios/margins: Not publicly disclosed. |
| **Mobile/web approach** | Digital member and employer web/mobile experience (specific architecture details not publicly disclosed). |
| **Integrations** | Internal telemedicine, claims, and provider network workflows (external APIs: Not publicly disclosed). |
| **Strengths** | Strong B2B trust, digital-first HMO execution, active partner provider network, and integrated telehealth experience. |
| **Weaknesses** | Insurance/underwriting and primary-care benefits core model — fundamentally different risk and regulatory structure from a fee-transparent institutional screening coordination platform; does not focus on university screening governance or confirmatory drug-testing pathways. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | Complementary to TISHIP/NHIA HMO plans; Ally Care avoids insurance underwriting risk while providing specialised institutional screening orchestration, auditability, and student privacy protections. |

---

### 3.8 SYNLAB Nigeria (`EXT-008`)

| Field | Assessment |
|---|---|
| **Product name** | SYNLAB Nigeria (incl. PathProvider digital portal) |
| **Company** | SYNLAB Group / SYNLAB Nigeria |
| **Country** | Nigeria / International |
| **Website** | `https://synlab.com.ng` |
| **Target customers** | Hospitals, physicians, corporate clients, HMOs, and walk-in/home-collection patients in Nigeria. |
| **Main value proposition** | ISO 15189-accredited private medical laboratory network offering high-trust clinical diagnostics, online ordering, home/office collection, and the `PathProvider` digital portal. |
| **Core capabilities** | Extensive diagnostic lab menu; ISO 15189-accredited testing; `PathProvider` clinician/partner portal; online ordering; home/office sample collection; digital result delivery. |
| **User roles** | Patients, referring clinicians/hospitals (`PathProvider` users), laboratory scientists, corporate/HMO accounts, internal quality/ops staff. |
| **Customer onboarding** | Walk-in/online patient booking; B2B account onboarding for clinics, hospitals, and corporate partners. |
| **Pricing** | **Not publicly disclosed** for bulk institutional/tertiary agreements. |
| **Revenue model** | Direct fee-for-service laboratory testing and B2B diagnostic contracts. |
| **Mobile/web approach** | Web-based ordering and `PathProvider` portal. |
| **Integrations** | `PathProvider` portal for referring providers (open REST/FHIR integration specs for external SaaS: Not publicly disclosed). |
| **Strengths** | Gold-standard ISO 15189 accreditation credibility; international quality backing; established multi-city Nigerian presence; digital ordering maturity. |
| **Weaknesses** | Single-vendor laboratory network (not a multi-lab neutral coordinator); built for lab test fulfilment rather than university tenant management, cohort admissions eligibility, small-group suppression analytics, or student counselling handoff workflows. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | **Prime potential partner laboratory** for Ally Care (especially for high-integrity confirmatory or quality-accredited testing tiers), not an exclusive competitor. Ally Care lets institutions route across *multiple* accredited labs to ensure geographic reach and supply resilience. |

---

### 3.9 Afriglobal Medicare (`EXT-009`)

| Field | Assessment |
|---|---|
| **Product name** | Afriglobal Medicare |
| **Company** | Afriglobal Medicare |
| **Country** | Nigeria |
| **Website** | `https://afriglobalmedicare.com` |
| **Target customers** | Walk-in patients, referring doctors, corporate organisations, HMOs, and health-conscious individuals in Nigeria. |
| **Main value proposition** | Major Nigerian ISO-accredited, NCDC-approved diagnostic chain providing broad lab and imaging services via walk-in centres, online booking, and a mobile app. |
| **Core capabilities** | Physical diagnostic centres; clinical pathology/lab and imaging tests; online booking; mobile app access; corporate diagnostic packages. |
| **User roles** | Patients, referring physicians, corporate/HMO clients, lab scientists, centre administrators. |
| **Customer onboarding** | Self-service online/app booking, walk-in registration, and corporate sales agreements. |
| **Pricing** | **Not publicly disclosed** for institutional tertiary contracts. |
| **Revenue model** | Direct diagnostic testing revenue across retail, HMO, and corporate segments. |
| **Mobile/web approach** | Web portal plus customer mobile app. |
| **Integrations** | Online booking and payment processing (external multi-tenant institutional APIs: Not publicly disclosed). |
| **Strengths** | Established Nigerian diagnostic brand with ISO accreditation and NCDC approval credibility; multi-centre capacity; mobile-accessible patient experience. |
| **Weaknesses** | Operates its own lab chain rather than serving as a vendor-neutral orchestration platform across diverse campus regions; lacks publicly documented university governance dashboards, presumptive-to-confirmatory separation logic, or multi-party fee-split ledgers. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | **Potential accredited partner lab chain** within Ally Care's Provider Network module, expanding testing coverage for campuses near Afriglobal locations without Ally Care bearing capex. |

---

### 3.10 Medicat (`EXT-010`)

| Field | Assessment |
|---|---|
| **Product name** | Medicat EHR |
| **Company** | Medicat |
| **Country** | United States |
| **Website** | `https://medicat.com` |
| **Target customers** | Higher-education institutions (universities and colleges) in North America operating student health and counselling centres. |
| **Main value proposition** | Specialised higher-education EHR and immunisation compliance platform uniting student health portals, clinic/counselling management, and `VeriVax` verification integration. |
| **Core capabilities** | Student health EHR; immunisation compliance tracking; student self-service health portal; clinic & counselling scheduling/management; `VeriVax` integration. |
| **User roles** | Students, campus clinicians, counsellors, immunisation compliance staff, health-centre administrators. |
| **Customer onboarding** | Enterprise university procurement, SIS integration, campus IT implementation, and staff training. |
| **Pricing** | **Not publicly disclosed.** |
| **Revenue model** | Enterprise higher-education SaaS subscription. |
| **Mobile/web approach** | Web-based SaaS portals for students and campus staff. |
| **Integrations** | Campus SIS systems and `VeriVax` immunisation verification. Nigerian payment/lab/NDPA integrations: Not publicly disclosed / none verified. |
| **Strengths** | Deep domain fit for higher-education student health & counselling workflows; mature compliance tracking and student self-service portal UX. |
| **Weaknesses** | Built for US university health-centre clinical budgets, HIPAA/FERPA legal context, and immunisation-heavy workflows rather than Nigerian multi-lab external screening coordination, Paystack/split-ledger settlement, MLSCN governance, or bootstrapped local deployments. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | Strong **UX & workflow benchmark** for Ally Care's Student Portal and University Dashboard — while Ally Care differentiates via Nigeria-first asset-light external lab orchestration, NDPA 2023 alignment, local payment rails, and non-punitive drug-screening safeguards. |

---

### 3.11 CastleBranch (`EXT-011`)

| Field | Assessment |
|---|---|
| **Product name** | CastleBranch |
| **Company** | CastleBranch |
| **Country** | United States |
| **Website** | `https://castlebranch.com` |
| **Target customers** | Health-science, nursing, allied health, and medical education programmes (plus employers) requiring pre-clinical compliance screening. |
| **Main value proposition** | Compliance management platform bundling background checks, immunisation adjudication, and multi-panel drug screening for health-science and nursing students. |
| **Core capabilities** | Student compliance tracking; background checks; document/immunisation adjudication; multi-panel drug-screening coordination. |
| **User roles** | Students, programme compliance coordinators, adjudicators/reviewers, institutional administrators. |
| **Customer onboarding** | Institutional programme adoption followed by student-paid/institution-assigned portal onboarding. |
| **Pricing** | **Not publicly disclosed** (programme package pricing varies). |
| **Revenue model** | Per-student compliance/screening package fees and institutional platform agreements. |
| **Mobile/web approach** | Web-based student and administrator compliance portals. |
| **Integrations** | US screening/background-check vendors and drug-test labs (Nigerian labs/payment rails: None verified). |
| **Strengths** | Proven blueprint for **student-initiated, multi-panel drug-screening coordination** paired with document/compliance tracking across large academic cohorts. |
| **Weaknesses** | US-centric regulatory framework and high-compliance background-check orientation; lacks Nigerian NDPA/MLSCN alignment, local payment-gateway fee transparency, and Nigeria's non-punitive tertiary-student welfare sensitivities (no automatic admission denial). |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | Closest functional analogue to Ally Care's drug-screening workflow — but Ally Care specifically embeds **presumptive vs. confirmatory separation**, **aggregate-by-default privacy**, **zero automatic adverse decisions**, and local Nigerian multi-lab orchestration. |

---

### 3.12 Point and Click Solutions (`EXT-012`)

| Field | Assessment |
|---|---|
| **Product name** | Point and Click Solutions |
| **Company** | Point and Click Solutions |
| **Country** | United States |
| **Website** | `https://pointnclick.com` |
| **Target customers** | Higher-education student health centres, counselling centres, and university public-health departments (primarily US). |
| **Main value proposition** | Cloud-based student health EHR with a configurable compliance engine, Student Information System (SIS) hold interface, and public-health reporting. |
| **Core capabilities** | Student health EHR; configurable compliance engine; SIS hold interface; public-health/institutional reporting. |
| **User roles** | Students, health/counselling clinicians, compliance staff, university public-health/admin officers. |
| **Customer onboarding** | Enterprise university RFP/procurement, cloud provisioning, and SIS interface integration. |
| **Pricing** | **Not publicly disclosed.** |
| **Revenue model** | Enterprise cloud SaaS licensing. |
| **Mobile/web approach** | Cloud/web-based EHR and student portal. |
| **Integrations** | University SIS hold interfaces and public-health reporting pipelines (Nigerian SIS/MLSCN/payment integrations: None verified). |
| **Strengths** | Mature compliance-engine design and institutional reporting discipline tailored to university administrations. |
| **Weaknesses** | **SIS hold paradigm conflicts directly with Ally Care's non-punitive clinical boundary**: Ally Care explicitly **prohibits** automatic registration holds, admission denial, or disciplinary actions triggered by screening results. Additionally, priced and architected for US higher-ed EHR markets rather than Nigerian asset-light coordination. |
| **Customer feedback** | Not publicly verified in public sources reviewed. |
| **Differentiation opportunities** | Ally Care adopts Point and Click's *reporting discipline* while **deliberately rejecting automatic SIS punitive holds** and localising for Nigerian institutional constraints, external lab networks, and bootstrapped affordability. |

---

## 4. Global Occupational & Drug-Screening Benchmarks (Brief Reference)

Outside healthcare marketplaces and campus EHRs, two global workplace-testing Third-Party Administrators (TPAs) illustrate mature operational patterns (`EXT-013`, `EXT-014`) worth studying for **future Phase 2+ occupational/pre-employment expansion** and technical chain-of-custody hygiene:

| Benchmark | Profile | Relevant Pattern for Ally Care | Key Boundary Difference |
|---|---|---|---|
| **Quest Diagnostics Employer Solutions** (`EXT-013`) | Global diagnostic & workplace drug-testing leader supporting employer screening, collection-site routing, electronic Custody and Control Form (eCCF) workflows, and Medical Review Officer (MRO) review. | Demonstrates clear separation between initial immunoassay screen, confirmatory GC-MS / LC-MS/MS testing, and qualified professional review prior to reporting. | Vertically integrated lab operator serving US/global employers. Ally Care does **not** operate labs or collection sites and targets Nigerian tertiary institutions first. |
| **DISA Global Solutions** (`EXT-014`) | Global TPA providing workplace employee screening, drug/alcohol compliance programmes, random-selection pool management, and multi-lab network coordination. | Demonstrates the viability of a **vendor-neutral TPA orchestration layer** coordinating scheduling, multi-lab routing, and audit-ready programme status across large populations. | Employer-compliance orientation built for regulated industries (e.g., transport/energy). Ally Care adapts TPA neutrality to **non-punitive student health & welfare**, forbidding automatic disciplinary triggers and preserving aggregate-first privacy. |

---

## 5. Strategic Synthesis & Whitespace

| Competitor Cluster | Core Overlap with Ally Care | Unserved Gap Ally Care Captures |
|---|---|---|
| **Nigerian DTC / Marketplaces** (`EXT-001`, `EXT-002`, `EXT-005`) | Online booking, digital results, Nigerian consumer UX, payment integration | Multi-tenant university programme orchestration, eligibility cohorts, aggregate reporting with small-group suppression, confirmatory clinical state machines. |
| **Nigerian Lab Software** (`EXT-003`) | Lab workflow digitisation and digital result delivery | Institution-first governance, cross-lab neutrality, immutable versioned result audits, outcome-neutral split financial ledger. |
| **Nigerian Diagnostic Chains** (`EXT-004`, `EXT-008`, `EXT-009`) | ISO-accredited testing reliability & Nigerian physical reach | **Complementary partners, not rivals.** Chains lack vendor-neutral multi-lab routing, university tenancy, and non-punitive programme software. |
| **Nigerian B2B EMR / HMO** (`EXT-006`, `EXT-007`) | Enterprise healthcare trust, multi-role access control, B2B sales motion | Cross-organisational screening coordination without EMR rip-and-replace or insurance underwriting risk. |
| **US Campus EHR / Compliance** (`EXT-010`, `EXT-011`, `EXT-012`) | Student portals, higher-ed compliance tracking, institutional reporting | Localisation for Nigeria (NDPA 2023, MLSCN, local payments, low-capex campus IT), external partner-lab orchestration, and explicit ban on automatic punitive holds. |

See [`COMPETITOR_FEATURE_MATRIX.md`](COMPETITOR_FEATURE_MATRIX.md) for capability-by-capability scoring and [`PRODUCT_DIFFERENTIATION.md`](PRODUCT_DIFFERENTIATION.md) for positioning pillars.
