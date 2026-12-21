# Ally Care — Partner Ecosystem (`BUS-003`)

| Field | Value |
|---|---|
| **Document ID** | `BUS-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Partnerships & Operations Lead |
| **Source References** | `SRC-001` (Sections 2, 3, 7, 13, 14, 18); payment & regulatory context in [`RESEARCH_SOURCE_REGISTER.md`](../01-market-research/RESEARCH_SOURCE_REGISTER.md) |
| **Dependencies** | [`BUSINESS_OPERATING_MODEL.md`](BUSINESS_OPERATING_MODEL.md), [`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md) |

---

## 1. Ecosystem Philosophy

Because Ally Care is an **asset-light coordination platform**, its reliability, clinical integrity, and unit economics depend on the quality of its partner ecosystem. Every counterparty is managed through documented agreements, objective onboarding gates, least-privilege technical access, and non-exclusive commercial terms that avoid single-vendor lock-in or outcome-based conflicts of interest.

> [!NOTE]
> No partner relationship below implies any government endorsement, NDLEA mandate, or active commercial agreement today. Unless explicitly marked as a verified market fact, all partner categories represent **planned ecosystem roles (`PROPOSED`)**.

---

## 2. Ecosystem Architecture

```mermaid
flowchart TD
    ALLY["Ally Care Platform (12 Core Domain Modules)"]

    subgraph DEMAND["Demand & Governance Partners"]
        UNI["Tertiary Institutions (NUC / NBTE / NCCE)"]
        HMO["Conditional Future: HMOs / TISHIP Administrators"]
    end

    subgraph CLINICAL["Clinical & Diagnostic Supply"]
        SCR["MLSCN-Verified Screening Laboratories"]
        CONF["Confirmatory Reference Labs (GC-MS / LC-MS/MS)"]
        ADV["Clinical Governance & Toxicology Advisers"]
    end

    subgraph INFRA["Digital, Financial & Assurance Infrastructure"]
        PAY["Licensed Payment Gateways (Paystack / Monnify / Flutterwave / Remita)"]
        MSG["SMS / Email / WhatsApp* Notification Providers"]
        CLD["Cloud Hosting, Managed DB, Backup & Security Vendors"]
        LEG["Nigerian Legal, NDPA/DPIA & Tax Counsel"]
    end

    UNI <--> ALLY
    HMO -. "DEFERRED (Future Phase)" .-> ALLY
    ALLY <--> SCR
    SCR <-->|"Chain-of-custody referral"| CONF
    ALLY <-->|"Referral status tracking"| CONF
    ADV -. "Governance & SOP sign-off" .-> ALLY
    ALLY <--> PAY
    ALLY <--> MSG
    ALLY <--> CLD
    LEG -. "Pre-live legal & privacy gates" .-> ALLY
```

*\*Messaging channels containing sensitive content must never expose clinical results in SMS/email/WhatsApp message bodies.*

---

## 3. Partner Category Matrix

| # | Partner Category | Role in Ecosystem | Key Selection & Verification Criteria | Primary Risks & Mitigations | Status / Phase |
|---|---|---|---|---|---|
| 1 | **Tertiary Institutions** (Universities — NUC; Polytechnics — NBTE; Colleges of Education — NCCE) | Programme sponsor, cohort authoriser, governance consumer, welfare/counselling custodian | Recognised institution status; named executive sponsor; approved Health Services liaison; Bursary integration readiness; willingness to sign non-punitive programme policy & DPA | Fee resistance (NANS), policy swings (`RSK-002`), slow procurement. Mitigate with pilot-first evidence, transparent fee breakdown, and voluntary positioning. | **Phase 1 (Launch)** |
| 2 | **MLSCN-Verified Screening Laboratories** | Specimen collection, chain of custody, preliminary immunoassay screening, MLS validation, result release | Valid MLSCN registration/annual license; resident MLS meeting statutory supervision rules (see [`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md)); ISO 15189 / MLSCN-AS accreditation status recorded (where applicable); EQA/PT participation; capacity & SLA readiness | Unverified quality, peak-admission bottlenecks, turnaround delays, unaligned pricing. Mitigate via verification gate, multi-lab capacity pooling, and periodic re-verification. | **Phase 1 (Launch)** |
| 3 | **Confirmatory Reference Laboratories** | Independent confirmatory testing (e.g., GC-MS / LC-MS/MS) for presumptive positives | Accredited/demonstrated forensic or confirmatory toxicology capability; formal chain-of-custody transfer SOP; turnaround SLA; no financial tie to screening-volume positivity | Limited in-country GC-MS / LC-MS/MS capacity and higher unit cost. Mitigate by pre-contracting regional reference partners before pilot launch and explicitly pricing confirmatory pathway transparently. | **Phase 1 (Mandatory Gate)** |
| 4 | **Payment Gateways** (e.g., Paystack, Monnify, Flutterwave, Remita — vendor selection `PROPOSED`) | Fee collection, bank transfer/virtual accounts, card payments, settlement, refund APIs, webhooks | CBN licensing & PCI-DSS posture; webhook signature verification; split/subaccount or clean payout support; transparent fee cap (see verified market fee comparison in [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md)); Treasury/TSA compatibility where public institutions require Remita | Single-gateway downtime, webhook replays, reconciliation mismatches, hidden fees/VAT. Mitigate with adapter pattern (`INTEGRATION_STRATEGY.md`), server-side idempotency, and dual-gateway fallback roadmap. | **Phase 1 (Launch — Select Primary)** |
| 5 | **SMS / Email Notification Providers** | Transactional OTPs, booking reminders, check-in codes, "new status available" alerts (no clinical payload) | Reliable Nigerian carrier deliverability (MTN, Airtel, Glo, 9mobile); DND-route support for transactional SMS; sender ID registration; TLS/DMARC/DKIM email hygiene; pricing transparency | SMS delivery failures causing missed appointments; accidental PHI leakage. Mitigate with dual-channel email+SMS fallback and strict template allowlisting (no result values in notifications). | **Phase 1 (Launch)** |
| 6 | **Cloud Hosting, DB & Security Vendors** | Managed compute, PostgreSQL database, encrypted object storage, backups, monitoring, KMS/secrets | Strong encryption at rest/in transit; regional latency acceptable for Nigerian users; automated backup/PITR; clear data-residency disclosure for NDPA 2023 compliance; low fixed baseline cost suited to bootstrapping | Vendor lock-in, cross-border data transfer compliance gaps, runaway egress costs. Mitigate with containerised portable architecture, documented NDPA transfer assessment, and cost alerts. | **Phase 1 (Launch)** |
| 7 | **Legal, Privacy (DPCO) & Tax Advisers** | CAC/trademark clearance (`DEC-001`), NDPA 2023 / GAID compliance, DPIA review, DPA & commercial contracts, VAT/WHT advisory | Qualified Nigerian bar practice / NDPC-licensed Data Protection Compliance Organisation (DPCO) / ICAN-recognised tax practitioner | Proceeding live without formal sign-off (`RSK-003`). Mitigate by treating legal/DPCO sign-off as a hard pre-live gate. | **Phase 1 (Mandatory Gate)** |
| 8 | **Clinical Governance & Medical Advisers** | Review screening SOPs, presumptive-vs-confirmatory policy, consent/notice language, appeals & welfare protocols | Licensed Nigerian physician / clinical pathologist / MLS fellow with campus or toxicology governance experience; independent of Ally Care equity/outcome bonuses | Reputational harm or unsafe clinical copy. Mitigate by requiring written sign-off before pilot launch. | **Phase 1 (Mandatory Gate)** |
| 9 | **HMOs / TISHIP Administrators** | Potential future payer/benefit integration for eligible enrolled students under Tertiary Institution Social Health Insurance Programme | NHIA accreditation; formal benefit-coverage alignment; privacy-compliant billing interface (no raw screening exposure to insurers without lawful basis) | Regulatory scope creep, name confusion with **ALLY Healthcare Limited** (NHIA-accredited HMO — see `RSK-001`!). Only pursue after brand clearance and product-market validation. | **DEFERRED (Phase 3+)** |
| 10 | **Campus Health Centres & Counselling Units** | On-campus liaison, non-punitive student welfare, referral to voluntary support/rehabilitation resources | Institution-appointed focal lead; strict role-based separation from disciplinary offices | Conflating clinical support with punishment. Mitigate via explicit role separation and MOU clauses. | **Phase 1 (Institutional Stakeholder)** |
| 11 | **Regulatory / Standards Interfaces** (e.g., MLSCN public registers, NDPC filings, optional future health-authority reporting) | Compliance alignment, verification lookups, lawful reporting obligations only if legally mandated | Verified statutory basis only; never claim partnership, endorsement, or live portal integration without signed official instrument | Misrepresenting policy statements as mandates (`RSK-002`). Enforce strict marketing claims review. | **Compliance Only (No API Integration Assumed)** |

---

## 4. Partner Exclusivity & Conflict-of-Interest Policy (`PROPOSED`)

1. **No Outcome-Based Rebates:** Partner lab SLAs must prohibit rebates, volume bonuses, or fee adjustments contingent on positive or confirmatory detection rates.
2. **Non-Exclusive Referral Pathways:** Institutions may approve multiple verified partner laboratories for choice, redundancy, and surge capacity.
3. **Independent Confirmatory Separation:** Where practicable, confirmatory reference testing should be routed to an independent accredited reference facility (or a separately accredited confirmatory division under strict blind/chain-of-custody SOPs) rather than relying solely on the same technician who ran the preliminary immunoassay.
4. **No Kickbacks for Treatment Referrals:** If a student voluntarily seeks counselling or specialist care following a confirmed result, Ally Care receives zero referral fees from clinics, rehabilitation centres, or insurers.
5. **Trademark & Brand Boundary:** Avoid co-branding or partnerships that increase confusion with existing Nigerian health brands (`ALLYCare` / BAS Group or `ALLY Healthcare Limited`) while `DEC-001` remains open.

---

## 5. Cross-References

- Verification checklist: [`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md)
- Lab onboarding lifecycle: [`LABORATORY_ONBOARDING.md`](../11-operations/LABORATORY_ONBOARDING.md)
- Naming conflict details: [`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md)
- Technical integration adapters: [`INTEGRATION_STRATEGY.md`](../08-data-and-integrations/INTEGRATION_STRATEGY.md)
- Legal/template checklists: [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md)
