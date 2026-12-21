# Ally Care — Implementation Milestones (`MS-0` – `MS-8`)

| Field | Value |
|---|---|
| **Document ID** | `RDM-005` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Founder & Delivery Lead |
| **Source References** | `SRC-001` (Sections 3, 12, 14, 16–18), `SRC-002` |
| **Dependencies** | [`PRODUCT_ROADMAP.md`](PRODUCT_ROADMAP.md), [`DEVELOPMENT_EPICS.md`](DEVELOPMENT_EPICS.md), [`MVP_DELIVERY_PLAN.md`](MVP_DELIVERY_PLAN.md), [`../10-quality-assurance/RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md) |

> **Governance Rule:** Every milestone is **evidence-gated**, not date-gated. Passing from one milestone to the next requires concrete artifacts and explicit sign-off from the designated Go/No-Go Authority. **Skipping or waiving security, privacy, or clinical gates requires written exception review — and Gate B (`MS-8`) non-engineering legal/clinical/MLSCN gates cannot be waived under any circumstances.**

---

## 1. Milestone Summary & Gate Map

| Milestone | Phase / Epic | Name | Environment Scope | Go/No-Go Authority |
|---|---|---|---|---|
| `MS-0` | Phase 0 / `EPIC-00` | Architecture, Design & Discovery Lock | Documentation / Legal Prep | Founder + Tech Lead |
| `MS-1` | Phase 1 / `EPIC-01..02` | Secure Multi-Tenant Foundation Ready | Local / CI / Dev (Synthetic) | Tech Lead + QA Lead |
| `MS-2` | Phase 2 / `EPIC-03..04` | Programme & Student Onboarding Live in Sandbox | Staging (Synthetic) | Tech Lead + Product Lead |
| `MS-3` | Phase 3 / `EPIC-05..07` | Partner Labs, Atomic Booking & Specimen CoC Ready | Staging (Synthetic) | Tech Lead + Clinical Adviser (info) |
| `MS-4` | Phase 4 / `EPIC-08` | Results, Confirmatory Referral & Corrections Verified | Staging (Synthetic) | Tech Lead + QA Lead + Clinical Adviser |
| `MS-5` | Phase 5 / `EPIC-09` | Double-Entry Ledger & Verified PSP Sandbox Complete | Staging (Sandbox PSP) | Tech Lead + Finance Owner |
| `MS-6` | Phase 6 / `EPIC-10` | **Gate A — Complete 50-Screen Synthetic MVP** | Staging (Synthetic Only) | Founder + Tech Lead + QA Lead + Product Lead |
| `MS-7` | Phase 7 / `EPIC-11a` | Approved Adapters & Resilience Hardened | Pre-Prod / Staging | Tech Lead + QA/Security Lead |
| `MS-8` | Phase 8 / `EPIC-11b` | **Gate B — Live Pilot Readiness Go/No-Go** | Production (Closed Pilot) | **Unanimous 7-Role Sign-Off** |

---

## 2. Detailed Milestone Specifications

### `MS-0` — Architecture, Design & Discovery Lock
- **Entry Criteria:** Pre-development documentation suite drafted and reviewed internally.
- **Deliverables:** `DEC-007`–`013` & `DEC-025` decided (`APPROVED` or documented adjustments); `DEC-001` IP/CAC search formally instructed; Nigerian legal/DPCO & clinical adviser engaged; pilot institution shortlist & outreach underway; master SVG vectorisation commissioned (`DEC-009`); synthetic fixture dataset defined.
- **Automated Verification Evidence:** Documentation link check clean; zero fabricated pricing/endorsements.
- **Non-Engineering Sign-Offs:** Founder confirms parallel legal, clinical, and CAC tracks have started (note: `DEC-001` may remain `BLOCKED` while Phase 1 builds under internal working name — final brand/domain/CAC filings stay frozen!).
- **Go/No-Go Authority:** Founder + Tech Lead.

### `MS-1` — Secure Multi-Tenant Foundation Ready
- **Entry Criteria:** `MS-0` passed.
- **Deliverables:** Monorepo, Docker stack, CI security pipeline, PG16 + composite FKs + `FORCE ROW LEVEL SECURITY`, Redis/BullMQ + Transactional Outbox, S3 quarantine + ClamAV adapter, `M01` Auth/MFA/context-switch, `M02` tenant lifecycle (`SCR-OPS-02, 10`), `M12` append-only `audit_events`, PHI-redacted logs + `correlation_id`, `SYNTHETIC DEMO DATA` global bar, `SCR-PUB-02`–`05`.
- **Automated Verification Evidence:** CI green (`lint`, `typecheck`, module boundaries, `gitleaks`, `Semgrep`, OpenAPI drift); `TC-SEC-01`, `03`, `10`–`14`, `18`, `20`, `22`; `TC-DOM-15`, `24`.
- **Non-Engineering Sign-Offs:** Product Lead confirms `SYNTHETIC` banner visibility and accessible auth (`TC-ACC-09`).
- **Go/No-Go Authority:** Tech Lead + QA Lead.

### `MS-2` — Programme & Student Onboarding Live in Sandbox
- **Entry Criteria:** `MS-1` passed.
- **Deliverables:** `M03` versioned programmes + confirmatory publish gate (`SCR-UNI-02, 08`, `SCR-OPS-04`); `M04` dry-run CSV import with formula neutralisation (`SCR-UNI-03`), student matching, eligibility, immutable notice/authorisation capture (`SCR-STU-01`–`03`).
- **Automated Verification Evidence:** `TC-DOM-02` (programme), `10`, `13`, `19`, `20`; `TC-ACC-01`, `02`, `06` on onboarding screens; 360px/3G Playwright pass.
- **Non-Engineering Sign-Offs:** Product Lead validates onboarding UX clarity; Legal/DPCO confirms draft notice placeholder is visibly flagged `DRAFT — NOT FOR LIVE USE` pending `DEC-019`.
- **Go/No-Go Authority:** Tech Lead + Product Lead.

### `MS-3` — Partner Labs, Atomic Booking & Specimen CoC Ready
- **Entry Criteria:** `MS-2` passed.
- **Deliverables:** `M05` global lab pool + encrypted licence storage + expiry alerts + readiness gate (`SCR-OPS-03`, `SCR-LAB-09`, `SCR-QA-04`); `M06` slot templates + `FOR UPDATE` locking + WAT cutoff reschedule (`SCR-STU-06`, `SCR-OPS-05`); `M07` check-in + pseudonymised `specimen_code` + rejection/recollection + append-only CoC (`SCR-LAB-01`–`04`).
- **Automated Verification Evidence:** `TC-DOM-09` (50-worker race: `0` overbooking), `11`, `12`, `17`, `18`, `21`–`23`; `TC-SEC-02`, `08`, `09`.
- **Non-Engineering Sign-Offs:** Clinical Adviser reviews specimen rejection reason codes, CoC metadata fields, and MLSCN vs. ISO 15189 UI wording distinction (advisory review ahead of formal `DEC-021` sign-off).
- **Go/No-Go Authority:** Tech Lead + Product Lead (with Clinical Adviser feedback logged).

### `MS-4` — Results, Confirmatory Referral & Corrections Verified
- **Entry Criteria:** `MS-3` passed.
- **Deliverables:** `M08` draft entry vs. credentialed dual-control MLS authorisation, strict preliminary enum validation, auto-routed confirmatory referral (`GC-MS`/`LC-MS/MS`), optional flagged MRO review step, immutable `v+1` corrections, policy-scoped release, zero-adverse-action guardrails (`SCR-LAB-05`–`08`, `SCR-STU-07`–`08`, `SCR-QA-02`).
- **Automated Verification Evidence:** `TC-DOM-01`–`08`, `16`; `TC-ACC-04`, `10`; CI check asserting `0` disciplinary hooks/webhooks exist (`WNT-001`).
- **Non-Engineering Sign-Offs:** Clinical Adviser reviews `AC-PRESUMP-CARD`, non-stigmatising copy, and confirmatory-override display (formal SOP lock tracks into `DEC-021` / `MS-8`).
- **Go/No-Go Authority:** Tech Lead + QA Lead + Clinical Adviser (interim wording sign-off).

### `MS-5` — Double-Entry Ledger & Verified PSP Sandbox Complete
- **Entry Criteria:** `MS-4` passed.
- **Deliverables:** `M09` versioned kobo fee schedules (`10,000 bps`), waivers, idempotent hosted sandbox PSP checkout, HMAC webhook verification + replay protection, balanced immutable double-entry ledger, maker/checker partial/full refunds, 3-way reconciliation queue (`SCR-STU-04`–`05`, `SCR-UNI-05`, `SCR-OPS-06`).
- **Automated Verification Evidence:** `TC-FIN-01`–`12` (`0 kobo` variance across odd-amount splits & 5× replay; `0` hardcoded `₦30,000`/`30/70`; `0` PAN/CVV/PIN ingress); `TC-SEC-21`.
- **Non-Engineering Sign-Offs:** Finance Owner reviews chart of accounts, sample multi-party journal postings, odd-kobo remainder rule, and reconciliation exception handling.
- **Go/No-Go Authority:** Tech Lead + Finance Owner.

### `MS-6` — **Gate A: Complete 50-Screen Synthetic MVP**
- **Entry Criteria:** `MS-5` passed.
- **Deliverables:** `M10` privacy-safe notifications + DLQ (`SCR-OPS-09`); `M11` 5 bootstrap dashboards + Redis scoped cache + `k`-suppression + complementary suppression + purpose-gated `SCR-UNI-06` + re-authorised async exports; `M12` support/appeals, CAPA, Break-Glass (`SCR-OPS-08`, `SCR-QA-01, 03, 05..07`); public & legal pages (`SCR-PUB-01, 06`). Full **50/50 screens** deployed on Synthetic Staging.
- **Automated Verification Evidence:** **100% pass** on `TC-DOM-01`–`25`, `TC-FIN-01`–`12`, `TC-SEC-01`–`22`, `TC-ACC-01`–`02`; `0` open `P0`/`P1` defects; Staging QA Evidence Bundle archived.
- **Non-Engineering Sign-Offs:** Product Lead completes internal end-to-end synthetic walkthrough across all 5 workspaces (also suitable for NDA-protected pilot institution demo — **clearly watermarked `SYNTHETIC DEMO DATA`**).
- **Go/No-Go Authority:** Founder + Tech Lead + QA Lead + Product Lead.

### `MS-7` — Approved Adapters & Resilience Hardened
- **Entry Criteria:** `MS-6` passed; `DEC-014` (PSP) and `DEC-023` (SMS/email) vendor selections approved.
- **Deliverables:** Production-ready PSP + DND SMS + email adapters behind typed ports; webhook dual-key rotation; circuit breakers, timeouts, exponential backoff + jitter; unapproved integrations (`NDLEA`, `FME`, `SIS`, `TISHIP`) verified locked `false`.
- **Automated Verification Evidence:** `TC-SEC-17`, `20`, `21`; simulated PSP/SMS outage & recovery integration tests pass; DLQ alert fires cleanly.
- **Non-Engineering Sign-Offs:** Founder confirms no unapproved external contracts or NDLEA claims exist (`DEC-005`).
- **Go/No-Go Authority:** Tech Lead + QA/Security Lead.

### `MS-8` — **Gate B: Live Pilot Readiness Go/No-Go**
- **Entry Criteria:** `MS-7` passed + **all** non-engineering external tracks completed.
- **Deliverables:** `k6` load-test report (`TC-PERF-01`–`07`), independent penetration-test report (`0` Critical/High + re-test), manual `NVDA`/`TalkBack` Android a11y report (`TC-ACC-01`–`10`), hardened production environment (`DEC-017`), encrypted PITR backups + isolated restore drill report (`NFR-013`), test-fired alerts + on-call roster + `< 15 min` rollback test, reconciled live PSP NGN 100 dry-run, final SVG assets (`DEC-009`), **plus** executed legal/privacy/clinical/MLSCN/institution approval packet (`DEC-001`, `016`–`022`).
- **Automated Verification Evidence:** `TC-PERF-05` (`0` overbookings), `TC-PERF-06` (`0` duplicate ledger credits), `TC-PERF-07` (`0` cross-tenant leaks), zero Critical/High pen-test findings, `0 kobo` DR restore variance.
- **Non-Engineering Sign-Offs:** All 7 roles listed in [`../10-quality-assurance/RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md) Part C:
  1. Founder / Executive Sponsor
  2. Tech Lead / Engineering Lead
  3. QA & Accessibility Lead
  4. Finance / Ledger Governance Owner
  5. Qualified Legal / NDPA Adviser
  6. Clinical / Lab Governance Adviser
  7. Pilot Institution Authorised Lead
- **Go/No-Go Authority:** **Unanimous 7-Role Sign-Off.** Any single unchecked Gate B item forces **`NO-GO`**.
