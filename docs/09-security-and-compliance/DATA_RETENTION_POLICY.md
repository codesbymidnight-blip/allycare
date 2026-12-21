# Ally Care — Data Retention & Secure Disposal Policy

| Field | Value |
|---|---|
| **Document ID** | `SEC-008` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Privacy / Compliance Lead (pending appointed DPO) |
| **Source References** | `SRC-001` (Sections 3, 8–9, 14, 18), `EXT-021`, `EXT-023` |
| **Dependencies** | [`DATA_PRIVACY_FRAMEWORK.md`](DATA_PRIVACY_FRAMEWORK.md), [`REGULATORY_RESEARCH.md`](REGULATORY_RESEARCH.md), [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](CLINICAL_GOVERNANCE_REQUIREMENTS.md) |

> [!WARNING]
> **All Durations Are `PROPOSED` — NOT Statutory Legal Advice:** No duration in this table is presented as Nigerian statutory law. **Every single retention period below is marked `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF`** and must be confirmed against current **NDPA 2023 / NDPC GAID**, **MLSCN guidelines**, **Nigerian tax/FIRS/CAMA obligations**, **statute-of-limitations guidance**, and **host-institution policies** by qualified Nigerian legal and clinical advisers prior to live student data processing (Gate B).

---

## 1. Guiding Principles

1. **Keep Only as Long as Necessary & Defensible:** Fulfil clinical traceability, dispute/appeal defence, tax/financial audit, and institutional obligations — then securely delete or irreversibly anonymise.
2. **Physical Specimens Stay Outside Ally Care:** Ally Care never collects, stores, or disposes of physical biological specimens (`SRC-001` §3). Partner labs hold sole physical retention/biohazard disposal duty.
3. **Never Silently Erase Active Disputes or Legal Holds:** A legal hold immediately suspends scheduled automated purging across linked records.
4. **Immutable Records Use Retention Expiry, Not Routine `UPDATE`/`DELETE`:** Authorised results, ledger journals, and audit events remain immutable throughout their active retention window; end-of-life disposal follows approved formal purge/crypto-shredding jobs.

---

## 2. Category-by-Category Retention Schedule Framework

| # | Data Category | Custody / System | Proposed Active + Archive Retention | Status | End-of-Life Action |
|---|---|---|---|---|---|
| 1 | **Physical Biological Specimens (Urine / Oral Fluid / Split Bottle B)** | **Partner Laboratory ONLY** *(Ally Care stores ZERO specimens)* | Per Partner Lab SOP, MLSCN standard & institutional contract (typically shorter for negatives vs. disputed positives) | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Certified biohazard destruction logged by Partner Lab |
| 2 | **Screening Coordination Metadata** (orders, appointments, attendance, pseudonymised specimen IDs) | Ally Care DB | **Active + 5–7 years** post programme close *(confirm alignment with result & dispute rules)* | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Purge or irreversibly de-identify to aggregate stats |
| 3 | **Result Records, Confirmatory Links & Correction Versions** | Ally Care DB + Partner Lab LIS | **Minimum 7–10 years** *(confirm exact Nigerian clinical/medical-record & minor age-of-majority limitation rule!)* | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Approved archival disposal / crypto-shredding (preserve anonymous aggregates) |
| 4 | **Chain-of-Custody (CoC) Digital Events** | Ally Care DB | **Matched to Result Record retention (7–10 years)** | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Dispose together with parent screening result |
| 5 | **Notice, Consent & Lawful Authorisation Records** | Ally Care DB | **Matched to Result Record + 1–2 years buffer** (proof of lawful basis throughout lifecycle & disputes) | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Approved archive purge once no linked clinical record remains |
| 6 | **Financial Ledger Journals, Invoices, Waivers, Refunds & Tax/Recon Records** | Ally Care DB (`M09`) | **Minimum 6–7 years** after financial year-end *(confirm exact FIRS / CAMA Nigerian statutory requirement with tax counsel)* | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Archive-only cold store, then controlled purge after tax audit window |
| 7 | **Tamper-Evident Audit Logs** (`audit_events`) | Append-only DB / WORM archive | **5–7 years** (hot searchable 1–2 yrs; cold WORM remainder) | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | WORM expiry rule auto-expires only outside legal hold |
| 8 | **Operational / Debug Application Logs** (zero PII/PHI!) | Log aggregator | **30–90 days** hot tier | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Automatic rolling rotation deletion |
| 9 | **Support Tickets, Disputes & Appeals** | Ally Care DB (`M12`) | **3–5 years** post closure (*result disputes matched to Result Record retention*) | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Scrub PII / delete attachments; keep anonymised metrics |
| 10 | **Async Generated Exports** (CSV/PDF/ZIP reports) | Private Object Storage | **`24–72 hours`** post generation (signed download link `<= 5 min` TTL) | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Automated bucket lifecycle deletion (audit metadata row kept!) |
| 11 | **Cohort Roster Import Source Files** (raw CSV/XLSX uploads) | Private Object Storage | **`30–90 days`** post verified import & error resolution | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Automated deletion after import audit receipt recorded |
| 12 | **Inactive / Abandoned Unverified Student Accounts** (zero orders/consents/payments) | Ally Care DB (`M01`) | **`12–18 months`** after last activity (with advance notice before purge) | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Secure deletion of personal identifiers |
| 13 | **Provider MLSCN / EQA / Verification Evidence Files** | Private Object Storage (`M05`) | **Active validity + 7–10 years** (matches clinical results authorised under that license!) | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Controlled purge once no historical result depends on license |
| 14 | **Encrypted Automated Backups & Snapshots** | Isolated Backup Store | **Rolling 30–90 days** daily/weekly snapshots (+ encrypted annual recovery archive if approved) | `PROPOSED — REQUIRES LEGAL/CLINICAL SIGN-OFF` | Rolling snapshot expiration (see §4) |

---

## 3. Legal-Hold & Dispute Freeze Workflow

When a **student result appeal**, **court order**, **NDPC investigation**, **MLSCN inquiry**, or **financial fraud audit** occurs:
1. Legal Counsel / DPO / `QA_AUDITOR` places a **`LEGAL_HOLD`** flag (with case reference, scope, reason, authoriser, and review date) on affected student/order/tenant/provider records inside Workspace 5.
2. Scheduled retention-purge jobs **must check `legal_hold_active = false`** before touching any row or object — **fail closed** (skip and alert if hold table unreachable!).
3. Legal Hold lifts **only** via documented sign-off from Legal Counsel / DPO + Founder, logged immutably in `audit_events`.

---

## 4. Secure Deletion, Crypto-Shredding & Backup-Expiry Handling

- **Primary Database & Object Storage:** Verified disposal jobs execute transactional deletes + object-storage permanent version deletion (ensuring versioning/trash does not resurrect purged files) and emit a **non-PII Disposal Certificate row** in `audit_events` (`record_count`, `category`, `retention_rule_ver`, `job_id`, `completed_at_utc`).
- **Crypto-Shredding Option (`PROPOSED` — linked to `SEC-OPEN-01`):** If per-record or per-tenant KMS envelope encryption is selected prior to launch, destroying the tenant/record DEK renders historical encrypted payloads permanently unreadable across both primary storage and older immutable backups immediately — while retaining structural integrity of ledger totals/hashes.
- **Backup-Expiry Reality (No False Erasure Claims):** Explain clearly in Privacy Notices and DPA schedules that deleted records **may persist transiently inside immutable encrypted backups** strictly until the rolling backup snapshot expires (`30–90 days` proposed). Backups are **never** restored into production merely to purge a single record; if a full disaster recovery restore ever executes, the **post-restore replay log of completed deletions** must be re-applied before re-opening traffic!

---

## 5. Open Decisions Requiring Review Before Gate B

- Confirm exact Nigerian statutory retention floor for medical/laboratory records & **under-18 minor records** (limitation clock may start at age 18!).
- Confirm FIRS/CAMA tax retention exact duration for Nigeria financial ledgers.
- Confirm exact post-disposal certificate retention format with institutional counsel (including **institution offboarding / contract termination** return-vs-delete timelines).
