# Ally Care — User Personas

| Field | Value |
|---|---|
| **Document ID** | `UX-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — UX & Product Lead |
| **Source References** | `SRC-001` (Sections 2–4, 14–15), `SRC-002` |
| **Dependencies** | [`../03-product/PRODUCT_VISION.md`](../03-product/PRODUCT_VISION.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) |

> **Fictional Synthetic Personas Notice:** All persona names, institutions, scenarios, and details below are **100% synthetic archetypes** built to guide UX design, copywriting, and accessibility testing—not real individuals, endorsements, or research transcripts. Validate assumptions with real pilot-institution user interviews before live launch.

---

## 1. Summary Matrix

| Persona ID | Fictional Archetype | Workspace | Role / Stakeholder Group | Primary Device & Connectivity | Accessibility / Ergonomic Focus |
|---|---|---|---|---|---|
| `PER-STU-01` | **Adaeze Okafor** (19, 100L Undergraduate) | Student Portal (`STU`) | Primary Student User | Mid-range Android (Chrome, 360px), prepaid 3G/4G data, occasional campus Wi-Fi drops | Mobile thumb reach, low data payload, plain English, screen-reader labels, calm non-alarmist tone |
| `PER-STU-02` | **Tunde Bello** (23, Transfer / Visually Impaired Student) | Student Portal (`STU`) | Accessibility & Edge-Case Student | Mid-range Android + TalkBack / zoomed text (200%), intermittent 4G | Strict WCAG 2.2 AA contrast, keyboard/focus order, accessible forms, non-clinical accommodation note |
| `PER-LAB-01` | **Chidi Eze** (31, Lab Reception / Check-In Officer) | Laboratory Portal (`LAB`) | Partner Lab Check-In & Collection Staff | Shared desktop/tablet at check-in desk, mains power with generator/inverter switching | Fast scan/search ergonomics, high-contrast status chips, clear ID verification prompts |
| `PER-LAB-02` | **Dr. Halima Yusuf** (42, Licensed Medical Laboratory Scientist — MLS) | Laboratory Portal (`LAB`) | Credentialed Result Authoriser / Referral Lead | Laptop/desktop (1366–1440px), office broadband + mobile hotspot backup | Clear distinction between preliminary vs. confirmatory states, dual-control sign-off guardrails |
| `PER-UNI-01` | **Prof. Emeka Nnadi** (54, Dean / Programme Coordinator) | University Dashboard (`UNI`) | Institution Programme Lead (Aggregate Default) | Desktop/laptop + occasional tablet on campus Wi-Fi | Clean scannable aggregate charts, explicit denominators & freshness timestamps, zero jargon |
| `PER-UNI-02` | **Bursar Funmi Adeyemi** (48, Deputy Bursar — Finance Observer) | University Dashboard (`UNI`) *(Secondary Stakeholder)* | Institutional Finance / Reconciliation Reviewer | Office desktop (1440px), exports reviewed in spreadsheets | Clear fee-allocation totals, waiver counts, export metadata & period filters |
| `PER-UNI-03` | **Nurse / Counsellor Kemi Ogunleye** (39, Campus Health & Counselling Lead) | University Dashboard (`UNI`) *(Role-Gated Secondary Stakeholder)* | Authorised Student-Level Welfare Support | Secure office desktop, MFA-protected | Frictionless purpose-declaration modal, non-punitive referral context, strict session timeout |
| `PER-OPS-01` | **Segun Adeola** (29, Ally Care Operations & Onboarding Specialist) | Operations Console (`OPS`) | Internal Ally Care Ops / Support Lead | Dual-monitor laptop (1440px), fibre + 4G failover | Triage queues, bulk error inspection, clear separation from raw clinical records |
| `PER-OPS-02` | **Ngozi Ike** (35, Ally Care Finance & Reconciliation Officer) | Operations Console (`OPS`) | Internal Finance Maker / Checker | Secure desktop (1440px), MFA mandatory | Double-entry clarity, exact kobo formatting, dual-control refund confirmation modals |
| `PER-QA-01` | **Ibrahim Danjuma** (45, Quality Assurance & Compliance Auditor) | Quality & Audit Workspace (`QA`) | Independent QA / Compliance Reviewer | Laptop (1440px), read-only oversight posture | Filterable append-only audit logs, credential expiry alerts, downloadable compliance evidence |

---

## 2. Detailed Persona Profiles

### 2.1 Student Portal Personas (`STU`)

#### `PER-STU-01` — Adaeze Okafor *(Primary Student)*
- **Context:** Newly admitted 100-level student navigating orientation week at a large Nigerian federal university. Uses WhatsApp daily, relies on a mid-range Android phone with limited monthly data, and often opens links outdoors on fluctuating 3G/4G.
- **Goals:** Know clearly whether screening applies to her; verify her admission cohort quickly; understand *why* data is collected and *who* can see it; pay safely once without getting double-debited; book a slot close to campus that doesn't clash with registration; receive updates privately without embarrassing SMS popups.
- **Pain Points:** Confusing university circulars; fear of losing money to failed transfers/gateway timeouts; standing in hot queues for hours; unclear difference between a preliminary screen and confirmed result.
- **Trust & Privacy Anxieties:** Worried her classmates, lecturers, or family might glimpse a sensitive SMS or web screen over her shoulder. Distrusts systems that feel punitive or linked to automatic admission cancellation.
- **UX Implications:** Step-by-step plain-English status timeline; transparent fee breakdown before checkout; *"Verifying payment…"* recovery state for flaky redirects; privacy-safe SMS (*"You have a new update on Ally Care"*); mobile-first 360px layout with small image/JS payload; clear plain-English explanation of presumptive positives & confirmatory testing.

#### `PER-STU-02` — Tunde Bello *(Transfer / Accessibility Focus)*
- **Context:** Direct-entry student who transferred institutions (manual eligibility edge case). Uses larger font scaling and screen-reader assistance on Android, occasionally borrowing a campus library desktop.
- **Goals:** Submit an eligibility exception cleanly without repeating paper office visits; read notices and appointment passes comfortably at 200% zoom; request check-in assistance respectfully without disclosing unrelated medical history.
- **Pain Points:** Low-contrast teal links on white backgrounds; icon-only buttons lacking ARIA labels; rigid roster matching that shows raw error codes instead of how to get help.
- **UX Implications:** Strictly enforce WCAG 2.2 AA contrast (`DEC-008` darker UI teal token for text on light canvases); descriptive labels on all actions/icons; calm recovery messages on cohort mismatch linking directly to support tickets; non-clinical accessibility accommodation flag visible at lab check-in.

---

### 2.2 Laboratory Portal Personas (`LAB`)

#### `PER-LAB-01` — Chidi Eze *(Lab Check-In & Collection Officer)*
- **Context:** Front-desk and collection-room coordinator at an independent MLSCN-verified diagnostic laboratory handling campus batches alongside walk-in non-Ally Care patients. Works during busy 8am–2pm surges on a shared terminal.
- **Goals:** Quickly check in scheduled students, confirm identity accurately, assign a pseudonymised specimen ID (no student names on tubes!), flag rejected/insufficient specimens with clear reason codes, and keep queues moving fairly.
- **Pain Points:** Students arriving without appointments; slow desktop tables loading 5,000 rows; accidentally mixing up two students with similar names; unclear recollection rules.
- **Trust & Privacy Anxieties:** Wants clear separation between his check-in desk duties and clinical result entry/authorisation so he isn't blamed for medical sign-off errors.
- **UX Implications:** Task-focused daily roster with fast search by appointment ref; minimal-PII check-in card; prominent pseudonymised specimen ID copy/print label display; structured rejection codes that automatically prompt recollection guidance.

#### `PER-LAB-02` — Dr. Halima Yusuf *(Credentialed MLS Authoriser)*
- **Context:** Senior Medical Laboratory Scientist holding verified practising credentials. Responsible for supervising preliminary assay runs, exercising dual-control sign-off, referring presumptive positives to a partner GC-MS / LC-MS/MS reference lab, and issuing traceable amendments if a transcription error occurs.
- **Goals:** Protect professional licence and clinical accuracy; ensure no preliminary positive is ever miscommunicated as a definitive diagnosis; maintain clean chain-of-custody records and fast turnaround within SLA; review team QC metrics without spreadsheet chaos.
- **Pain Points:** Pressure to rush results before confirmatory verification; systems that let junior staff overwrite signed results without history; missing practitioner licence tracking.
- **Trust & Privacy Anxieties:** Deeply cautious about medical liability and platform overreach—must trust that Ally Care never modifies or releases unapproved results.
- **UX Implications:** Dedicated authorisation workbench clearly separated from entry queue; unmissable **Presumptive Positive → Confirmatory Referral Required** workflow badges; immutable correction modal capturing reason + original value diff; explicit credential currency indicator.

---

### 2.3 University Dashboard Personas (`UNI`)

#### `PER-UNI-01` — Prof. Emeka Nnadi *(Programme Lead — Aggregate Default)*
- **Context:** Senior academic chairing the institution's health-screening coordination committee. Checks progress 2–3 times a week between senate and faculty meetings; prefers executive clarity over granular operational clutter.
- **Goals:** Monitor cohort onboarding completion, slot capacity balance, turnaround bottlenecks, and programme approval status; prove to university leadership and student unions that privacy is strictly protected.
- **Pain Points:** Raw Excel sheets emailed via WhatsApp containing identifiable student names; dashboards that show percentages without denominators or timestamps; confusion over small-group counts risking gossip.
- **Trust & Privacy Anxieties:** Wants **zero accidental exposure** to individual students' test outcomes unless legally authorised, and wants reassurance that no automated expulsion or denial can occur.
- **UX Implications:** Aggregate-only default home (`SCR-UNI-01`) with explicit denominators, `last_updated_at` freshness labels, and visibly explained small-group suppression badges (`< k hidden to protect student privacy`).

#### `PER-UNI-02` — Funmi Adeyemi *(Bursary / Finance Observer — Secondary)*
- **Context:** Senior bursary officer verifying programme fee inflows, approved waivers/hardship exemptions, and institution allocation settlements before signing off internal vouchers.
- **Goals:** Reconcile student payment counts against approved institutional allocation; confirm zero discrepancy in waivers issued; export clean period-bounded summary statements for internal audit.
- **Pain Points:** Unexplained fee variances, missing gateway references, screenshots of fake bank transfer alerts.
- **UX Implications:** Read-only `SCR-UNI-07` showing strictly institution-permitted aggregates (paid count, waived count, gross collected, allocation payable/settled), UTC/WAT period filters, and watermarked async exports.

#### `PER-UNI-03` — Kemi Ogunleye *(Campus Medical / Counselling Lead — Role-Gated Secondary)*
- **Context:** Licensed campus health-centre or counselling director designated under formal institutional policy to offer confidential welfare support and confirmatory-pathway guidance when specifically authorised.
- **Goals:** Access only the specific authorised student record needed to coordinate voluntary counselling or medical follow-up; log purpose clearly; maintain absolute student confidentiality away from disciplinary committees.
- **Pain Points:** Lack of dignified, audited tools forcing staff to rely on whispered phone calls or unencrypted paper folders.
- **UX Implications:** Separate MFA-gated route (`SCR-UNI-06`) presenting a mandatory **Purpose of Access** confirmation modal before unlocking any record, short auto-expiry timer, clear non-punitive support banner, and visible audit notice reminding user that every view is logged.

---

### 2.4 Ally Care Operations Console Personas (`OPS`)

#### `PER-OPS-01` — Segun Adeola *(Operations & Onboarding Specialist)*
- **Context:** Coordinates institution onboarding, partner lab verification, programme rule drafting, slot capacity adjustments, and stuck-workflow exceptions (e.g., mismatched rosters, stalled confirmatory referrals, SMS delivery failures).
- **Goals:** Resolve tickets and workflow exceptions within SLA while staying strictly out of private student clinical results; keep programmes running smoothly during peak matriculation weeks.
- **Pain Points:** Fragmented tools forcing ops staff to guess whether a payment webhook failed or a student simply skipped consent; lack of clear exception queues.
- **UX Implications:** Operational exception inbox (`SCR-OPS-06`) showing workflow state, correlation ID, and safe metadata **without** displaying clinical outcome values; audited break-glass flow (`SCR-OPS-10`) only for true escalated emergencies.

#### `PER-OPS-02` — Ngozi Ike *(Finance & Reconciliation Officer)*
- **Context:** Manages contract fee schedules (`DEC-004` — never hardcoded!), matches PSP settlement files against the immutable balanced ledger, investigates variance exceptions, and executes maker/checker dual-controlled refunds.
- **Goals:** Guarantee every single kobo balances (`Debits = Credits`); prevent duplicate credits or silent fee edits; process approved student refunds rapidly and traceably.
- **Pain Points:** Spreadsheet reconciliation errors, ambiguous tax/gateway fee deductions, refunds accidentally breaking provider payables.
- **UX Implications:** Exact NGN minor-unit formatting, clear multi-party journal split breakdowns, variance filter chips, and explicit Maker-vs-Checker dual-control refund UI (`SCR-OPS-08`).

---

### 2.5 Quality & Audit Workspace Persona (`QA`)

#### `PER-QA-01` — Ibrahim Danjuma *(Quality Assurance & Compliance Auditor)*
- **Context:** Independent QA/compliance professional overseeing partner laboratory credentials (MLSCN licences, EQA records), rejected-specimen trends, CAPAs, incident investigations, break-glass reviews, and audit-trail completeness.
- **Goals:** Catch expiring lab credentials before any non-compliant test occurs; verify presumptive-to-confirmatory policy adherence; reconstruct full event timelines via correlation IDs during disputes or institutional reviews.
- **Pain Points:** Incomplete logs lacking actor/reason/policy version; editable audit sheets that undermine credibility; scattered email chains hiding open quality incidents.
- **UX Implications:** Dedicated read/oversight workspace (`SCR-QA-01`–`07`) featuring credential expiry traffic-light chips, trend charts with clear denominators, CAPA due-date tracking, and fast tamper-evident audit search without raw secret/PII leakage.

---

## 3. Cross-Cutting Device, Connectivity & Trust Design Rules

1. **Android Mid-Range First (Student):** Design every student screen starting at `360px` width; favour concise copy, progressive disclosure, inline retry buttons on flaky connections, and clear confirmation banners after mutations.
2. **Low-Bandwidth & Power-Outage Tolerance (Lab/Ops):** Never lose typed draft form state silently on a brief drop; avoid heavy auto-playing media or giant chart bundles; use explicit *"Saving… / Saved / Retry"* indicators.
3. **Calm, Non-Stigmatising Health-Tech Tone:** Use clinical neutrality and supportive clarity across all copy—never sirens, flashing reds for screening statuses, or alarmist law-enforcement phrasing (`SRC-001` §15).
4. **MFA Without Lockout Traps:** Privileged desktop personas expect mandatory TOTP MFA with clear setup onboarding and single-use recovery code guidance inside `/account/security`.
