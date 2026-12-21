# Ally Care — Regulatory Research & Applicability Matrix (Nigeria)

| Field | Value |
|---|---|
| **Document ID** | `SEC-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Compliance & Strategy Lead |
| **Source References** | `SRC-001` (Sections 2–4, 18), `EXT-018`–`EXT-024`, `EXT-029` |
| **Dependencies** | [`RESEARCH_SOURCE_REGISTER.md`](../01-market-research/RESEARCH_SOURCE_REGISTER.md), [`DATA_PRIVACY_FRAMEWORK.md`](DATA_PRIVACY_FRAMEWORK.md), [`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md) |

> [!CAUTION]
> **Not Legal Advice / Non-Endorsement Notice:** This research document synthesises publicly known Nigerian statutory frameworks to inform product architecture and pre-pilot legal engagement. It is **not legal advice**, **not regulatory clearance**, and **does not imply endorsement, partnership, mandate, or portal integration** with NDLEA, the Federal Ministry of Education, MLSCN, NHIA, NAFDAC, or NDPC. All statutory interpretations and obligations must be verified against **current gazetted legislation and circulars** by qualified Nigerian legal counsel prior to live launch.

---

## 1. Applicability Classification Summary

| Regulator / Statute | Applicability Tier | Who Bears Primary Duty? | Summary Relevance to Ally Care |
|---|---|---|---|
| **NDPA 2023 & NDPC GAID** (`EXT-023`) | **CORE / LIKELY APPLICABLE** | Ally Care, Institutions, & Partner Labs (roles per DPA) | Sensitive health data (Section 30), DPIA (Section 28), DCMI/DCPMI registration, DPO, CAR, cross-border transfers, breach notification. |
| **MLSCN Act, 2003 (ss. 4(h), 19(d)) & MLSCN-AS** (`EXT-021`) | **CORE / PARTNER-FACING** | **Partner Laboratories** (Ally Care verifies credentials — NOT itself a registered lab) | Statutory lab registration, resident MLS practicing license & supervision, ISO 15189 accreditation distinctions, EQA/PT, SOPs. |
| **Corporate & IP Law (CAC & Trademarks Registry)** (`EXT-029`) | **CORE / CORPORATE** | Ally Partners / Operating Entity | Entity incorporation, tax registration (TIN/VAT/WHT), trademark clearance (**`DEC-001` — `BLOCKED`** due to active `ALLYCare` overlap, `EXT-025`–`EXT-028`). |
| **Public Procurement Act, 2007 & Institutional Statutes** (`EXT-024`) | **CORE FOR PUBLIC INSTITUTIONS** | Federal/State Tertiary Institutions & Ally Care (bidding/contracting) | Compliant procurement pathways, Senate/Council/VC/Bursary/Health-Directorate/Legal approvals; state/private institutions apply separate internal rules. |
| **NHIA / TISHIP** (`EXT-022`) | **CONDITIONAL** | Partner HMOs, Campus Clinics, Institutions (only if integrated) | Applicable **only** if Ally Care later integrates TISHIP/HMO eligibility, coverage billing, or reimbursement. **Inactive at launch.** |
| **NDLEA & FME Policy Framework** (`EXT-018`) | **CONDITIONAL** | Federal/State Institutions & NDLEA (policy level) | July 2025 meeting proposed student drug integrity testing — **context only, NOT a mandate/endorsement**. Any future NDLEA interface requires formal written approval & technical agreement. |
| **NAFDAC** | **CONDITIONAL / PARTNER-FACING** | Test-kit manufacturers, importers, & **Partner Labs** | Governs IVD test kits, immunoassay cassettes, and laboratory reagents procured/used by partner labs — **not Ally Care coordination software**. *(Re-assess if Ally Care ever distributes software classified as SaMD.)* |
| **NAICOM** | **NOT CURRENTLY APPLICABLE** | Insurers / Insurance Brokers | Governs insurance products, underwriting, and brokerage. **Not applicable** unless Ally Care launches or embeds insurance products in the future. |
| **FCCPC / CBN Payment Ecosystem** | **CONDITIONAL / MONITOR** | Licensed PSPs (Paystack/Flutterwave/etc.) & Ally Care (merchant) | Consumer protection transparency (`FCCPC`) applies to student-facing fees/refund terms; **CBN payment licensing** stays with licensed PSPs — Ally Care must **never** hold unlicenced escrow/wallets (`NFR-017`). |

---

## 2. Core / Likely Applicable Frameworks

### 2.1 Nigeria Data Protection Act (NDPA), 2023 & NDPC GAID (`EXT-023`)
- **Sensitive Personal Data (Section 30):** Health/screening statuses require strict lawful basis + Section 30 condition, heightened safeguards, and strict purpose limitation.
- **Data Protection Impact Assessment (Section 28):** Required prior to high-risk processing of sensitive health data at institutional scale.
- **DCMI / DCPMI Registration & Compliance Audit Returns (CAR):** Verify classification as a Data Controller/Processor of Major Importance and register with NDPC; retain a licensed DPCO for annual CAR filings where required.
- **Data Protection Officer (DPO):** Designate a certified/qualified DPO overseeing governance, DPIAs, requests, and breach escalation.
- **Cross-Border Transfers & Breach Notification:** Operationalised in [`DATA_PRIVACY_FRAMEWORK.md`](DATA_PRIVACY_FRAMEWORK.md) and [`INCIDENT_RESPONSE_PLAN.md`](INCIDENT_RESPONSE_PLAN.md).

### 2.2 Medical Laboratory Science Council of Nigeria (MLSCN) Act, 2003 (`EXT-021`)
**Crucial Positioning Rule:** Ally Care **is NOT a medical laboratory**, does **not** perform tests, does **not** collect specimens, and therefore does **not** operate as an MLSCN-licensed laboratory. Instead, Ally Care enforces **partner-laboratory credential verification** (`FR-021`, `FR-022`, [`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md)).

- **Statutory Mandate (Sections 4(h) & 19(d) — verify exact current wording with counsel):** Regulates and inspects medical laboratory facilities, personnel licensing, equipment, and standards in Nigeria.
- **Statutory Registration vs. ISO 15189 Accreditation (`MLSCN-AS`):**
  - *Statutory Registration:* Mandatory legal baseline for operating a medical laboratory in Nigeria.
  - *ISO 15189 (5-stage MLSCN Accreditation Service — MLSCN-AS):* Higher-tier voluntary/competence accreditation covering quality management and technical competence. **Product Rule:** UI and sales materials must **never** conflate statutory registration with ISO 15189 accreditation (`PROVIDER_VERIFICATION.md` §3).
- **Partner Lab Verification Checklist Items (subject to current MLSCN circular verification):**
  1. Valid MLSCN facility registration & current annual renewal.
  2. Resident **Medical Laboratory Scientist (MLS)** with current annual practicing license and **`>= 5 years` post-NYSC experience** (*verify current exact threshold in MLSCN rules*).
  3. **Sealed MOU / supervisory agreement** where the laboratory owner is a non-MLS corporate/investor entity.
  4. Approved **floor plan** & biohazard waste-disposal arrangement.
  5. Operational **equipment covering `>= 50%` of listed test menu** (*verify current inspection standard against MLSCN guidelines*).
  6. Active **Laboratory Information System (LIS)** or auditable record system, documented **SOPs**, **Quality Manual**, and **Safety Manual**.
  7. Participation in **External Quality Assessment (EQA) / Proficiency Testing (PT)** schemes.

### 2.3 Federal, State & Private Tertiary Institutional Governance (`EXT-024`)
- **Federal Institutions:** Subject to the **Public Procurement Act, 2007** (where institutional funds/contracts trigger threshold rules), plus internal approvals across **Vice-Chancellor/Provost/Rector**, **University Senate/Governing Council**, **Bursary**, **Directorate of Health Services**, and **Legal Unit**.
- **State & Private Institutions:** Follow respective state procurement laws or private board/trustee charters.
- **Platform Implication:** Programme creation enforces `drafted → institution approval → approved/published` (`FR-011`) — zero live student onboarding without documented written institutional sign-off.

---

## 3. Conditional Frameworks (Feature-Flagged — Inactive at Launch)

| Framework | Activation Trigger | Prohibited Action Prior to Trigger |
|---|---|---|
| **NHIA / TISHIP** (`EXT-022`) | Future institution contract integrating student TISHIP benefits or HMO reimbursement billing. | Do not advertise TISHIP coverage, bill TISHIP claims, or store HMO enrollee numbers at launch. |
| **NDLEA / FME** (`EXT-018`) | Only under a **formal written government/agency approval & executed technical agreement**. Public context: July 2025 NDLEA/FME Abuja meeting proposed compulsory/random student drug tests alongside Substance Use Prevention Units & Drug Desk Officers — **stakeholder resistance exists (`EXT-020`: NANS, ASUU, CVC)**. | **NEVER** claim NDLEA/FME partnership, endorsement, national mandate, or build unapproved portal integrations or scraping (`WNT-004`). |
| **NAFDAC** | Only if Ally Care shifts beyond workflow coordination to importing/distributing diagnostic kits, devices, or diagnostic-algorithm software (SaMD). | Partner labs remain solely responsible for procuring NAFDAC-compliant reagents/kits and documenting assay cutoffs. |
| **CBN Payment Rules** | Only if Ally Care considers holding pooled student funds, operating digital wallets, or acting as a payment facilitator/sub-merchant aggregator. | Use **licensed PSPs** (e.g., direct split payouts / hosted checkout per `NFR-017`, `FR-041`) — Ally Care never holds customer wallet balances. |

---

## 4. Not Currently Applicable

- **NAICOM (Insurance Regulation):** Ally Care does not underwrite, broker, or bundle health/indemnity insurance policies at launch.
- **HIPAA (US) / GDPR (EU):** Referenced occasionally in global benchmarks (`EXT-010`–`EXT-014`) as engineering *best-practice inspiration* only — Nigerian **NDPA 2023** governs domestic processing (unless Ally Care later processes EU/UK/US residents).

---

## 5. Exact Questions Requiring Qualified Nigerian Legal & Regulatory Review

All items below must be submitted to **qualified Nigerian legal counsel, a licensed DPCO, and/or MLSCN-knowledgeable regulatory adviser** before **Gate B (Live Student Data Processing)**:

1. **Controller / Processor Allocation:** Under the NDPA 2023, confirm exact Controller vs. Joint Controller vs. Processor status among Ally Care, the tertiary institution, and partner laboratories for (a) roster/booking coordination, (b) specimen/result processing, and (c) aggregate reporting.
2. **Lawful Basis in Mandatory Campus Policies:** If a university requires drug screening as a condition of matriculation/hostel clearance, can consent be relied upon as *freely given* under NDPA/GAID — or must the institution establish a separate statutory/public-interest lawful basis alongside Section 30 health-data conditions?
3. **Under-18 / Minor Students:** What exact parental/guardian consent, notice, and result-disclosure rules apply to 16- and 17-year-old tertiary students in Nigeria?
4. **Result Disclosure Boundaries:** What exact legal authority is required before a **University Health Centre / Counselling Unit** (`UNI_CLINICAL_AUTH_VIEWER`) may access student-level results vs. student-only release?
5. **Exact Small-Group Suppression Floor (`k`):** What minimum cell size (`k`) and zero-cell masking rule satisfy NDPA anonymisation standards for aggregate university reporting?
6. **Cross-Border Hosting (`DEC-017`):** Is in-country Nigeria hosting legally required for health/screening coordination data, or are approved global cloud regions permissible under NDPC adequacy/SCC/safeguard mechanisms?
7. **DCMI/DCPMI & CAR Deadlines:** Confirm exact registration timeline, fee band, DPO certification criteria, and annual Compliance Audit Return (CAR) obligations under current NDPC GAID guidance.
8. **Exact Breach Notification Clocks:** Confirm current NDPC 72-hour notification trigger details, prescribed reporting format, and data-subject notification threshold/timeline under NDPA 2023 & GAID.
9. **MLSCN Current Rules & Partner Verification:** Verify current MLSCN statutory inspection rules (including post-NYSC supervision years, sealed non-MLS owner MOU requirements, equipment percentage thresholds, and official verification channel for checking licenses) — confirm Ally Care's verification workflow creates **zero unlicensed lab-operation exposure**.
10. **Clinical Liability & Indemnity Split:** Draft watertight tripartite liability, indemnity, and professional-indemnity insurance minimums protecting Ally Care (as coordinator) from lab testing errors, sample mix-ups, or institutional misuse of results.
11. **Evidential / Retention Periods:** Confirm statutory Nigerian retention requirements for (a) medical/lab results, (b) chain-of-custody records, (c) consent records, (d) financial/FIRS tax records, and (e) audit logs (see [`DATA_RETENTION_POLICY.md`](DATA_RETENTION_POLICY.md)).
12. **Public Procurement & Institutional Contracting:** Confirm compliant contracting route for pilot federal/state/private institution (including whether student-paid coordination fees trigger Procurement Act review or bursary remittance rules).
13. **CAC & Trademark Conflict (`DEC-001`):** Execute formal Nigerian Trademarks Registry & CAC availability search covering classes **35, 36, 42, 44** given active `ALLYCare` / BAS Group overlap (`EXT-025`–`EXT-029`).
14. **Tax, VAT, WHT & Consumer Protection:** Confirm VAT/WHT treatment across multi-party fee splits (PSP → Lab → Ally Care → Institution) and FCCPC fairness/refund disclosure obligations for students.
