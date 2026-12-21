# Ally Care — Incident Management (`OPS-006`)

| Field | Value |
|---|---|
| **Document ID** | `OPS-006` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Operations & QA Lead (with Security Lead) |
| **Source References** | `SRC-001` (Sections 3–4, 11, 14) |
| **Dependencies** | [`INCIDENT_RESPONSE_PLAN.md`](../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md), [`SUPPORT_WORKFLOWS.md`](SUPPORT_WORKFLOWS.md), [`PROVIDER_VERIFICATION.md`](PROVIDER_VERIFICATION.md) |

---

## 1. Purpose & Relationship to Security Incident Response Plan

This document covers **cross-functional operational, clinical-quality, payment/financial, and data-incident management** — focusing on triage, severity classification, stakeholder communications, lab suspension, CAPA (Corrective and Preventive Action), and post-incident reviews.

For **technical cybersecurity containment, forensics, credential rotation, and NDPA 2023 / NDPC 72-hour breach-notification mechanics**, follow the companion plan:
- [`INCIDENT_RESPONSE_PLAN.md`](../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md) *(authoritative security & data-breach playbook — exact statutory notification clocks to be validated by Nigerian DPCO).*

---

## 2. Severity Classification Matrix (`SEV-1` to `SEV-4`)

| Severity | Definition | Examples Across Domains | Initial Ack Target (`PROPOSED`) | Update Cadence | Escalation Lead |
|---|---|---|---|---|---|
| **`SEV-1` (Critical)** | Severe threat to student safety/rights, privacy/confidentiality, financial integrity, legal compliance, or total live-cohort outage | • **Data/Security:** Cross-tenant access/IDOR, exposed clinical results, small-group suppression bypass, stolen admin creds<br>• **Clinical/Quality:** Wrong student linked to released result, unvalidated/forged result release, presumptive positive wrongly marked definitive, lab operating with revoked MLSCN license<br>• **Financial:** Unauthorised payout/fraud, systemic double-charging or lost ledger entries<br>• **Ops:** Complete platform/payment outage halting active matriculation check-ins | **≤ 15–30 min** (24×7 on-call during live cohort) | Every **30–60 min** until contained | Founder + Security/Tech Lead + QA Lead (+ Legal/DPCO & Clinical Adviser immediately for data/clinical) |
| **`SEV-2` (High)** | Material degradation affecting a cohort, lab, payment reconciliation flow, or clinical SLA with partial workaround available | • **Data/Security:** Minor internal RBAC misconfig caught before external leak<br>• **Clinical/Quality:** Spike in specimen rejections (2× baseline), confirmatory referral handoff stuck >24h, lab EQA warning<br>• **Financial:** Gateway webhook outage causing delayed verification queue (>2h), batch settlement mismatch<br>• **Ops:** Single partner lab sudden closure/outage forcing slot redistribution | **≤ 1–2 hours** | Every **2–4 hours** until mitigated | Ops Lead + Tech/Finance/QA Lead (notify Founder) |
| **`SEV-3` (Medium)** | Localised issue with workaround, low student blast radius, no privacy/clinical/financial loss | • SMS deliverability dip on one carrier (email still works)<br>• Minor UI defect on non-critical report screen<br>• Isolated booking reschedule bug | **≤ 1 business day** | Daily until resolved | Support / Ops / Engineering Lead |
| **`SEV-4` (Low)** | Cosmetic defect, minor documentation mismatch, or near-miss observation | • Typo in help FAQ, minor layout misalignment, early warning on upcoming T-60 doc expiry | **≤ 2 business days** | Standard backlog review | Product / Ops |

---

## 3. Incident Lifecycle & Triage Flow

```mermaid
flowchart LR
    D["1. Detect & Log (Workspace 5 / Alert / Ticket)"]
    T["2. Triage & Classify (SEV-1 to SEV-4)"]
    C["3. Contain & Protect (Freeze / Suspend / Isolate)"]
    I["4. Investigate Root Cause (Preserve Evidence)"]
    R["5. Remediate & Recover (Fix / Reconcile / Reroute)"]
    M["6. Stakeholder Comms (Factual, Privacy-Safe)"]
    P["7. Blameless PIR & CAPA Loop (Prevent Recurrence)"]

    D --> T --> C --> I --> R --> M --> P
    C -. "Data/Security SEV-1/2" .-> IRP["Security IRP & NDPC Assessment"]
```

### Immediate Containment Actions by Domain
- **Clinical-Quality (`SEV-1`):** Immediately suspend affected lab in **Workspace 5** (blocking new bookings), freeze questionable result display if wrong-patient swap suspected (coordinate with Partner Lab Director & Clinical Adviser — **never silently delete!**), notify affected cohort privately through approved medical/clinical wording.
- **Data / Privacy (`SEV-1`/`SEV-2`):** Invoke [`INCIDENT_RESPONSE_PLAN.md`](../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md); revoke compromised tokens/sessions; block vulnerable endpoint/feature flag; preserve immutable logs; alert Legal/DPCO immediately to assess NDPA breach-notification obligations.
- **Payment / Ledger (`SEV-1`/`SEV-2`):** Pause outbound automated settlement payouts (maker-checker hold); verify gateway-vs-ledger state from raw provider APIs; do **not** run destructive DB edits — post linked reversing entries only.
- **Operational Outage (`SEV-2`):** Redirect unbooked/rescheduled students to backup partner lab or next day's buffer slots; publish calm service-status banner on Student Portal.

---

## 4. Stakeholder Communications Rules

| Stakeholder | Who Approves Comms | Timing Principle | Strict Guardrail |
|---|---|---|---|
| **Affected Students** | Founder + Clinical Adviser (clinical) / DPCO (privacy) | Prompt, plain-language, reassuring, actionable | Never disclose another student's data; never blame/speculate; state exact next step + confidential support channel |
| **Institution Leadership (VC/Health/Bursary)** | Founder + Ops Lead | Early heads-up for `SEV-1`/`SEV-2` (before rumour mills!) | Give facts known, facts unknown, containment done, next update time; attach aggregate impact only |
| **Partner Laboratory** | QA Lead + Ops Lead | Immediate for specimen/quality/outage impacts | Written formal notice for any suspension/CAPA trigger |
| **NDPC / Regulators** | **Founder + Nigerian Legal Counsel / DPCO ONLY** | Per statutory **NDPA 2023** deadline (*verify with DPCO*) | **No engineer or support agent may independently contact regulators or press** |
| **Public / Press / Student Unions** | Founder ONLY (with Legal review) | Reactive or proactive only when confirmed facts exist | Zero defensiveness, zero NDLEA/gov claims, protect student dignity |

---

## 5. CAPA (Corrective and Preventive Action) Loop

Every `SEV-1`, `SEV-2`, repeated `SEV-3`, and failed EQA/audit finding creates a **CAPA Record** inside **Quality & Audit Workspace (Workspace 5)**:

| CAPA Field | Requirement |
|---|---|
| **CAPA ID & Source Incident** | Linked immutable ticket/incident reference |
| **Root Cause Summary** | Systemic "5 Whys" — process, training, vendor, or technical gap (never merely "human error") |
| **Immediate Correction** | Action taken to fix affected records/slots/payments |
| **Preventive Action** | Durable control (e.g., new validation rule, lab checklist gate, automated alert, SOP update, contract amendment) |
| **Named Owner & Due Date** | Single accountable owner; overdue CAPAs auto-escalate to Founder |
| **Effectiveness Verification** | Evidence checked 30–60 days post-closure before marking `CAPA_VERIFIED_CLOSED` |

*Lab Reactivation Rule:* A suspended partner lab **cannot** return to `ACTIVE` until its assigned CAPA items pass QA verification (and Clinical Adviser sign-off for clinical-quality CAPAs).

---

## 6. Post-Incident Review (PIR) Standard

- Required within **5 business days** for every `SEV-1` and **10 business days** for every `SEV-2`.
- **Blameless format:** Document timeline (UTC/WAT), detection gap, blast radius, containment speed, what worked, what failed, and concrete ticketed actions assigned to owners.
- Archive anonymised summary in Workspace 5; scrub any sensitive PII/clinical details before sharing internally.

---

## 7. Cross-References

- Technical cybersecurity & breach plan: [`INCIDENT_RESPONSE_PLAN.md`](../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md)
- Provider verification & suspension triggers: [`PROVIDER_VERIFICATION.md`](PROVIDER_VERIFICATION.md)
- Daily ops & continuity fallbacks: [`OPERATIONAL_PLAYBOOK.md`](OPERATIONAL_PLAYBOOK.md)
- Business & reputational risk link: [`BUSINESS_RISK_ANALYSIS.md`](../02-business-strategy/BUSINESS_RISK_ANALYSIS.md)
