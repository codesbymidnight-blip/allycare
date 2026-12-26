# WS-4 Package 02 — NDPA 2023, Licensed DPCO & DPIA Review Package (`DEC-017`, `018`, `019`, `022`)

> **DRAFT ENGAGEMENT PACKAGE — NOT LEGAL ADVICE, CLINICAL PROTOCOL, OR REGULATORY APPROVAL.**  
> Prepared for review and redline by a licensed Nigerian Data Protection Compliance Organisation (DPCO) and privacy counsel before any live student health record is processed.

| Field | Value |
|---|---|
| **Document ID** | `WS4-PKG-002` |
| **Decisions Covered** | `DEC-017` (Cloud Residency), `DEC-018` (Controller/Processor & DPAs), `DEC-019` (Lawful Basis, Minors & DPIA), `DEC-022` (Retention & Legal Hold) |
| **Technical References** | [`../../09-security-and-compliance/DATA_PRIVACY_FRAMEWORK.md`](../../09-security-and-compliance/DATA_PRIVACY_FRAMEWORK.md), [`../../09-security-and-compliance/DATA_RETENTION_POLICY.md`](../../09-security-and-compliance/DATA_RETENTION_POLICY.md), [`../../09-security-and-compliance/SECURITY_ARCHITECTURE.md`](../../09-security-and-compliance/SECURITY_ARCHITECTURE.md) |
| **Status** | `PENDING EXTERNAL DPCO / COUNSEL REVIEW` |

---

## 1. Platform Technical Posture Provided to Counsel (Facts Only)

- Multi-tenant PostgreSQL 16 with `FORCE ROW LEVEL SECURITY` on **44/44 operational tables** and 4 least-privilege `NOBYPASSRLS` roles.
- Default University Dashboard shows **aggregate-only statistics** with server-side small-group suppression (`k = 5` provisional floor + complementary suppression). Individual student access requires role `UNI_CLINICAL_AUTH_VIEWER`, MFA, and documented lawful purpose (`FR-050`).
- Zero clinical outcomes, analyte names, or auth tokens are included in SMS/email notifications or application logs.
- Internal Operations staff hold **zero blanket clinical access**; emergency access requires dual-approved, expiring Break-Glass (`FR-055`).
- Current Terraform blueprint (`infra/cloud/terraform/variables.tf`) is **hard-locked to `staging`** until `DEC-017` clears.

---

## 2. `DEC-017` — Cloud Residency & Cross-Border Transfer Questionnaire

1. Is in-country Nigeria hosting legally mandatory for tertiary institution health-coordination data under NDPA 2023 and current NDPC guidance?
2. Compare:
   - **Option A:** Verified Nigerian Tier-3 local cloud (assess managed PG16 PITR, KMS, SLA, uptime maturity).
   - **Option B:** Global region (e.g., AWS `af-south-1` Cape Town or `eu-west-1` Ireland) with Standard Contractual Clauses (SCCs) + written Transfer Impact Assessment (TIA) + customer-managed encryption.
3. Confirm whether pilot institution contracts impose independent data-residency clauses.
4. Provide explicit written approval naming permitted primary region **and** backup/DR region.

---

## 3. `DEC-018` — Tripartite Controller / Processor Allocation & DPA Checklist

| Processing Activity | Proposed Role Allocation *(to be validated by DPCO)* | Counsel Verdict |
|---|---|---|
| Cohort roster, institutional eligibility & programme setup | **Institution:** Data Controller · **AP Care:** Data Processor | `[ ] Confirm / [ ] Revise` |
| Specimen collection, testing, clinical validation & result release | **Partner Lab:** Independent Data Controller *(for clinical records)* | `[ ] Confirm / [ ] Revise` |
| Platform security, MFA, Break-Glass & immutable `audit_events` | **AP Care:** Independent Data Controller *(security & audit obligation)* | `[ ] Confirm / [ ] Revise` |
| Aggregate `k`-suppressed institutional completion analytics | **Institution:** Data Controller · **AP Care:** Data Processor | `[ ] Confirm / [ ] Revise` |

**DPA Mandatory Clauses to Draft / Verify:** Purpose limitation (ban on secondary commercial use or outcome-linked pricing), sub-processor approval list (cloud, PSP, DND SMS, email), breach notification clocks, data-subject rights workflow, audit rights, and termination return/deletion rules.

---

## 4. `DEC-019` — Lawful Basis, Coerced Consent Risk, Minors (`< 18`) & NDPA §28 DPIA

- **Key Question:** For institution-approved drug-screening programmes, can student "consent" via checkbox ever be treated as *freely given* if participation is tied to onboarding/clearance?
  - Software currently supports configurable `authorisation_type` (`consent` vs. `institutional_policy_ack`) in `student_authorisations`.
  - Counsel must determine exact lawful basis & NDPA §30 sensitive-health-data condition, and redline plain-English student notice copy before live publishing.
- **Under-18 Students (16–17-year-old entrants):** Define verifiable parental/guardian notice or consent workflow, identity check, and edge cases.
- **NDPC Filing & DPO:** Confirm whether AP Care / institution meets Data Controller/Processor of Major Importance (DCMI/DCPMI) registration thresholds, and supply published **DPO name & contact email** for the public privacy notice.
- **NDPA §28 DPIA Structured Prompt:** Assess necessity & proportionality, stigma/discrimination risk (mitigated by non-punitive rules & calm Lavender/Plum UX), re-identification risk on small cohorts (`k` floor — confirm `k = 5`, `10`, or `11`), breach blast radius, and residual risk acceptance.

---

## 5. `DEC-022` — Configurable Retention & Legal-Hold Schedule *(Blank Pending Sign-Off)*

| Data Category | Technical Safeguard | Statutory / Clinical / Tax Minimum | Approved Retention Period | Disposal / Anonymisation Rule | Legal-Hold Override |
|---|---|---|---|---|---|
| Clinical screening & confirmatory results | Append-only versioned (`v+1`) | `[COUNSEL/CLINICAL INPUT]` | `[TBD]` | `[TBD — no hardcoded DELETE]` | Mandatory |
| Chain-of-Custody (`chain_of_custody_events`) | Append-only | `[COUNSEL/CLINICAL INPUT]` | `[TBD]` | `[TBD]` | Mandatory |
| Student notices & `student_authorisations` | Append-only | `[COUNSEL INPUT]` | `[TBD]` | `[TBD]` | Mandatory |
| Financial double-entry ledger & tax records | Balanced immutable | `[FIRS / FINANCE INPUT]` | `[TBD]` | `[TBD]` | Mandatory |
| Security & access `audit_events` | Append-only | `[COUNSEL / SECURITY INPUT]` | `[TBD]` | `[TBD]` | Mandatory |
| Transient async CSV exports | Short TTL + watermark | Operational minimisation | `[TBD — e.g. 24–72h]` | Automated expire | Pause on hold |
| Physical specimens | Held solely by partner lab | Lab/MLSCN standard | Lab-owned SOP | Lab-owned SOP | Per lab SOP |

---

## 6. DPCO Return Sign-Off

- **DPCO / Counsel Name & Registration No.:** `____________________`
- **Signed NDPA §28 DPIA & Residency Opinion Ref (`GATE_B_LEGAL_SIGNOFF_REF`):** `____________________`
- **Date:** `____________________`
