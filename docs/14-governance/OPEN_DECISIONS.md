# AP Care — Open Decisions & Decision Packets

| Field | Value |
|---|---|
| **Document ID** | `GOV-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.1.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Founder & Product Governance Lead |
| **Source References** | `SRC-001` (Sections 1–20), `SRC-002`, `EXT-018`–`EXT-037` |
| **Dependencies** | [`DECISION_REGISTER.md`](DECISION_REGISTER.md), [`RISK_REGISTER.md`](RISK_REGISTER.md), [`../13-delivery-roadmap/MVP_DELIVERY_PLAN.md`](../13-delivery-roadmap/MVP_DELIVERY_PLAN.md) |

> **Purpose:** Actionable decision packets for every **`BLOCKED` (6)**, **`PROPOSED` (13)**, and **`DEFERRED` (1)** item in [`DECISION_REGISTER.md`](DECISION_REGISTER.md) so founders, counsel, clinical advisers, designers, and engineers can approve, amend, or reject each item without hunting across 90+ files.

---

## 1. Priority `BLOCKED` & Naming Decision Packets (External Legal / Clinical / Partner Gates)

### `DEC-001` — Brand & Legal Entity Name: **`AP Care`** (`PROPOSED — PENDING CAC & TRADEMARK CLEARANCE`)
- **Exact Question:** Should Ally Partners formally register and clear **`AP Care`** / **`AP Care Health Technologies Limited`** (adopted 2026-12-21 after comparative desk research superseded legacy `Ally Care` due to BAS Group's `ALLYCare` / `ALLY Healthcare Limited`)?
- **Evaluated Options (Weighted Scores in [`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md)):**
  1. **`AP Care`** (`4.60 / 5.00` — **`RECOMMENDED / PROPOSED`**): Zero active Nigerian healthcare matches; fits 11-char SMS Sender ID (`7 chars`); scales beyond campuses; *strict rule: never abbreviate to standalone `APC` (`APC Cares` political party association)*.
  2. **`ap Care - App`** (`2.53 / 5.00` — **`REJECTED`**): Inconsistent casing; `- App` contradicts mobile-first web/PWA (`DEC-012`).
  3. **`Ally Partner Care`** (`2.50 / 5.00` — **`REJECTED`**): Nigerian searches still route directly to BAS Group's `ALLYCare` / `ALLY Healthcare Limited`; 17 chars exceeds SMS Sender ID limit.
- **Recommendation (`PROPOSED`):** Commission live CAC reservation (`AP Care Health Technologies Limited`), Nigerian Trademarks Registry search (Nice Classes 35, 36, 42, 44), and registrar WHOIS check (`apcare.ng`, `apcare.com.ng`, `apcare.com`). Use `AP Care` strictly as a working name until counsel clears it.
- **Impact of Delay:** Delays CAC incorporation, trademark filings, final domain purchase, `DEC-009` SVG wordmark update, pilot MSA signing, and public marketing. *Does NOT block Phase 1 internal coding with configurable brand strings.*
- **Owner:** Founder + Nigerian IP Counsel.
- **Required Evidence:** Live CAC reservation result + Trademarks Registry search report (Classes 35, 36, 42, 44) + signed IP counsel memo + Founder approval.

### `DEC-016` — Pilot Institution Selection & Written Programme Approval (`BLOCKED`)
- **Exact Question:** Which recognised Nigerian tertiary institution will host the closed Phase 8 pilot, what is the pilot cohort size/window, and which internal approvals (VC/Senate/Council/Bursary/Health/Legal) are required?
- **Options:** (1) Federal university (check Public Procurement Act 2007 thresholds, `EXT-024`); (2) State university/polytechnic; (3) Private university (typically faster contracting cycle).
- **Recommendation (`PROPOSED`):** Prioritise a partnerable tertiary institution willing to sign a **non-punitive, support-first pilot MSA** with explicit confirmatory pathway, approved privacy notice, and written fee schedule (no AE-FUNAI assumptions).
- **Impact of Delay:** Gate B cannot close; zero real student data processing allowed; commercial pricing and PSP mandates (e.g., Remita/TSA vs. Paystack) remain unconfirmed.
- **Owner:** Founder / Business Development + Pilot Institution Lead.
- **Required Evidence:** Executed pilot MSA/MOU, institutional governance sign-off packet, approved notice version, recipient-policy schedule, and fee schedule.

### `DEC-017` — Production Cloud Region & NDPA 2023 Cross-Border Data Residency (`BLOCKED`)
- **Exact Question:** Is in-country Nigeria hosting legally mandatory for AP Care's health-coordination data, or may AP Care deploy in an established global cloud region (e.g., AWS `af-south-1` Cape Town or `eu-west-1` Ireland) under NDPC cross-border transfer safeguards?
- **Options:**
  1. *Verified Nigerian Tier-3 local cloud/data centre* (strongest sovereignty; verify managed PG16 PITR, KMS, SLA & ops maturity).
  2. *Global cloud region (`eu-west-1` / `af-south-1`)* with executed SCCs, Transfer Impact Assessment (TIA), encryption & NDPA basis.
  3. *Hybrid* (synthetic staging on low-cost PaaS; production strictly per approved Option 1 or 2).
- **Recommendation (`PROPOSED`):** Keep staging synthetic on Option 3 low-cost PaaS while requesting written NDPA counsel guidance + pilot institution residency clause check **before** provisioning production (`MS-8`).
- **Impact of Delay:** Blocks production infrastructure provisioning (`TASK-8.4`), DR restore drill (`TASK-8.5`), and final `ObjectStoragePort` vendor selection.
- **Owner:** Founder + Nigerian Legal Counsel / DPCO + Tech Lead.
- **Required Evidence:** Written NDPA cross-border opinion, executed SCC/TIA (if outside Nigeria), and confirmed cloud vendor SOC 2 / ISO 27001 / SLA check.

### `DEC-018` — NDPA Controller vs. Processor Role Split & DPA Terms (`BLOCKED`)
- **Exact Question:** Under NDPA 2023, which entity is Data Controller, Joint Controller, or Data Processor for each processing activity (cohort roster/booking, specimen/clinical testing, platform security/audit, aggregate reporting)?
- **Options:**
  1. *Hypothesis Baseline:* Institution = Controller (programme/roster); Partner Lab = Independent Controller (clinical testing/records); AP Care = Processor (coordination/reporting) + Independent Controller (platform security/audit logs).
  2. *Joint Controller arrangement* for specified overlapping stages (higher shared compliance duty).
- **Recommendation (`PROPOSED`):** Validate **Option 1** with Nigerian counsel and draft clean bilateral/tripartite DPAs prohibiting secondary commercial use, specifying sub-processors, audit rights, and breach clocks.
- **Impact of Delay:** Blocks Gate B legal readiness, privacy notice accuracy, and formal NDPC DCMI/DCPMI filing posture.
- **Owner:** Nigerian Legal Counsel / Licensed DPCO.
- **Required Evidence:** Signed Controller/Processor legal memo + executable DPA templates attached to pilot MSA and partner lab agreements.

### `DEC-019` — Consent / Lawful Basis Wording, Minor / Under-18 Rules & Mandatory-Programme Guidance (`BLOCKED`)
- **Exact Question:** What exact lawful basis and NDPA §30 condition governs (a) voluntary vs. mandatory campus drug screening, (b) students aged 16–17 (`< 18`), and (c) exact plain-English notice/authorisation copy shown on `SCR-STU-03` and `SCR-PUB-06`?
- **Options:** (1) Explicit student consent (if genuinely freely given); (2) Institutional statutory/public-interest basis + explicit health-data safeguard notice (where screening is mandatory); (3) Parental/guardian verifiable notice/consent branch for minors (`< 18`).
- **Recommendation (`PROPOSED`):** Support configurable `authorisation_type` enums in `student_authorisations` (`FR-018`) and block live publishing until counsel + clinical adviser redline final copy. Staging stays tagged `DRAFT — NOT FOR LIVE USE`.
- **Impact of Delay:** Blocks Gate B launch; relying on coerced checkbox "consent" creates severe NDPA invalidity risk.
- **Owner:** Nigerian Legal Counsel / DPCO + Clinical Adviser.
- **Required Evidence:** Approved Privacy Notice text, Informed Authorisation copy, minor-student SOP, signed NDPA §28 DPIA, and published DPO contact.

### `DEC-021` — Screening Panel, Cutoffs, MRO / Practitioner Review Gate, Dual-Control Scope & Appeals SOP (`BLOCKED`)
- **Exact Question:** What clinical governance rules apply to Phase 1 drug-screening programmes (approved analyte panel, assay cutoffs, confirmatory `GC-MS`/`LC-MS/MS` standard, mandatory vs. optional MRO physician review of confirmed positives, dual-control MLS sign-off scope, and Bottle B / dispute appeal timelines & fee responsibility)?
- **Options:** (1) Mandatory MRO review on **all** confirmed positives before final release *(recommended clinical gold standard)*; (2) MRO review configurable/optional per institution programme where licensed physician is assigned; (3) Dual-control required on all outcomes vs. strictly on non-negative & amended results.
- **Recommendation (`PROPOSED`):** Build the software supporting **all** options via programme version flags (`M03`, `M08`), defaulting to **strictest safe posture** (dual-control ON for non-negatives & post-release amendments; MRO gate built and toggleable per signed SOP).
- **Impact of Delay:** Blocks Gate B live clinical operations (`TASK-4.6`), confirmatory SLA commitments, and student appeal guidance.
- **Owner:** Independent Medical / Clinical Adviser + MLSCN Governance Adviser.
- **Required Evidence:** Signed Clinical Governance SOP Package + launch partner lab capability verification.

### `DEC-022` — Data Retention Durations & Legal-Hold Policy (`BLOCKED`)
- **Exact Question:** What exact retention periods, automated purge/anonymisation rules, and legal-hold override triggers apply across clinical results, CoC logs, consent records, FIRS financial/tax journals, audit logs, raw specimens (lab-held), support disputes, and async exports?
- **Options:** Statutory Nigerian minimums verified per category (medical/clinical laws, FIRS tax retention, NDPA storage limitation) + short TTL auto-expiry for transient async exports (e.g., 24–72 hrs) and raw logs.
- **Recommendation (`PROPOSED`):** Store retention windows as **configurable policy records** (`SCR-QA-07`), never hardcoding permanent deletion of clinical, custody, ledger, or audit records.
- **Impact of Delay:** Blocks Gate B privacy/DPIA sign-off and automated expiry worker activation.
- **Owner:** Nigerian Legal Counsel + Clinical Adviser + Finance Owner.
- **Required Evidence:** Signed Retention Schedule table populated in `DATA_RETENTION_POLICY.md`.

---

## 2. `PROPOSED` Decision Packets (Internal Founder / Tech / Design / Ops Sign-Off)

| ID | Exact Question | Options Considered | Recommendation (`PROPOSED`) | Impact of Delay | Owner / Evidence Needed |
|---|---|---|---|---|---|
| `DEC-007` | Approve `ADR-001`–`012` architectural baseline? | Modular monolith + PG16/RLS vs. microservices / NoSQL / serverless-only. | **Approve `ADR-001`–`012`** (defer K8s/Kafka until measured triggers fire). | Blocks Phase 1 repo scaffolding (`MS-1`). | Founder + Tech Lead signature on `ARC-002`. |
| `DEC-008` | Approve `#1D6F77` (teal) & `#5E5399` (lavender) accessible UI text tokens? | (a) Keep raw `#54C1C9` text (~2.1:1 fail); (b) Add accessible text tokens while preserving untouched `SRC-002` hexes. | **Option (b)** — strictly required for WCAG 2.2 AA (`NFR-014`). | Blocks Design System & Phase 1 UI tokens. | Founder + Brand Designer sign-off. |
| `DEC-009` | Commission clean SVG vector masters & unify 3 cross geometries? | (a) Ship lossy JPEG-in-`.png` files; (b) Commission master `.svg` + optical favicon + transparent PNGs. | **Option (b)** — *time actual vectorisation right after `DEC-001` clears so you don't pay twice!* | Poor print/retina quality & logo inconsistency at launch. | Founder budget approval + designer deliverable. |
| `DEC-011` | Approve typography stack? | `Plus Jakarta Sans` / `Inter` + `JetBrains Mono` vs. system fonts only. | **`Plus Jakarta Sans` (headings) + `Inter` (UI/tabular) + `JetBrains Mono` (specimen/ref IDs)** (subset WOFF2 for 3G speed). | Minor; blocks final CSS font tokens. | Product/Brand Designer sign-off. |
| `DEC-012` | Approve Mobile-First Responsive Web + Selective PWA over native apps? | Web + selective PWA vs. React Native / Flutter / Kotlin+Swift. | **Web + selective PWA** (zero install friction, 2.2×–4.0× lower cost, zero offline clinical cache risk). | Blocks frontend repo setup (`MS-0`). | Founder + Tech Lead sign-off on `TEC-001`. |
| `DEC-013` | Approve proposed stack (`pnpm`, TS, Next.js, NestJS/Fastify, PG16, Redis 7/BullMQ, S3, ClamAV)? | TS end-to-end vs. Python/Go split; Drizzle ORM vs. Prisma ORM; NestJS vs. bare Fastify. | **Approve proposed TS stack** (confirm Drizzle vs. Prisma at Phase 1 kickoff based on lead preference). | Blocks `TASK-1.1` monorepo scaffold. | Tech Lead + Founder sign-off on `ARC-003`. |
| `DEC-014` | Select Primary & Backup Nigerian PSP? | Paystack, Monnify, Flutterwave, Remita (adapter supports all). | Keep adapter-ready; shortlist **Paystack or Monnify** as primary + confirm whether pilot institution requires **Remita/TSA** for fees. | Blocks Phase 7 live adapter & PSP KYC (`TASK-7.1`). | Founder + Finance Owner commercial & KYC review. |
| `DEC-015` | Adopt replacement Codex / Antigravity prompts (`SRC-GAP-001`)? | Proceed ad-hoc without prompts vs. author version-controlled prompts tied to docs. | **Author & approve replacement prompts** grounded strictly in `docs/` (`docs/15-development-handoff/`). | Risk of coding agents violating clinical/tenancy boundaries. | Tech Lead + Product Lead approval. |
| `DEC-020` | Confirm small-group suppression floor (`k`) & zero-cell rule? | `k = 5` (provisional), `k = 10`, or `k = 11` (US health norm); zero-cell suppress vs. show. | Build configurable per-tenant floor (`>= 5` platform minimum), default `k = 5` in staging; confirm exact live value with DPCO before Gate B. | Blocks final analytics export rules at Gate B. | DPCO / Legal + Product Lead. |
| `DEC-023` | Select SMS & email aggregator vendors? | SMS: Termii / Africa's Talking / Infobip (DND route). Email: Resend / Postmark / SES / ZeptoMail. | Select **1 Nigerian DND-verified SMS vendor + 1 transactional email vendor** with NDPA DPA & bounce webhooks. | Blocks Phase 7 comms adapter & sender-ID lead time. | Founder + Ops Lead budget/vendor approval. |
| `DEC-024` | Select independent penetration-test vendor & scope? | Internal-only self-audit (insufficient!) vs. qualified independent external firm/tester. | **Commission independent external pen-test** budgeted ahead of Phase 8 covering IDOR, RLS, MFA, Break-Glass, webhooks & OWASP Top 10. | Blocks Gate B (`MS-8`) security release criterion. | Tech Lead + Founder scope & PO. |
| `DEC-025` | **Reconcile minor route-naming & screen-ID drift across docs (`USER_STORIES.md` vs. `SCREEN_INVENTORY.md`)** | See reconciliation detail table below. | **Adopt `SCREEN_INVENTORY.md` (`DSN-006`) as canonical** (`/institution/*`, `/auth/sign-in`, canonical `SCR-STU-01..10`) and run one cleanup pass across `USER_STORIES.md`, `API_SPECIFICATION.md`, and `TEST_CASE_CATALOG.md` in Phase 0. | Confuses frontend engineers & QA links during Phase 1–2 build. | Product Lead + Tech Lead approval. |

### `DEC-025` Exact Reconciliation Detail Table

Observed discrepancies flagged during pre-development cross-document audit:

| Drift Area | `SCREEN_INVENTORY.md` (`DSN-006` — **Recommended Canonical**) | `USER_STORIES.md` (`UX-003`) / `TEST_CASE_CATALOG.md` (`QA-004`) | Proposed Resolution |
|---|---|---|---|
| **University Route Prefix** | `/institution/*` (generic across universities, polytechnics, colleges of education!) | `/university/*` (and `/university` root) | Standardise UI routes on **`/institution/*`** (`API` paths can keep `/api/v1/university/*` OR align cleanly to `/api/v1/institution/*` at OpenAPI lock — document single canonical choice in `MS-0`). |
| **Sign-In Route** | `/auth/sign-in` (`SCR-PUB-02`) | `/auth/login` (in prose refs; API uses `/api/v1/auth/login`) | Standardise UI route on **`/auth/sign-in`**; keep REST API endpoint `/api/v1/auth/login`. |
| **Student Screen IDs (`SCR-STU-03..10`)** | `03`=Consent, `04`=Pay Checkout, `05`=Payments/Receipts, `06`=Schedule, `07`=Results, `08`=Confirmatory, `09`=Support, `10`=Notifications | `03`=Activation/Claim, `04`=Consent, `05`=Pay, `06`=Receipts, `07`=Schedule, `08`=Pass/Prep, `09`=Results, `10`=Support | Standardise all docs & traceability (`GOV-004`) to **`SCREEN_INVENTORY.md` (`DSN-006`)** IDs (`SCR-PUB-03` owns Activation!). |
| **University Roster/Programme IDs** | `SCR-UNI-02`=Programmes, `SCR-UNI-03`=Cohorts/Roster Import | `US-UNI-02/03` cite `SCR-UNI-02` for Roster; `US-UNI-04` cites `SCR-UNI-03` for Programmes | Update `USER_STORIES.md` & `TEST_CASE_CATALOG.md` pointers to match `DSN-006`. |
| **Ops Screen IDs (`06..09`)** | `06`=Finance/Ledger, `07`=Integrations/Webhooks, `08`=Support & Break-Glass, `09`=Templates/DLQ | Occasional refs to `SCR-OPS-09` for DLQ, `SCR-OPS-06` for Recon/Exceptions | Update docs in one sweep at `MS-0` so every `SCR-*` link resolves 1:1. |

---

## 3. `DEFERRED` Decision Packet

### `DEC-010` — Tagline Evolution Beyond `Coordinated Campus Healthcare` (`DEFERRED`)
- **Exact Question:** Should AP Care replace `Coordinated Campus Healthcare` with a broader tagline covering occupational, pre-employment, and general wellness screening?
- **Options:** (1) Keep `Coordinated Campus Healthcare` for Phase 1 tertiary market; (2) Adopt broader corporate tagline now (e.g., *Coordinated Health Screening*); (3) Sub-brand per vertical later.
- **Recommendation (`PROPOSED`):** Keep **`Coordinated Campus Healthcare`** for Phase 1 tertiary launch — clear, resonant, and accurate to `SRC-002`. Revisit at **Phase 9+ expansion trigger** (or bundle into `DEC-001` rebrand if a new name is selected!).
- **Owner:** Founder.
- **Trigger to Re-Open:** Initiation of first non-campus commercial pilot (occupational/pre-employment) **OR** decision under `DEC-001` to rebrand completely.
