# Ally Care — Support Workflows (`OPS-005`)

| Field | Value |
|---|---|
| **Document ID** | `OPS-005` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Operations & Support Lead |
| **Source References** | `SRC-001` (Sections 3–4, 7, 14–15) |
| **Dependencies** | [`PROGRAMME_OPERATIONS.md`](PROGRAMME_OPERATIONS.md), [`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md), [`ROLE_PERMISSION_MATRIX.md`](../09-security-and-compliance/ROLE_PERMISSION_MATRIX.md) |

---

## 1. Core Support Principle: Privacy-Preserving Helpdesk

Support operations touch stressed students, busy lab technicians, and institutional staff — making helpdesks one of the **most common accidental PHI/health-data leak vectors**. Ally Care enforces **zero clinical result exposure** in support channels:

> [!CAUTION]
> **Hard Support Privacy Rules:**
> 1. **Never request, paste, screenshot, read aloud, or store clinical test results** (positive/negative/presumptive/confirmed values, analyte panels, or specimen images) inside support tickets, emails, WhatsApp chats, Slack/Teams messages, or call notes.
> 2. If a user accidentally uploads a result screenshot or mentions a clinical outcome in a free-text ticket, the agent must **immediately redact/flag for deletion**, move the workflow to the appropriate **secure authorised channel** (Student Portal / Partner Lab MLS / Authorised Health Liaison), and log a privacy-hygiene event.
> 3. **Never confirm a student's screening status or result to a third party** (parent, friend, lecturer, hostel warden, security officer, or journalist) over phone/email/chat. Direct requesters politely to the student or official lawful-request channel.
> 4. Verify requester identity before making *any* account, phone/email, booking, or refund change — never accept "my friend sent me" requests.

---

## 2. Tiered Support Model (`PROPOSED`)

```mermaid
flowchart TD
    U["Requester (Student / Lab / Institution)"]
    L0["Tier 0: Self-Service (In-Portal FAQ, Status View, Receipt Download, Reschedule)"]
    L1["Tier 1: Frontline Support (Account, Login, OTP, Booking, Directions, Ticket Intake)"]
    L2["Tier 2: Specialist Ops / Finance / Tech (Gateway Mismatches, Refunds, RBAC, Lab Sync)"]
    L3["Tier 3: Governance / Clinical / Security (Appeals, Result Disputes, Lab Quality, Privacy Incidents)"]

    U --> L0
    L0 -->|"Unresolved"| L1
    L1 -->|"Billing / Tech / Capacity"| L2
    L1 -->|"Dispute / Privacy / Quality / Legal"| L3
    L2 -->|"Escalated Risk / SEV-1/2"| L3
```

| Tier | Handled By | Scope | Data Access Boundary |
|---|---|---|---|
| **Tier 0** | Automated UI & Help Centre | Plain-language FAQ, payment receipt PDF, reschedule link, privacy rights guide, "what presumptive means" guide | Own record only (authenticated user) |
| **Tier 1** | Ally Care Support Agent (Ops Console) | Password/OTP resets, matric-number mismatch intake, slot booking/cancellation guidance, directions to verified lab, general ticket triage | Basic account & booking metadata only — **NO clinical values, NO waiver source visibility where avoidable** |
| **Tier 2** | Finance Lead / Tech Lead / Ops Lead | Unmatched payment traces, dual-control refunds, gateway failures, cohort roster import errors, lab slot re-balancing, portal bugs | Ledger/transaction refs or system logs (masked PII) — **NO clinical values** |
| **Tier 3** | QA Lead / Clinical Adviser / Partner Lab MLS / Institutional Health Liaison / DPCO / Founder | Contested result appeals, recollection disagreements, alleged lab misconduct, privacy complaints, DSARs (NDPA rights), `SEV-1`/`SEV-2` escalations | Strict role-gated access inside Workspace 2 / Workspace 3 / Workspace 5 **only** — never free-text ticket export |

---

## 3. Support Queues & Ticket Categories by User Group

| Audience | Ticket Category Code | Examples | Routing Tier | Sensitive? |
|---|---|---|---|---|
| **Student** | `STU_ACCESS` | Cannot log in, OTP not arriving, wrong email/phone, matric-ID lookup error | Tier 1 | Verify ID |
| **Student** | `STU_BOOKING` | Reschedule slot, lab location, missed slot extension, accessibility accommodation | Tier 1 | Low |
| **Student** | `STU_PAYMENT` | Debited without receipt, duplicate payment, refund status, waiver inquiry | Tier 2 (Finance) | Moderate (No bank card numbers!) |
| **Student** | `STU_PORTAL_STATUS` | "Delayed status past SLA," "Cannot open encrypted view" | Tier 1 → Tier 2 (Ops/Lab SLA chase — **no result lookup!**) | Moderate |
| **Student** | `STU_DISPUTE_APPEAL` | Contesting recollection, complaining about lab conduct, requesting confirmatory clarification, appealing handling | Tier 3 (Blind handoff to QA + Lab Director / Health Liaison) | **HIGH — Strict Privacy** |
| **Student** | `STU_PRIVACY_DSAR` | Right of access/correction/erasure inquiry, suspected unauthorised disclosure | Tier 3 (DPCO / Legal + Founder) | **HIGH — NDPA Clock Applies** |
| **Laboratory** | `LAB_CHECKIN` | Invalid eligibility token, duplicate scan, student roster mismatch | Tier 1 → Tier 2 | Low |
| **Laboratory** | `LAB_WORKFLOW` | Specimen rejection issue, confirmatory referral handoff glitch, MLS portal outage | Tier 2 (Tech/Ops) | Moderate |
| **Laboratory** | `LAB_FINANCE` | Payout statement query, settlement variance, bank-detail change request | Tier 2 (Finance — **out-of-band callback for bank changes!**) | Moderate |
| **Institution** | `UNI_ROSTER_CONFIG` | Add late-admitted student, cohort date extension, admin role provisioning | Tier 2 (Ops) | Moderate |
| **Institution** | `UNI_FINANCE` | Bursary reconciliation pack, waiver batch report, invoice/WHT query | Tier 2 (Finance) | Moderate |
| **Institution** | `UNI_GOVERNANCE` | Small-group suppression question, aggregate report export, policy inquiry | Tier 2 / Tier 3 | Moderate |
| **Internal Ops** | `OPS_INCIDENT` | Suspected security anomaly, cross-tenant bug, credential expiry, SMS outage | Tier 3 ([`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md)) | **HIGH** |

---

## 4. Dispute & Appeal Escalation Workflow (Zero Clinical Exposure in Ticket)

1. **Intake:** Student submits neutral ticket (`STU_DISPUTE_APPEAL`) referencing only Case ID (no result pasted). System displays immediate reassurance: *"Your request is logged confidentially. Do not enter medical or test details in this message."*
2. **Triage (Ops):** Ops Lead classifies appeal type — **no peeking at result**:
   - *Conduct / Dignity Complaint* → Route to **QA Lead (Workspace 5)** + Partner Lab Director.
   - *Procedural / Chain-of-Custody Dispute* → Route to **Partner Lab Authorising MLS + QA Lead** (check chain-of-custody logs, seals, timestamps).
   - *Clinical Interpretation / Confirmatory Request* → Route to **Partner Lab MLS + Institutional Health Liaison / Welfare Unit**.
   - *Fee / Duplicate Charge Dispute* → Route to **Finance Lead** (Tier 2).
3. **Hold Adverse Action (Policy Rule):** Confirm with Institutional Health Liaison that **no administrative/disciplinary action** may proceed while a formal review or confirmatory pathway is pending.
4. **Resolution & Record:** Authoritative clinical outcome updates happen exclusively inside **Workspace 2** (as a versioned entry if corrected). Support ticket closes with a neutral administrative summary only (e.g., *"Reviewed by Partner Laboratory; please log into your Student Portal for the authoritative update."*).
5. **Unresolved Escalation:** Student retains access to institutional Ombudsman/Health Services appeal channel and (for data-protection complaints) statutory NDPC complaint rights per the privacy notice.

---

## 5. Proposed Response & Resolution Targets (`PROPOSED` — Confirm with Bootstrapped Capacity)

*Operating Hours (Pilot `PROPOSED`): Monday–Saturday, 08:00–18:00 WAT during active cohort weeks (with on-call escalation for `SEV-1`/`SEV-2` incidents).*

| Priority | Example | First Human Response | Target Resolution / Next Action |
|---|---|---|---|
| **P1 — Critical / Safety / Privacy** | Suspected data exposure, wrong-student record access, platform login outage blocking live check-ins, lab misconduct allegation | **≤ 30 min** (on-call alert) | Immediate containment; formal update per [`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md) |
| **P2 — High (Live Cohort Blocker)** | Debited payment not reflected on check-in day, lab portal unable to verify tokens, lost confirmatory referral alert | **≤ 2 business hours** | ≤ 1 business day (manual override *never* bypasses payment/MLS checks without audit) |
| **P3 — Normal** | Reschedule requests, general FAQ, minor roster typos, refund status inquiries | **≤ 1 business day** | ≤ 3 business days |
| **P4 — Low / Administrative** | Bursary historical export format request, feature feedback, general partnership note | **≤ 2 business days** | ≤ 5 business days |
| **DSAR / NDPA Privacy Request** | Formal student data-subject access/correction/erasure request | Acknowledge **≤ 48 hours** | Meet statutory **NDPA 2023** deadline (confirm exact calendar days with Nigerian DPCO!) |

---

## 6. Approved Support Channels & Prohibited Tools

- **Approved:** Authenticated in-portal Support Form (preferred — auto-attaches tenant/user/case ref securely), official support email domain (with auto-warning footer: *"Do not reply with test results or ID photos"*), and dedicated cohort-launch phone line (voice only, call notes omit clinical values).
- **Restricted / Avoid for Personal Data:** Personal staff WhatsApp accounts, personal Gmail addresses, public social-media DM troubleshooting (always redirect public complaints to the official authenticated ticket channel after a calm, factual acknowledgement).

---

## 7. Cross-References

- Live cohort exceptions: [`PROGRAMME_OPERATIONS.md`](PROGRAMME_OPERATIONS.md)
- Incident severities & CAPA: [`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md)
- Security & privacy breach response: [`INCIDENT_RESPONSE_PLAN.md`](../09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md)
- Access rules: [`ROLE_PERMISSION_MATRIX.md`](../09-security-and-compliance/ROLE_PERMISSION_MATRIX.md)
