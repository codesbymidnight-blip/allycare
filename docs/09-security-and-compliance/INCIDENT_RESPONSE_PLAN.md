# Ally Care — Security, Privacy & Clinical-Confidentiality Incident Response Plan

| Field | Value |
|---|---|
| **Document ID** | `SEC-009` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Security Lead & DPO (with Founder approval) |
| **Source References** | `SRC-001` (Sections 3–4, 11, 14), `EXT-023` |
| **Dependencies** | [`INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md), [`DATA_PRIVACY_FRAMEWORK.md`](DATA_PRIVACY_FRAMEWORK.md), [`AUDIT_AND_LOGGING_POLICY.md`](AUDIT_AND_LOGGING_POLICY.md), [`SECURITY_ARCHITECTURE.md`](SECURITY_ARCHITECTURE.md) |

> **Scope Split:** This plan is the **authoritative technical cybersecurity, personal-data-breach, and clinical-confidentiality response playbook**. Cross-functional service outages, lab operational quality CAPAs, and payment reconciliation exceptions follow the companion operational doc [`INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md) (sharing the exact same `SEV-1`–`SEV-4` scale).

---

## 1. Incident Response Team (IRT) Roles

*Note: In Ally Care's bootstrapped launch phase, one qualified individual may hold multiple roles temporarily — except **Legal/DPCO** independence and mandatory **Maker/Checker** escalation rules.*

| Role | Primary Responsibility | Backup / Escalation |
|---|---|---|
| **Incident Commander (IC)** | Declares severity, coordinates war-room, owns decision log, approves containment actions | Founder / Ops Lead |
| **Security / Tech Lead** | Technical triage, forensics, session/key revocation, WAF/DB containment, patch verification | Senior Backend Engineer |
| **Data Protection Officer (DPO)** | Assesses NDPA 2023 breach risk, logs Breach Register, drafts NDPC & data-subject notices | Outsourced Licensed DPCO |
| **Nigerian Legal Counsel** | Validates statutory obligations, regulatory wording, institutional notices, privilege/liability | External Privacy Counsel |
| **Founder / Comms Lead** | Approves external comms to University leadership, students, public & regulators | **Sole external spokesperson** |
| **Lab / Clinical Liaison** | Coordinates partner lab directors, CoC freezes, specimen swaps, clinical adviser review | QA Lead |

**Strict Rule:** Engineers, support agents, and lab staff **must never** contact NDPC, regulators, media, or student unions directly.

---

## 2. Six-Phase Incident Response Lifecycle

```mermaid
flowchart LR
    P1["1. Prepare (Runbooks, Drills, Logs, Contact Tree)"]
    P2["2. Detect & Triage (Alerts, Reports, SEV-1 to SEV-4)"]
    P3["3. Contain (Isolate, Revoke, Freeze Exports/Labs)"]
    P4["4. Eradicate & Recover (Patch, Rotate, Verify Integrity)"]
    P5["5. Notify (NDPC 72h Assess, Institutions, Students)"]
    P6["6. Post-Incident Review (Blameless PIR, CAPA, Retest)"]

    P1 --> P2 --> P3 --> P4 --> P5 --> P6
    P6 -. "Update Controls & Threat Model" .-> P1
```

### Phase 1 — Prepare
- Maintain offline/out-of-band contact sheet (phone + secondary email) for IRT, hosting provider, PSP support, SMS vendor, pilot institution Health Director/VC contact, partner lab directors, and external DPCO/counsel.
- Pre-stage read-only forensic DB credentials, audit verification script, and emergency maintenance-mode / feature-flag kill switches (`DISABLE_EXPORTS`, `DISABLE_PUBLIC_SIGNUP`, `PAUSE_PAYOUTS`, `FREEZE_LAB_{id}`).
- Ensure backups and audit logs are verified prior to launch (`NFR-013`, `FR-052`).

### Phase 2 — Detect & Triage (`<= 15–30 min` ack target for `SEV-1`)
- **Detection sources:** Automated security alerts ([`AUDIT_AND_LOGGING_POLICY.md`](AUDIT_AND_LOGGING_POLICY.md) §5), anomalous 403/export bursts, Break-Glass alerts, PSP invalid-signature spikes, partner lab report, student complaint, or external responsible-disclosure email.
- Open an isolated **Incident Ticket** (`INC-YYYY-NNN`) containing **ZERO raw PHI/results**; assign IC & severity (`SEV-1` Critical → `SEV-4` Low per [`INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md) §2).

### Phase 3 — Contain & Preserve Evidence
**Preserve forensic evidence FIRST before wiping compromised nodes!** Snapshot volatile logs, export relevant `audit_events` slice (`correlation_id` window), compute SHA-256 checksums, store read-only in restricted incident vault.

**Targeted Containment Actions:**
- **Cross-tenant IDOR / Export Leak / API Vulnerability:** Immediately toggle affected route/feature flag off or deploy emergency deny rule at WAF; invalidate existing signed object-storage URLs (rotate signing key if needed); set `DISABLE_EXPORTS`.
- **Compromised Account / Stolen Token / Insider Snooping:** Execute **Credential & Session Revocation Runbook** (§4 immediately below).
- **Wrong-Patient Result / Forged Lab Entry:** Suspend offending lab account/provider gate; flag affected order `HOLD_UNDER_CLINICAL_REVIEW` (**do NOT delete records**); escalate immediately to Partner Lab Director & Clinical Adviser.
- **Accidental Real Health Data Pasted in Dev / Demo / AI Tool (`WNT-006`):** Immediately purge from local/staging store, request vendor/workspace deletion if applicable, rotate any exposed credentials, notify DPO for breach assessment.
- **Payment Webhook Fraud / Double-Credit:** Toggle `PAUSE_PAYOUTS`; block offending IP/secret; verify authoritative payment state directly via PSP APIs.

### Phase 4 — Eradicate & Recover
- Identify root cause (code defect, misconfigured RLS, leaked secret, compromised vendor key, human error).
- Remediate in clean PR with regression security test (`TC-SEC-xx`), deploy via hardened CI/CD, verify RLS/audit integrity + balanced ledger checksums (`Debits === Credits`).
- Rotate **all** potentially exposed secrets/keys/tokens in sequence (DB creds → signing keys → PSP/SMS API keys → IAM keys).
- Monitor elevated telemetry for **72 hours post-recovery** before closing technical watch.

### Phase 5 — Notification (`NDPA 2023` Workflow — §3 below)

### Phase 6 — Post-Incident Review (PIR) & CAPA
- Mandatory blameless PIR within **5 business days (`SEV-1`)** / **10 business days (`SEV-2`)**.
- Document exact UTC/WAT timeline, detection gap, root cause, blast radius, containment speed, lessons learned, and tracked **CAPA actions** inside Workspace 5.
- Update [`THREAT_MODEL.md`](THREAT_MODEL.md) and [`SECURITY_TEST_PLAN.md`](SECURITY_TEST_PLAN.md) with new regression tests.

---

## 3. NDPA 2023 Personal Data Breach Notification Workflow

> **Flagged for DPO / Legal Counsel Confirmation (`IRP-OPEN-01`):** Under the **NDPA 2023**, Data Controllers face a **72-hour assessment & NDPC reporting expectation** upon becoming aware of a breach likely to result in a risk to the rights and freedoms of data subjects, plus timely notification to affected individuals when risk is high (and **processors must notify controllers without undue delay**). **Exact statutory trigger definitions, prescribed NDPC portal form, exemptions, and clock rules under current GAID must be confirmed by Nigerian DPCO / legal counsel prior to Gate B.**

| Hour Window (From Awareness — `PROPOSED` Target) | Required Action | Owner |
|---|---|---|
| **`T + 0–4 h`** | Confirm whether **personal/sensitive health data** was accessed, exfiltrated, altered, or lost (distinguish *actual exposure* vs. *blocked probe*). Start internal Breach Log. | IC + Security Lead + DPO |
| **`T + 4–12 h`** | Quantify affected tenants, approximate record count, categories (metadata vs. result/ID), and whether encrypted/pseudonymised. If Ally Care acts as **Processor**, send initial holding notice to affected **Controller** (University / Partner Lab) without undue delay! | DPO + Founder + Legal |
| **`T + 12–48 h`** | Legal + DPCO formal risk determination: *(a) Notify NDPC? (b) Notify affected students directly? (c) Phased notification needed while forensics continue?* Draft plain-English notices. | Legal + DPCO + Founder |
| **`T + 48–72 h`** | Submit initial/phased **NDPC Breach Notification** (where threshold met — noting exact known facts, root cause, DPO contact, likely consequences, containment & remediation steps taken). Update Controllers. | Founder + DPO/Legal |
| **Post-72 h (Ongoing)** | Dispatch approved **student notification** (if high-risk threshold met), submit follow-up NDPC forensic update, close actions only with DPO sign-off. | Founder + DPO |

---

## 4. Credential & Session Revocation Runbook

1. **Suspend user / service identity** in Auth DB (`status = suspended`, `mfa_verified = false` if compromised).
2. **Purge active sessions & refresh-token families** from Redis + DB (`DELETE` active session rows / increment user `token_version`).
3. **Revoke signed download URLs / pending export jobs** belonging to the actor.
4. **If global signing key compromised:** Rotate primary JWT/session signing secret & CSRF secret (invalidates **all** active sessions cleanly — force fresh login + MFA across workspaces).
5. **If PSP / SMS / DB / Cloud IAM credential leaked:** Generate new credential in Secrets Manager → deploy rollout → verify traffic healthy → **immediately revoke/delete old credential** → verify audit logs during exposure window.
6. **Record every revocation step** with UTC timestamp and `correlation_id` in the incident ticket.

---

## 5. Privacy-Safe Communication Templates (Skeletons — Zero PHI!)

### 5.1 Internal Alert (Slack / SMS / Email — ZERO Student Data!)
> `[SEV-1] INC-YYYY-NNN | Suspected <category: e.g., auth anomaly / export misconfig> | Scope: <tenant code or count ONLY — NO names/results> | Containment: <action taken> | IC: <name> | Next update: <HH:MM WAT> | War-room: <private channel>`

### 5.2 Affected Student Notice (*Requires Founder + DPO/Legal + Clinical Approval Before Sending!*)
> **Subject:** Important security and privacy notice regarding your Ally Care account  
> We are writing to inform you of an issue identified on `<date>` involving `<plain-English summary — e.g., unauthorised viewing of scheduling/account records>`. **We take full responsibility for investigating and fixing this.**  
> **What was / was not affected:** `<clear factual bullets — never speculate or disclose other students' info>`.  
> **What we have done:** `<containment steps, e.g., secured the issue, reset affected sessions>`.  
> **What you should do:** `<concrete steps, e.g., reset password, enable/verify MFA, watch for phishing>`.  
> **Confidential support & rights:** Contact our Data Protection Officer at `<DPO email>` or our confidential support line `<phone>`. You also retain the right to lodge a complaint with the Nigeria Data Protection Commission (NDPC). *(Zero shaming, zero blame, zero diagnostic terms in email preview!)*

---

## 6. Tabletop Drill Cadence (`PROPOSED`)

- **Pre-Pilot (Gate B Prerequisite):** Run **1 mandatory end-to-end tabletop simulation** (recommended scenario: *cross-tenant IDOR discovered during campus matriculation week + wrong-patient lab result alert*) involving Founder, Tech/Security, Ops, and DPCO/Legal rep.
- **Post-Launch:** Semi-annual tabletop exercise (**every 6 months**) rotating scenarios: (1) Compromised `LAB_DIRECTOR_AUTH` account, (2) Forged/replayed PSP webhook burst, (3) Ransomware/DB restore drill ([`NFR-013`](../03-product/PRODUCT_REQUIREMENTS.md)), (4) Accidental real data exposure in staging/AI tool.
- Log attendance, time-to-triage, gaps discovered, and follow-up CAPAs inside Workspace 5.
