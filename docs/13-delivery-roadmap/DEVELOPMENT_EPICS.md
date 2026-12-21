# Ally Care — Development Epics (`EPIC-00` – `EPIC-11`)

| Field | Value |
|---|---|
| **Document ID** | `RDM-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product & Engineering Leads |
| **Source References** | `SRC-001` (Sections 4–17), `SRC-002` |
| **Dependencies** | [`PRODUCT_ROADMAP.md`](PRODUCT_ROADMAP.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`../07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md`](../07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md), [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) |

> **Canonical Reference Note:** Screen IDs and routes below follow [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) (`/institution/*`, `/auth/sign-in`) pending formal reconciliation of minor differences in `USER_STORIES.md` (`DEC-025`).

---

## 1. Epic Overview Matrix

| Epic ID | Epic Title | Phase(s) | Domain Module(s) | Size | Primary Workspace(s) |
|---|---|---|---|---|---|
| `EPIC-00` | Discovery, Legal/Clinical Engagement & Design Baseline | Phase 0 | Cross-Cutting | `M` | Docs / Design / Governance |
| `EPIC-01` | Platform Foundations, Monorepo, DB/RLS & CI/CD | Phase 1 | `M01`, `M02`, `M12` | `L` | Infra / API / CI |
| `EPIC-02` | Identity, MFA, RBAC/ABAC & Multi-Tenant Context | Phase 1 | `M01`, `M02` | `L` | `PUB` (`SCR-PUB-02..05`), `OPS` (`SCR-OPS-02, 10`) |
| `EPIC-03` | Institution Hierarchy & Programme Lifecycle | Phase 2 | `M02`, `M03` | `M` | `UNI` (`SCR-UNI-02, 08`), `OPS` (`SCR-OPS-04`) |
| `EPIC-04` | Student Onboarding, Roster Import & Consent Gate | Phase 2 | `M04` | `L` | `STU` (`SCR-STU-01..03`), `UNI` (`SCR-UNI-03`) |
| `EPIC-05` | Partner Laboratory Network & MLSCN Credential Gate | Phase 3 | `M05` | `M` | `OPS` (`SCR-OPS-03`), `LAB` (`SCR-LAB-09`), `QA` (`SCR-QA-04`) |
| `EPIC-06` | Concurrency-Safe Scheduling & Attendance | Phase 3 | `M06` | `L` | `STU` (`SCR-STU-06`), `LAB` (`SCR-LAB-02, 09`), `OPS` (`SCR-OPS-05`) |
| `EPIC-07` | Screening Orders, Pseudonymised Specimens & CoC | Phase 3 | `M07` | `L` | `LAB` (`SCR-LAB-01..04`) |
| `EPIC-08` | Results, Confirmatory Referral, Dual-Control & Corrections | Phase 4 | `M08`, `M07` | `XL` | `LAB` (`SCR-LAB-05..08`), `STU` (`SCR-STU-07..08`), `QA` (`SCR-QA-02`) |
| `EPIC-09` | Fee Schedules, Hosted PSP, Double-Entry Ledger & Recon | Phase 5 | `M09` | `XL` | `STU` (`SCR-STU-04..05`), `UNI` (`SCR-UNI-05`), `OPS` (`SCR-OPS-06`) |
| `EPIC-10` | Comms, 5 Dashboards, `k`-Suppression, Support, CAPA & Break-Glass | Phase 6 | `M10`, `M11`, `M12` | `XL` | All 5 Workspaces (`SCR-PUB-01, 06`, `STU-09..10`, `UNI-01, 04, 06..07`, `OPS-01, 07..09`, `QA-01, 03, 05..07`) |
| `EPIC-11` | Adapters, Load Testing, Pen-Test, DR Drill & Gate B Launch | Phases 7–8 | Platform-Wide | `L` | All 5 Workspaces + Production Infra |

---

## 2. Detailed Epic Specifications

### `EPIC-00` — Discovery, Legal/Clinical Engagement & Design Baseline
- **Phase:** Phase 0 (`MS-0`) · **Sizing:** `M`
- **Scope:** Sign off `DEC-007`–`013`, `025`; initiate CAC/trademark search (`DEC-001`); commission Nigerian legal/DPCO (`DEC-017`–`019`, `022`) and clinical adviser (`DEC-021`); initiate pilot institution dialogue (`DEC-016`); deliver master SVG vectors (`DEC-009`) and Figma design-token library (`DEC-008`, `011`).
- **Mapped `FR` / `NFR` / `ADR`:** Foundation for `NFR-004`, `NFR-014`, `NFR-022`; `ADR-001`–`012`.
- **Exit Criteria:** Written status updates for `DEC-001` & `DEC-007`–`013`; synthetic-only fixture spec finalised; approved route map (`DEC-025`); Gate B legal/clinical workstreams formally kicked off.

### `EPIC-01` — Platform Foundations, Monorepo, DB/RLS & CI/CD
- **Phase:** Phase 1 (`MS-1`) · **Sizing:** `L`
- **Scope:** Scaffold `pnpm` monorepo (`Next.js` + `NestJS/Fastify` + worker process + shared OpenAPI contract package); PostgreSQL 16 + migration pipeline + composite `(tenant_id, id)` FK + `FORCE ROW LEVEL SECURITY` harness; Redis 7 + BullMQ + transactional `outbox_events`; private S3 quarantine + ClamAV adapter; Pino PHI-redacted logging + OpenTelemetry `correlation_id` + `/health/live` & `/health/ready`; `SYNTHETIC DEMO DATA` global bar; GitHub Actions (`lint`, `typecheck`, boundary check, `gitleaks`, `Semgrep`, Testcontainers).
- **Mapped `FR` / `NFR` / `ADR`:** `FR-052`; `NFR-001`, `NFR-002`, `NFR-004`, `NFR-005`, `NFR-016`, `NFR-018`, `NFR-020`, `NFR-022`; `ADR-001`, `ADR-002`, `ADR-003`, `ADR-005`, `ADR-006`, `ADR-010`, `ADR-012`.
- **Exit Criteria:** CI pipeline enforces all security/boundary checks green; RLS pool-reset smoke test passes; append-only DB trigger blocks `UPDATE`/`DELETE` on `audit_events` (`TC-SEC-14`); `SYNTHETIC` bar renders across base shells.

### `EPIC-02` — Identity, MFA, RBAC/ABAC & Multi-Tenant Context
- **Phase:** Phase 1 (`MS-1`) · **Sizing:** `L`
- **Scope:** `users`, `auth_sessions`, `tenant_memberships`, `tenants`, `tenant_configs`; Argon2id hashing, rotating refresh tokens, logout/suspend kill-switch; mandatory TOTP MFA + single-use recovery codes for privileged roles; explicit context-switch endpoint clearing client caches; deny-by-default RBAC+ABAC policy guard; non-enumerating invites & password reset; tenant lifecycle (`active`, `suspended`, `archived`); internal roles & feature-flag admin UI.
- **Mapped `FR` / `NFR` / `ADR`:** `FR-001`–`FR-006`, `FR-008`, `FR-009`; `NFR-001`, `NFR-003`, `NFR-019`; `ADR-006`, `ADR-007`.
- **Workspaces / Screens:** `SCR-PUB-02`–`05`, `SCR-OPS-02`, `SCR-OPS-10`.
- **Exit Criteria:** `TC-SEC-01`, `03`, `10`–`13`, `18`, `22` and `TC-DOM-24` green; unguarded authenticated route CI check fails build if violated.

### `EPIC-03` — Institution Hierarchy & Programme Lifecycle
- **Phase:** Phase 2 (`MS-2`) · **Sizing:** `M`
- **Scope:** `institution_org_units`, `programmes`, `programme_versions`, `programme_lab_assignments`; campus/faculty/dept/session hierarchy; configurable versioned programme engine (launching with drug screening; extensible for wellness/infectious disease/occupational/pre-employment); strict `drafted → institution_approval → approved_published → paused/closed` state machine; mandatory confirmatory-pathway publish prerequisite; immutable published snapshots; cloning helper (`Could` — `FR-014`).
- **Mapped `FR` / `NFR` / `ADR`:** `FR-007`, `FR-010`–`FR-014`; `NFR-020`, `NFR-021`; `ADR-006`, `ADR-007`.
- **Workspaces / Screens:** `SCR-UNI-02`, `SCR-UNI-08`, `SCR-OPS-04`.
- **Exit Criteria:** `TC-DOM-02` (programme transitions), `TC-DOM-13` (publish prereqs & immutable snapshots) green.

### `EPIC-04` — Student Onboarding, Roster Import & Consent Gate
- **Phase:** Phase 2 (`MS-2`) · **Sizing:** `L`
- **Scope:** `import_batches`, `students`, `privacy_notices`, `student_authorisations`; bulk CSV/XLSX upload with dry-run preview, formula-injection neutralisation, duplicate detection, sanitised error report, atomic commit; student registration & non-enumerating cohort matching; eligibility state machine + human exception override; versioned privacy notice & immutable consent/authorisation capture (tagged `DRAFT` pre-`DEC-019`); test-day prep guidance & non-clinical accessibility notes.
- **Mapped `FR` / `NFR` / `ADR`:** `FR-015`–`FR-019`; `NFR-004`, `NFR-014`, `NFR-015`, `NFR-022`; `ADR-004`, `ADR-010`.
- **Workspaces / Screens:** `SCR-STU-01`–`03`, `SCR-UNI-03`.
- **Exit Criteria:** `TC-DOM-10`, `19`, `20` green; checkout/booking API returns `403/422` without valid recorded authorisation; `360px`/3G layout verified on Student onboarding screens.

### `EPIC-05` — Partner Laboratory Network & MLSCN Credential Gate
- **Phase:** Phase 3 (`MS-3`) · **Sizing:** `M`
- **Scope:** Global pool `partner_labs`, `lab_locations`, `provider_credentials`; separate independent provider records from Ally Care; private encrypted upload & malware scan of MLSCN facility/MLS licences + EQA/PT evidence; verifier sign-off; 60/30/7-day expiry alerts; automated operational readiness gate blocking assignment, publish, or MLS authorisation on expired/suspended credentials; explicit assignment to tenant programmes (primary vs. confirmatory).
- **Mapped `FR` / `NFR` / `ADR`:** `FR-020`–`FR-023`; `NFR-002`, `NFR-003`; `ADR-006`, `ADR-010`.
- **Workspaces / Screens:** `SCR-OPS-03`, `SCR-LAB-09`, `SCR-QA-04`.
- **Exit Criteria:** `TC-DOM-12`, `TC-SEC-02`, `08`, `09` green; UI distinguishes statutory MLSCN registration from ISO 15189 (`MLSCN-AS`).

### `EPIC-06` — Concurrency-Safe Scheduling & Attendance
- **Phase:** Phase 3 (`MS-3`) · **Sizing:** `L`
- **Scope:** `slot_templates`, `appointment_slots`, `appointments`; deterministic slot generation & blackout dates; capacity-shrink guard; PostgreSQL transaction `FOR UPDATE` locking + `CHECK (booked_count <= capacity)` invariant; atomic reschedule/cancel under `Africa/Lagos` cutoff rules; check-in attendance states (`attended`, `no_show` → non-punitive rebook prompt); optional waitlist (`Could` — `FR-028`).
- **Mapped `FR` / `NFR` / `ADR`:** `FR-024`–`FR-028`; `NFR-010`, `NFR-020`, `NFR-021`; `ADR-002`.
- **Workspaces / Screens:** `SCR-STU-06`, `SCR-LAB-02`, `SCR-LAB-09`, `SCR-OPS-05`.
- **Exit Criteria:** `TC-DOM-09` (50 concurrent workers, 3 slots → exact 3×`201`, 47×`409`), `TC-DOM-21`–`23` green.

### `EPIC-07` — Screening Orders, Pseudonymised Specimens & Chain of Custody
- **Phase:** Phase 3 (`MS-3`) · **Sizing:** `L`
- **Scope:** `screening_orders`, `specimens`, `chain_of_custody_events`, `screening_state_events`; full 9-stage state machine orchestration pinned to `programme_version_id`; check-in verification binding opaque non-PII `specimen_code`; structured specimen rejection reason codes + recollection trigger (policy-configurable no double-charge); append-only CoC handoff events (collection → primary lab → courier → confirmatory lab) with seal-integrity exception alerts.
- **Mapped `FR` / `NFR` / `ADR`:** `FR-029`–`FR-032`; `NFR-004`, `NFR-005`, `NFR-020`; `ADR-002`, `ADR-007`.
- **Workspaces / Screens:** `SCR-LAB-01`–`04`.
- **Exit Criteria:** `TC-DOM-02`, `11`, `17`, `18` green; zero PII substring in specimen ID; DB blocks `UPDATE`/`DELETE` on `chain_of_custody_events` and `screening_state_events`.

### `EPIC-08` — Results, Confirmatory Referral, Dual-Control & Corrections
- **Phase:** Phase 4 (`MS-4`) · **Sizing:** `XL`
- **Scope:** `results`, `result_versions`, `result_releases`; entry vs. authorisation separation; strict preliminary enum validation (rejects definitive/stigmatising labels); configurable dual-control MLS sign-off gated on unexpired practitioner credential; automatic linked confirmatory referral (`GC-MS`/`LC-MS/MS`); optional programme-flagged `MRO_CLINICAL_REVIEW` gate (`DEC-021`); confirmed-negative overrides pending presumptive without erasing history; append-only `v+1` amendment workflow; policy-scoped release (`student first`); plain-English `AC-PRESUMP-CARD` UI + zero automated adverse actions invariant.
- **Mapped `FR` / `NFR` / `ADR`:** `FR-033`–`FR-039`; `NFR-004`, `NFR-014`, `NFR-020`, `NFR-022`; `ADR-002`, `ADR-007`.
- **Workspaces / Screens:** `SCR-LAB-05`–`08`, `SCR-STU-07`–`08`, `SCR-QA-02`.
- **Exit Criteria:** `TC-DOM-01`–`08`, `16`, `TC-ACC-10` green; zero disciplinary hooks verified in code & event bus (`WNT-001`).

### `EPIC-09` — Fee Schedules, Hosted PSP, Double-Entry Ledger & Reconciliation
- **Phase:** Phase 5 (`MS-5`) · **Sizing:** `XL`
- **Scope:** `chart_of_accounts`, `fee_schedules`, `invoices`, `payment_transactions`, `webhook_events`, `ledger_journals`, `ledger_entries`, `refund_requests`, `settlement_batches`, `reconciliation_exceptions`; versioned effective-dated kobo fee schedules validating `10,000 bps` and rejecting outcome-linked fields or hardcoded `₦30,000`/`30/70`; waivers/exemptions; idempotent hosted PSP checkout (zero PAN/CVV/PIN); HMAC webhook verification + replay protection + S2S status fallback; balanced immutable double-entry postings (`SUM(debits) == SUM(credits)`); maker/checker partial/full refunds with proportional split reversals; 3-way settlement reconciliation queue.
- **Mapped `FR` / `NFR` / `ADR`:** `FR-040`–`FR-044`; `NFR-002`, `NFR-003`, `NFR-011`, `NFR-017`, `NFR-019`, `NFR-021`; `ADR-008`, `ADR-009`.
- **Workspaces / Screens:** `SCR-STU-04`–`05`, `SCR-UNI-05`, `SCR-OPS-06`.
- **Exit Criteria:** `TC-FIN-01`–`12` green (`0 kobo` variance on odd-kobo splits & 5× replay); static CI confirms zero hardcoded AE-FUNAI defaults (`DEC-004`).

### `EPIC-10` — Communications, 5 Dashboards, `k`-Suppression, Support, CAPA & Break-Glass
- **Phase:** Phase 6 (`MS-6` / Gate A) · **Sizing:** `XL`
- **Scope:** `notification_templates`, `notification_deliveries`, `async_exports`, `support_tickets`, `quality_incidents_capas`, `break_glass_requests`; privacy-safe email/SMS/in-app template engine + retries/DLQ (`SCR-OPS-09`); optional announcements (`Could` — `FR-047`); 5 workspace bootstrap read models + Redis tenant-scoped cache + `last_updated_at` freshness; server-side `k`-suppression + complementary suppression on UI & exports (`DEC-020`); MFA + purpose-gated `SCR-UNI-06`; re-authorised async CSV/PDF exports; SLA support & confidential appeals; CAPA workflow; Break-Glass emergency access with distinct approver, TTL, alerts & mandatory review; public landing & legal notices (`SCR-PUB-01, 06`); retention/DSR tracking UI (`SCR-QA-07`).
- **Mapped `FR` / `NFR` / `ADR`:** `FR-045`–`FR-055`; `NFR-001`, `NFR-004`, `NFR-009`, `NFR-012`, `NFR-014`, `NFR-015`, `NFR-022`; `ADR-004`, `ADR-005`, `ADR-007`, `ADR-010`, `ADR-011`.
- **Workspaces / Screens:** All remaining screens across all 5 workspaces (completes 50/50 inventory).
- **Exit Criteria:** **Gate A Achieved** — Full `TC-DOM-01`–`25`, `TC-FIN-01`–`12`, `TC-SEC-01`–`22`, `TC-ACC-01`–`02` green on Staging with 100% synthetic data.

### `EPIC-11` — Production Adapters, Resilience, Load Testing, Pen-Test & Gate B Launch
- **Phase:** Phases 7–8 (`MS-7`, `MS-8` / Gate B) · **Sizing:** `L`
- **Scope:** Wire approved primary/backup PSP adapter (`DEC-014`), Nigerian DND SMS & email aggregator (`DEC-023`), webhook secret rotation, circuit breakers, strict feature flags (`NDLEA`/`FME`/`SIS`/`TISHIP` = `false`); execute `k6` load profile (`TC-PERF-01`–`07`) at `500` sessions / `100` RPS / `200` burst / `10,000` cohort scale; independent pen-test (`DEC-024`) + remediation re-test; manual NVDA + TalkBack Android audit (`TC-ACC-03`–`10`); provision production cloud (`DEC-017`) + encrypted PITR backups + live isolated restore drill; monitoring/alerts/on-call + `< 15 min` rollback test; live PSP NGN 100 internal cutover check; collect all Gate B non-engineering sign-offs (`DEC-001`, `016`–`022`).
- **Mapped `FR` / `NFR` / `ADR`:** `NFR-002`, `NFR-006`–`NFR-013`, `NFR-016`, `NFR-019`; `ADR-009`, `ADR-012`.
- **Exit Criteria:** **Gate B Achieved** — 100% checkboxes and 7 executive/adviser signatures completed in [`../10-quality-assurance/RELEASE_CHECKLIST.md`](../10-quality-assurance/RELEASE_CHECKLIST.md).
