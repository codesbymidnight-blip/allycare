# AP Care — MVP Definition & Pilot Readiness Gates

| Field | Value |
|---|---|
| **Document ID** | `PRD-005` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product Lead |
| **Source References** | `SRC-001` (Sections 2–4, 7–12, 14–18), `SRC-002` |
| **Dependencies** | [`PRODUCT_SCOPE.md`](PRODUCT_SCOPE.md), [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md), [`../00-foundation/PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md) |

> **Core Distinction:** AP Care separates **"Code Complete (Synthetic Sandbox)"** from **"Live Pilot Ready"**. No live student health or screening record may be processed until every gate in Section 4 is formally signed off.

---

## 1. MVP Objective

Deliver the smallest **secure, auditable, clinically responsible, and financially exact** version of AP Care capable of coordinating one institution-approved drug-screening pilot (including confirmatory referral handling) for a real Nigerian tertiary institution cohort—without cutting corners on tenant isolation, clinical safety, privacy, payment integrity, or accessibility.

---

## 2. Sharp MVP Cutline by Workspace

| Workspace | Included in MVP Cutline (Pilot Must-Have) | Deferred Past MVP (Post-Pilot) | Key Screens (`SCREEN_INVENTORY.md`) |
|---|---|---|---|
| **1. Student Portal** | Invite claim & self-registration; cohort matching; eligibility check; versioned notice/consent capture; fee summary, waiver display & PSP checkout; booking/reschedule/cancel; check-in appointment pass; status timeline; private released result view (with presumptive/confirmatory plain-English guidance); in-app/email/SMS alerts; support/dispute intake. | Waitlist auto-fill; multi-programme history switcher; WhatsApp channel; native mobile app; multi-language UI packs. | `SCR-STU-01`..`SCR-STU-10` |
| **2. Laboratory Portal** | Assigned work queue; daily appointment roster; check-in ID verification; pseudonymised specimen ID entry & barcode label text; rejection/recollection codes; processing status & result entry (`negative`, `presumptive positive`, `invalid`, `inconclusive`); credentialed single/dual-control authorisation; confirmatory referral handoff; immutable result correction; basic QC/TAT metrics & support. | Direct LIS/HL7/FHIR auto-ingestion; offline-first barcode scanner app; automated reagent inventory tracking. | `SCR-LAB-01`..`SCR-LAB-09` |
| **3. University Dashboard** | Overview KPIs (aggregate, freshness-labelled); cohort CSV/XLSX import & onboarding progress; programme review & institutional approval action; slot distribution overview; aggregate outcomes with small-group suppression; **role-gated, purpose-declared, audited** student-level support view; approved finance summary; admin user/audit settings. | Direct SIS/ERP SSO sync; cross-institution benchmarking; automated bulk announcement composer; custom ad-hoc BI report builder. | `SCR-UNI-01`..`SCR-UNI-08` |
| **4. AP Care Operations Console** | Ops overview & queue health; institution tenant onboarding; lab partner verification & credential expiry gate; programme setup & policy publishing; capacity oversight; stuck-workflow exception queue; configurable fee schedule setup; immutable balanced ledger & PSP statement reconciliation; controlled partial/full refunds (dual-control); support escalations & break-glass requests. | Automated multi-PSP failover routing; employer/pre-employment billing workflows; self-service contract PDF generator. | `SCR-OPS-01`..`SCR-OPS-10` |
| **5. Quality & Audit Workspace** | QA overview; partner credential/licence evidence review; QC/EQA evidence upload/review & TAT monitoring; rejected-specimen root-cause view; incident & CAPA register; append-only audit log explorer with filtering; compliance readiness checklist & permission-checked export requests. | Automated external regulatory filing exports; predictive anomaly ML alerts; automated SLA penalty invoicing. | `SCR-QA-01`..`SCR-QA-07` |

*(Public/Auth shell `SCR-PUB-01`..`SCR-PUB-06` and shared `/account/security` MFA/session settings are mandatory in MVP.)*

---

## 3. Sharp MVP Cutline by Domain Module (All 12 Modules)

| # | Domain Module | MVP Baseline Capability | Primary `FR` IDs | Post-MVP Deferral |
|---|---|---|---|---|
| 1 | **Identity & Membership** | Secure auth, session rotation/revocation, mandatory MFA for privileged roles, RBAC/ABAC, multi-tenant role switching. | `FR-001`–`FR-005` | Enterprise SAML/OIDC SSO federation. |
| 2 | **Tenant & Institution** | Institution onboarding, campus/dept/cohort structure, tenant config (incl. suppression floor), admin delegation. | `FR-006`–`FR-009` | Self-service white-label custom domains/themes. |
| 3 | **Programme Management** | Versioned programme definition, approval/publish lifecycle, panel & confirmatory binding, policy snapshot. | `FR-010`–`FR-014` (excl. `014` Could) | Template cloning & non-drug programme UI builders (`FR-014`). |
| 4 | **Student Onboarding** | CSV/XLSX bulk import, self-registration, cohort matching, eligibility & exceptions, versioned notice/consent capture. | `FR-015`–`FR-019` | Automated SIS API sync; biometric ID checks. |
| 5 | **Provider Network** | Lab legal profile, service scope, MLSCN/credential evidence, expiry gate, programme-lab assignment. | `FR-020`–`FR-023` | Public provider discovery marketplace; automated licence API verification. |
| 6 | **Scheduling** | Slot templates, capacity caps, DB-safe booking (zero overbooking), reschedule/cancel rules, attendance tracking. | `FR-024`–`FR-027` | Automated waitlist slot-fill (`FR-028`); geo-routing optimisation. |
| 7 | **Screening Coordination** | Orders, check-in ID check, pseudonymised specimen IDs, rejection/recollection, chain-of-custody log, confirmatory referral. | `FR-029`–`FR-033` | Automated courier GPS tracking; native RFID/hardware integrations. |
| 8 | **Results** | Scoped entry, presumptive-vs-definitive enforcement, single/dual-control authorisation, confirmatory linkage, immutable corrections, policy-scoped release. | `FR-034`–`FR-039` | Direct HL7/FHIR lab instrument ingestion. |
| 9 | **Finance** | Configurable fee schedules, invoices, waivers/exemptions, idempotent PSP checkout, signed webhook + S2S verify, immutable ledger, reconciliation, partial/full refunds. | `FR-040`–`FR-044` | Multi-PSP smart routing; automated daily bank payout APIs; multi-currency. |
| 10 | **Communications** | Privacy-safe email, SMS, in-app notifications; versioned templates; delivery logs & retry/DLQ. | `FR-045`–`FR-046` | Bulk campaign composer (`FR-047`); WhatsApp/push notification apps. |
| 11 | **Dashboards & Reports** | 5 dedicated bootstrap read models, freshness metadata, small-group suppression, audited student-level unlock, async expiring exports. | `FR-048`–`FR-051` | Custom drag-and-drop BI; multi-institution benchmark dashboards. |
| 12 | **Quality, Support & Audit** | Append-only audit log, support/dispute/appeal ticketing, incident/CAPA tracking, rejected-specimen metrics, break-glass workflow. | `FR-052`–`FR-055` | AI triage bots; automated external compliance submissions. |

---

## 4. Two-Stage Readiness Gates: Synthetic Sandbox vs. Live Pilot

### Gate A — Pre-Development & Synthetic Sandbox Complete
*(Required before inviting pilot stakeholders to click through a staging/demo environment — **100% synthetic data only**)*

- [ ] **Brand/Naming Posture (`DEC-001`):** Working name transitioned to **`AP Care`** (`AP Care Health Technologies Limited`; configurable in app code while formal CAC & Trademarks Registry clearance proceeds — never abbreviate to standalone `APC`).
- [ ] **Design System Token Approval (`DEC-008`):** WCAG 2.2 AA contrast token approved for `#54C1C9` on light canvases.
- [ ] **Architecture & Tech Stack Approved:** Modular monolith foundation, database, hosting region, PSP candidate, and SMS/email providers approved.
- [ ] **Core Functional & Security Suites Passing:**
  - All 9-stage screening workflow transitions (`WORKFLOW_SPECIFICATIONS.md`) enforced server-side.
  - Cross-tenant IDOR, student-to-student, lab-to-unassigned-work, cache-key, and export leakage tests pass (zero disclosures).
  - Duplicate/out-of-order payment webhook replay test passes (zero duplicate credits).
  - Final-slot booking race test passes (zero overbooking).
  - Presumptive positive → confirmatory workflow verified; zero automated disciplinary triggers exist.
  - Result correction preserves original version and authorising user.
- [ ] **Visible Synthetic Watermarking:** Every demo/staging screen displays an unambiguous `SYNTHETIC DATA — NOT FOR CLINICAL USE` banner (`SRC-001` §15).
- [ ] **Provisional Load Test Evidence:** Report generated against `SRC-001` §12 profile (500 concurrent sessions, 100 req/s sustained 15 min, 2× burst 60s, 10,000 synthetic students).

### Gate B — Live Pilot Go / No-Go Gate (EXPLICIT LAUNCH BLOCKERS)
*(**Hard Blocker:** Zero real student, staff, or laboratory clinical data may be imported or processed until EVERY box below is signed by an authorised accountable party.)*

| Blocker ID | Launch Blocker | Required Evidence | Approving Authority |
|---|---|---|---|
| **BLK-01** | **Written Pilot Institution Approval** | Signed MOU/contract defining scope, approved programme policy, pricing/fee split, controller/processor roles, and designated institutional contacts. | Institution Executive & AP Care Founder |
| **BLK-02** | **Legal & NDPA 2023 / NDPC GAID Review** | Written legal opinion covering lawful basis, student privacy notice, consent/authorisation wording, retention/deletion schedule, data residency/cross-border transfer, and completed DPIA. | Qualified Nigerian Legal & Privacy Counsel |
| **BLK-03** | **Clinical & Laboratory Governance Sign-Off** | Approved screening SOPs, panel definitions, confirmatory GC-MS / LC-MS/MS referral pathway, invalid/inconclusive handling, result-release recipients, dual-control rules, and appeals/dispute policy. | Qualified Clinical / Lab Governance Adviser |
| **BLK-04** | **Partner Laboratory Verification** | Verified corporate identity, valid MLSCN/applicable facility & practitioner credentials, QA/EQA evidence, signed lab SLA (incl. turnaround & correction obligations), and confirmed confirmatory lab coverage. | QA Lead & Operations Lead |
| **BLK-05** | **Independent Security Verification** | Penetration test / security review findings remediated (critical/high = 0); MFA enforced on all privileged roles; secrets rotated; TLS & at-rest encryption verified. | Security Reviewer / Tech Lead |
| **BLK-06** | **Payment Gateway & Finance Controls Live Check** | Signed live PSP agreement, verified webhook signature validation in production, test transaction + partial/full refund + ledger reconciliation completed. | Finance Lead & Tech Lead |
| **BLK-07** | **Disaster Recovery & Incident Readiness** | Successful encrypted backup restore drill against approved RPO/RTO; active monitoring/alerts; published runbooks for DB saturation, queue backlog, PSP outage, and data-breach escalation. | DevOps / Tech Lead & Ops Lead |
| **BLK-08** | **Operational Training & Support Staffing** | Role-based training completed for pilot lab staff, university admins, counselling/medical leads, and AP Care support desk; SLA escalation roster live. | Operations Lead & Institution Lead |

---

## 5. Explicit MVP Non-Goals (Scope Guard)

Even if requested informally before pilot launch, the following do **not** enter MVP without a formal Phase 1 change request:
- Automated university portal/SIS integrations or NDLEA/FME portal connections.
- Custom native iOS/Android binaries.
- Multi-programme wellness/occupational billing templates beyond what the generic schema requires.
- Real-time live-streaming dashboard updates where bounded freshness (`last_updated_at`) satisfies operational needs.
- Unaudited "quick CSV dump" shortcuts bypassing permission and small-group suppression checks.
