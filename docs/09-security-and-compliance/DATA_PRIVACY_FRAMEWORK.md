# Ally Care — Data Privacy Framework (NDPA 2023 & NDPC GAID)

| Field | Value |
|---|---|
| **Document ID** | `SEC-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Privacy / Compliance Lead (pending appointed DPO) |
| **Source References** | `SRC-001` (Sections 3, 7–8, 10, 14, 18), `EXT-023` |
| **Dependencies** | [`REGULATORY_RESEARCH.md`](REGULATORY_RESEARCH.md), [`DATA_RETENTION_POLICY.md`](DATA_RETENTION_POLICY.md), [`INCIDENT_RESPONSE_PLAN.md`](INCIDENT_RESPONSE_PLAN.md), [`AUDIT_AND_LOGGING_POLICY.md`](AUDIT_AND_LOGGING_POLICY.md) |

> [!CAUTION]
> **Legal Disclaimer:** This document is an **operational privacy engineering framework** aligning product design with Nigeria's **Data Protection Act (NDPA), 2023** and the **Nigeria Data Protection Commission (NDPC) General Application and Implementation Directive (GAID)**. It is **not legal advice**. Controller/Processor allocation, exact lawful bases, consent/authorisation wording, small-group suppression `k`-threshold, cross-border transfer mechanisms, and DPO/DCMI filings **must be reviewed and signed off by qualified Nigerian privacy counsel / a licensed DPCO before processing live student data**.

---

## 1. Data Controller vs. Data Processor Role Analysis

> **OPEN LEGAL DECISION (`PRIV-OPEN-01`):** Under the NDPA 2023, statutory obligations differ sharply between a **Data Controller**, **Joint Controller**, and **Data Processor**. The matrix below outlines Ally Care's *working operational hypothesis* — **exact contractual allocation must be drafted and confirmed by Nigerian legal counsel** in the MSA, DPA, and tripartite agreements.

| Processing Activity | Tertiary Institution (University/Poly/CoE) | Partner Laboratory (MLSCN-Verified) | Ally Care Health Technologies Ltd (`Proposed`) | Legal Review Required |
|---|---|---|---|---|
| **Determining screening programme mandate, eligible student cohorts, policy & institutional purpose** | **Likely Data Controller** | Not applicable | **Likely Data Processor** (acts on documented institutional instructions) | Confirm if Ally Care co-determines UX/platform analytics purposes. |
| **Cohort roster import, scheduling, appointment & payment coordination, notifications** | **Likely Data Controller** | Receives assigned booking only (limited Processor/Independent Controller scope) | **Likely Data Processor** (for institution) | Verify sub-processor disclosures for PSP, SMS, email, and cloud hosts. |
| **Specimen collection, clinical testing, MLS interpretation, validation, CoC & clinical record keeping** | Not clinical operator | **Likely Independent Data Controller** (statutory clinical/MLSCN obligations) | **Likely Data Processor / Routing Conduit** (never alters clinical output) | Confirm legal liability boundary & result-release authority. |
| **Platform account security, audit logging, fraud prevention, product reliability metrics (de-identified)** | Recipient of compliance assurances | Recipient of compliance assurances | **Likely Independent Data Controller** (for core platform security/integrity) | Document strictly in Privacy Notice & DPA. |
| **Aggregate anonymised institutional reporting** | Controller / Recipient | Not applicable | Processor executing suppression rules | Verify whether truly anonymised vs. pseudonymous under NDPA. |

**Mandatory Pre-Pilot Deliverable:** Signed **Data Processing Agreements (DPAs)** between (a) Institution ↔ Ally Care and (b) Partner Lab ↔ Ally Care (or tripartite schedule), specifying sub-processors, breach notification clocks, audit rights, data return/deletion, and strict prohibition on secondary commercial reuse of student data.

---

## 2. Lawful Basis & Sensitive Personal Data (NDPA 2023, Section 30)

Drug-screening participation, specimen status, screening results, confirmatory results, and optional health-related accessibility accommodations constitute **Sensitive Personal Data** (health status / medical information) under **NDPA 2023 Section 30** (`EXT-023`).

- **Strict Heightened Standard:** Processing sensitive personal data requires **both** a general lawful basis (e.g., consent, legal obligation, legitimate/public interest as advised by counsel) **and** a **Section 30 condition** — typically **explicit consent** or another narrow statutory exception (e.g., health/preventive medicine obligations managed under professional confidentiality, or substantial public interest backed by law).
- **Important Caution on Student Consent in Mandatory Programmes:** Where a tertiary institution mandates screening as a campus policy, privacy counsel must evaluate whether student consent is *genuinely freely given* under NDPA principles — and if not, what alternative statutory/institutional lawful basis + safeguards apply (rather than relying on coerced checkbox "consent").
- **Zero Secondary Use:** Screening data may **never** be sold, used for marketing/profiling, shared with prospective employers, or fed into AI model training.

---

## 3. Notice, Consent & Authorisation Architecture (`FR-018`)

The platform implements **versioned, immutable, auditable notice & authorisation records** without hardcoding legal text inside application code:

| Captured Attribute | Purpose |
|---|---|
| `notice_version_id` & `text_sha256_hash` | Exact institutional privacy notice & screening disclosure presented to the student. |
| `authorisation_type` | `explicit_consent` / `policy_acknowledgement` / `parental_guardian_consent` *(if student `< 18` — see §8)* — exact enum confirmed by counsel. |
| `recipient_scope_ack` | Explicit disclosure of **who** can see results (e.g., Student only; Authorised Campus Medical/Counselling Lead under documented purpose; Partner Lab for testing/confirmation). |
| `granted_at_utc` & `method` | Timestamped electronic capture method + session/correlation metadata (no unnecessary biometrics). |
| `withdrawal_or_objection_state` | Supports revoking optional consents or flagging withdrawal requests for human legal/institutional review (**never silently deletes prior historical records**). |

> **Flagged for Legal & Clinical Review (`PRIV-OPEN-02`):** Exact wording of the Student Privacy Notice, Drug-Screening Informed Authorisation, Minor/Under-18 Guardian Flow, and Confirmatory Testing Disclosure **must be drafted/approved by Nigerian legal counsel and clinical adviser**. Staging uses clearly marked placeholder synthetic notice copy tagged `DRAFT — NOT FOR LIVE USE`.

---

## 4. Core Privacy Principles Mapped to Controls

| NDPA Principle | Ally Care Technical / Operational Control |
|---|---|
| **Purpose Limitation** | Screening records processed strictly for coordinated screening, confirmatory follow-up, authorised welfare support, and quality audit. Automated disciplinary hooks prohibited (`FR-039`, `WNT-001`). |
| **Data Minimisation** | No NIN/BVN, full home address, photo ID scans, or unrelated medical history collected unless counsel explicitly proves statutory necessity. Physical specimen labels use **pseudonymised non-PII barcodes** (`FR-030`). |
| **Accuracy** | Student self-check of cohort match details; correction/dispute workflow (`FR-053`); immutable lab result amendment workflow preserving history (`FR-038`). |
| **Storage Limitation** | Category-specific retention framework with automated expiry for async exports & logs ([`DATA_RETENTION_POLICY.md`](DATA_RETENTION_POLICY.md)). |
| **Integrity & Confidentiality** | TLS 1.3, AES-256 at rest, RBAC+ABAC+RLS, MFA, privacy-safe SMS/email templates (`FR-045`), redacted logs, zero PHI in URLs/analytics (`NFR-004`). |
| **Accountability** | Append-only audit logs (`FR-052`), DPIA documentation, DPO oversight, annual Compliance Audit Returns (CAR), vendor DPAs. |

---

## 5. Small-Group Suppression (`FR-049`)

To prevent indirect re-identification on the University Dashboard and exports:
- **Primary Suppression:** Any aggregate metric cell representing fewer than `k` students (excluding zero only where safe from deductive inference — evaluate complementary suppression carefully!) displays `"Suppressed (< k)"` instead of an exact count or percentage.
- **Complementary (Secondary) Suppression:** If suppressing one faculty cell allows inferring its exact value by subtracting all other visible faculties from the campus total, the server suppresses at least the next-smallest cell too.
- **Export Parity:** Suppression executes identically on UI charts, CSV/PDF exports, and API payloads.

> **Flagged for Privacy Review (`PRIV-OPEN-03`):** **`k = 5`** is adopted strictly as a **`PROPOSED` technical baseline** for MVP prototyping. Qualified privacy counsel / DPO must confirm the final `k` threshold (e.g., `5`, `10`, or `11`) and zero-cell rule prior to Gate B live deployment.

---

## 6. Data Subject Rights Workflow

Requests enter via **Student Portal / Support (`FR-053`)** or DPO contact email, verified for identity to prevent social-engineering disclosures, logged in Workspace 5, and tracked against statutory NDPA response timelines (*confirm exact day-count SLA with DPCO under GAID*).

| Right | Operational Handling & Clinical/Legal Boundary |
|---|---|
| **Right of Access / Copy** | Students download their own authorised result summary, consent history, appointments, and payment receipts inside Student Portal. Extra-system requests fulfilled via verified secure channel. |
| **Right to Rectification** | Profile typos (email/phone) self-corrected with re-verification; institutional matric errors routed to Uni Admin. **Clinical results cannot be edited by student or Ally Care** — disputed results trigger formal Partner Lab review/amendment preserving original version (`FR-038`). |
| **Right to Erasure ("Right to be Forgotten")** | **Qualified Limit:** Erasure applies to optional/non-essential data, inactive accounts past retention, or marketing preferences. **Clinical result records, CoC logs, authorisation records, financial ledgers, and audit trails are subject to legal/clinical/tax retention obligations** — Ally Care explains exact legal basis for retention rather than silently deleting evidential history. |
| **Right to Restrict / Object** | Flag disputed records as `UNDER_DISPUTE` pending review; allow opt-out of non-mandatory announcements (`FR-046`). Mandatory security/result-update notices cannot be opted out while order is active. |
| **Right to Data Portability** | Provide structured machine-readable export (JSON/CSV) of student-provided profile, booking, and released result records upon verified request. |
| **Right to Complain to NDPC** | Privacy Notice clearly states the student's right to escalate unresolved privacy complaints directly to the **Nigeria Data Protection Commission (NDPC)**. |

---

## 7. Cross-Border Data Transfer Assessment (`DEC-017`)

If cloud hosting, PostgreSQL, Redis, object storage, email/SMS providers, or APM observability tools process personal data **outside Nigeria**, **NDPA 2023 cross-border transfer rules** apply (`EXT-023`).

- **Open Hosting Decision (`DEC-017`):** Compare:
  - *Option A (Preferred for Sensitivity, Higher Cost/Ops Check):* Verified Nigeria in-country cloud region/data centre meeting security, backup-redundancy, and KMS standards.
  - *Option B (Global Cloud Region + Transfer Safeguards):* Established global cloud region (e.g., EU/UK/South Africa) **only** after verifying (i) NDPC adequacy decision status (where applicable), (ii) executed **Standard Contractual Clauses (SCCs)** / equivalent legal transfer instruments approved by Nigerian counsel, (iii) Transfer Impact Assessment (TIA), and (iv) strong encryption + access controls.
- **Sub-Processor Rule:** Zero sub-processors added to production without Privacy/DPO review, DPA coverage, and cross-border classification.

---

## 8. Special Considerations: Minors / Under-18 Students

Nigerian university entrants occasionally include students aged **16–17**. Processing data of minors triggers heightened protection under NDPA 2023:
- Capture `date_of_birth` (or validated age-band flag if full DOB not strictly needed) during onboarding.
- **Flagged for Legal Review (`PRIV-OPEN-04`):** Counsel must determine whether parental/guardian notice or verifiable consent is required for `< 18` students across screening participation, confirmatory testing, and result disclosure — and design safeguards if parents/guardians request disclosure.

---

## 9. DPIA Trigger & Template Outline (NDPA 2023, Section 28)

Because Ally Care conducts **large-scale systematic processing of sensitive health-adjacent personal data of vulnerable/dependent cohorts (students)**, a formal **Data Protection Impact Assessment (DPIA)** is **MANDATORY prior to live student data processing (Gate B)**.

| DPIA Section | Required Content |
|---|---|
| 1. **Processing Description** | Data flow diagram (`THREAT_MODEL.md`), data categories, roles (Student, Lab, Uni, Ally Care), volumes, retention summary. |
| 2. **Necessity & Proportionality** | Why each data field exists; minimisation proof; alternatives considered (e.g., pseudonymised specimen IDs, aggregate-by-default dashboards). |
| 3. **Lawful Basis & Section 30 Analysis** | Counsel-confirmed basis per activity + minor/under-18 handling + consent validity assessment. |
| 4. **Risks to Student Rights & Freedoms** | Re-identification, stigma, wrongful discipline, unauthorised disclosure, false presumptive positive harm, vendor breach. |
| 5. **Mitigation Controls** | Link to `SEC-001` controls, `FR-035`, `FR-039`, `FR-049`, `FR-055`, DPAs, clinical SOPs, encryption, access controls. |
| 6. **Residual Risk & Sign-Off** | Residual risk score, DPO opinion, Founder/Controller sign-off, NDPC consultation decision (if high residual risk persists), annual review date. |

---

## 10. DCMI Registration & DPO Readiness Checklist

Items below are **required to assess and execute prior to Gate B live operations** (confirm exact current NDPC thresholds, fees, and filing portals directly with Nigerian privacy counsel / licensed DPCO):

- [ ] **Determine DCMI / DCPMI Classification:** Verify whether Ally Care meets NDPC's **Data Controller / Processor of Major Importance** thresholds (given sensitive health-data processing scale) and register with **NDPC** within statutory timelines.
- [ ] **Appoint Designated / Certified DPO:** Designate a suitably qualified **Data Protection Officer** (internal or outsourced DPCO-supported model appropriate for bootstrapped launch), publish DPO contact channel inside Privacy Notice.
- [ ] **Annual Compliance Audit Return (CAR):** Schedule annual NDPC Compliance Audit via a licensed **DPCO** (Data Protection Compliance Organisation) where threshold-applicable.
- [ ] **Maintain RoPA (Record of Processing Activities):** Living inventory of every table, field category, purpose, recipient, sub-processor, transfer region, and retention window.
- [ ] **Staff Privacy & Confidentiality Training:** Mandatory onboarding confidentiality undertaking + annual NDPA/stigma-free-handling refresher for all Ally Care staff and partner-lab portal users.
- [ ] **Breach Register & 72-Hour Assessment Ready:** Operationalise [`INCIDENT_RESPONSE_PLAN.md`](INCIDENT_RESPONSE_PLAN.md) before any student record enters production.
