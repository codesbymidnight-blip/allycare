# Ally Care — Development Task Breakdown

| Field | Value |
|---|---|
| **Document ID** | `RDM-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Technical & Delivery Leads |
| **Source References** | `SRC-001` (Sections 5–18), `SRC-002` |
| **Dependencies** | [`DEVELOPMENT_EPICS.md`](DEVELOPMENT_EPICS.md), [`../10-quality-assurance/TEST_CASE_CATALOG.md`](../10-quality-assurance/TEST_CASE_CATALOG.md), [`../10-quality-assurance/SECURITY_TEST_CASES.md`](../10-quality-assurance/SECURITY_TEST_CASES.md), [`../10-quality-assurance/ACCESSIBILITY_TESTING.md`](../10-quality-assurance/ACCESSIBILITY_TESTING.md), [`../10-quality-assurance/PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](../10-quality-assurance/PERFORMANCE_AND_LOAD_TEST_STRATEGY.md) |

> **Separation of Tracks:** Every phase explicitly distinguishes **`[ENG]` Engineering**, **`[DSN]` Design / UX**, **`[QA]` QA / Security**, and **`[LEG/CLN/OPS]` Legal, Clinical & Operations** tasks so non-engineering blockers never masquerade as software bugs. Tasks with `N/A — Manual` verification require signed evidence rather than automated unit tests.

---

## Phase 0 — Discovery, Governance & Approvals (`EPIC-00` / `MS-0`)

| Task ID | Track | Description | Owner Role | Dependencies | Deliverable | Verification Ref |
|---|---|---|---|---|---|---|
| `TASK-0.1` | `[LEG/CLN/OPS]` | Commission live CAC name check, Nigerian Trademarks Registry search (Classes 35, 36, 42, 44), and IP counsel memo on `ALLYCare` / BAS Group overlap. | Founder + IP Counsel | None | Written trademark/CAC clearance opinion (`DEC-001`) | Manual Review |
| `TASK-0.2` | `[LEG/CLN/OPS]` | Engage Nigerian privacy counsel / licensed DPCO for NDPA 2023 Controller/Processor split, DPIA plan, residency (`DEC-017`), consent/minor rules (`DEC-019`), and retention (`DEC-022`). | Founder + Legal/DPCO | None | Engagement letter + legal-review question packet | Manual Review |
| `TASK-0.3` | `[LEG/CLN/OPS]` | Engage independent medical/clinical & MLSCN adviser to scope screening panel, cutoffs, MRO gate, dual-control scope, and appeals SOP (`DEC-021`). | Founder + Clinical Adviser | None | Clinical governance review kickoff memo | Manual Review |
| `TASK-0.4` | `[LEG/CLN/OPS]` | Identify pilot institution lead & initiate approval/MSA/MOU discovery (`DEC-016`); begin candidate primary & confirmatory lab outreach. | Founder / Biz Ops | None | Target pilot institution dossier & shortlist | Manual Review |
| `TASK-0.5` | `[ENG]` | Review and decide `ADR-001`–`012`, tech stack (`DEC-013`), Drizzle vs Prisma ORM, PWA scope (`DEC-012`), and route/screen-ID reconciliation (`DEC-025`). | Founder + Tech Lead | None | Signed `DEC-007`, `012`, `013`, `025` updates | Manual Review |
| `TASK-0.6` | `[DSN]` | Review & approve `DEC-008` UI contrast tokens (`#1D6F77`, `#5E5399`), typography (`DEC-011`), and produce clean SVG vector masters (`DEC-009`) replacing JPEG-in-`.png` mockups. | Brand Designer + Founder | `TASK-0.1` (final mark) | Approved token sheet + master `.svg` / transparent PNG pack | `TC-ACC-02` |
| `TASK-0.7` | `[QA]` | Finalise synthetic-only seed dataset spec (`TEN-SYN-*`, `LAB-SYN-*`, `FEE-SYN-*`, `syn.student.*@example.invalid`) — zero real PII. | QA Lead + Product Lead | None | Synthetic fixture specification doc | `TC-DOM-15` |

---

## Phase 1 — Technical & Security Foundations (`EPIC-01`, `EPIC-02` / `MS-1`)

| Task ID | Track | Description | Owner Role | Dependencies | Deliverable | Verification Ref |
|---|---|---|---|---|---|---|
| `TASK-1.1` | `[ENG]` | Scaffold `pnpm` monorepo: `Next.js` web, `NestJS (Fastify)` API, BullMQ worker, shared OpenAPI 3.1 contract package, Docker local dev stack. | Tech Lead | `TASK-0.5` | Working repo + Docker Compose (PG16, Redis 7, MinIO/S3, ClamAV) | Manual Review |
| `TASK-1.2` | `[ENG]` | Configure GitHub Actions CI: `lint`, `typecheck`, module-boundary import lint, `gitleaks`, `Semgrep`, dep audit, OpenAPI drift check, Testcontainers runner. | Tech Lead | `TASK-1.1` | Green CI workflow gating `main` branch | `TC-SEC-22` |
| `TASK-1.3` | `[ENG]` | Implement PG16 migration baseline for `M01`/`M02`/`M12` core tables (`users`, `auth_sessions`, `tenant_memberships`, `tenants`, `tenant_configs`, `audit_events`, `outbox_events`), composite `(tenant_id, id)` FKs, `FORCE ROW LEVEL SECURITY`, append-only triggers. | Backend Lead | `TASK-1.1` | Versioned SQL migrations + pool-reset `SET LOCAL` wrapper | `TC-SEC-03`, `TC-SEC-14` |
| `TASK-1.4` | `[ENG]` | Build `M01` Auth: Argon2id hashing, rotating refresh tokens, logout/revoke-all, mandatory TOTP MFA + recovery codes, invite/reset anti-enumeration, brute-force lockout, multi-tenant context switch. | Backend Lead | `TASK-1.3` | `M01` module + `/api/v1/auth/*` endpoints | `TC-SEC-10`, `11`, `12` |
| `TASK-1.5` | `[ENG]` | Build deny-by-default RBAC+ABAC guard pipeline, CSRF/CORS/helmet/rate-limit middleware, Pino PHI-redacted logs, OpenTelemetry `correlation_id`, `/health/live` & `/health/ready`, feature-flag service (unapproved flags locked `false`). | Backend Lead | `TASK-1.4` | Global API security & observability layer | `TC-SEC-13`, `18`, `19`, `20`, `22` |
| `TASK-1.6` | `[ENG]` | Build `ObjectStoragePort` private S3 adapter + quarantine prefix + ClamAV `MalwareScannerPort` + short-lived signed URL helper. | Backend Engineer | `TASK-1.1` | File upload/scan/download service | `TC-SEC-08`, `09` |
| `TASK-1.7` | `[ENG]` | Implement `AC-SHELL-*` base workspace frames, `SYNTHETIC DEMO DATA` global bar (`NFR-022`), Design Tokens CSS variables (`DEC-008`), and Auth screens (`SCR-PUB-02`–`05`). | Frontend Engineer | `TASK-0.6`, `TASK-1.4` | Auth UI + 5 workspace navigation shells | `TC-DOM-15`, `TC-ACC-01`, `02`, `09` |
| `TASK-1.8` | `[ENG]` | Build tenant onboarding & internal roles/feature-flags screens (`SCR-OPS-02`, `SCR-OPS-10`) with suspension kill-switch. | Full-Stack Engineer | `TASK-1.4`, `TASK-1.7` | Working `M02` Ops tenant admin slice | `TC-DOM-24` |
| `TASK-1.9` | `[QA]` | Build reusable automated RLS isolation, unguarded-route scanner, and auth negative test harness in CI. | QA Engineer | `TASK-1.4`, `TASK-1.5` | Automated Phase 1 security suite | `TC-SEC-01`, `03`, `10`–`14`, `22` |

---

## Phase 2 — Institution & Student Onboarding (`EPIC-03`, `EPIC-04` / `MS-2`)

| Task ID | Track | Description | Owner Role | Dependencies | Deliverable | Verification Ref |
|---|---|---|---|---|---|---|
| `TASK-2.1` | `[ENG]` | Implement `institution_org_units`, `programmes`, `programme_versions`, `programme_lab_assignments` tables, lifecycle state machine, confirmatory-pathway publish rule, immutable snapshots (`M03`). | Backend Engineer | `TASK-1.3` | `M03` service + API endpoints | `TC-DOM-02`, `TC-DOM-13` |
| `TASK-2.2` | `[ENG]` | Build `import_batches` & `students` bulk CSV/XLSX dry-run parser with formula-injection neutralisation, duplicate detection, error CSV export, atomic commit (`M04`). | Backend Engineer | `TASK-1.6`, `TASK-2.1` | Safe cohort import service + API | `TC-DOM-19` |
| `TASK-2.3` | `[ENG]` | Build student claim/matching (anti-enumeration), eligibility evaluation + human override audit, `privacy_notices` & append-only `student_authorisations` gate (`FR-018`). | Backend Engineer | `TASK-2.2` | Student onboarding & consent gate API | `TC-DOM-10`, `TC-DOM-20` |
| `TASK-2.4` | `[DSN]` | Finalise plain-English onboarding, consent-explainer, prep-checklist, and empty/error UX copy for `SCR-STU-01`–`03` (tagged `DRAFT` pending `DEC-019`). | Product Designer | `TASK-0.6` | Approved Figma specs & microcopy table | `TC-ACC-10` |
| `TASK-2.5` | `[ENG]` | Build UI screens: `SCR-UNI-02`, `SCR-UNI-03`, `SCR-UNI-08`, `SCR-OPS-04`, and mobile-first `SCR-STU-01`–`03` (360px/3G optimised). | Frontend Engineer | `TASK-2.1`–`2.4` | Phase 2 full vertical-slice UI | `TC-DOM-10`, `13`, `19`, `20`, `TC-ACC-06` |
| `TASK-2.6` | `[LEG/CLN/OPS]` | Draft exact Privacy Notice, Informed Authorisation, Minor/Under-18 wording, and Institutional Programme Approval Checklist with counsel (`DEC-019`). | Legal/DPCO + Clinical Adviser | `TASK-0.2`, `TASK-0.3` | Redlined draft notice pack for `DEC-019` | Manual Review |

---

## Phase 3 — Provider Network, Scheduling & Specimen Workflow (`EPIC-05`, `EPIC-06`, `EPIC-07` / `MS-3`)

| Task ID | Track | Description | Owner Role | Dependencies | Deliverable | Verification Ref |
|---|---|---|---|---|---|---|
| `TASK-3.1` | `[ENG]` | Implement global pool `partner_labs`, `lab_locations`, `provider_credentials`, encrypted doc uploads, 60/30/7d expiry worker jobs, and operational readiness gate (`M05`). | Backend Engineer | `TASK-1.6`, `TASK-2.1` | `M05` service + `/api/v1/ops/labs*`, `/lab/credentials*` | `TC-DOM-12`, `TC-SEC-02`, `09` |
| `TASK-3.2` | `[ENG]` | Implement `slot_templates`, `appointment_slots`, `appointments`, `FOR UPDATE` reservation lock, `CHECK (booked_count <= capacity)`, capacity-shrink guard, WAT cutoff reschedule/cancel, attendance states (`M06`). | Backend Lead | `TASK-3.1` | Concurrency-safe `M06` service + APIs | `TC-DOM-09`, `21`, `22`, `23` |
| `TASK-3.3` | `[ENG]` | Implement `screening_orders`, `specimens`, `chain_of_custody_events`, `screening_state_events`, non-PII pseudonymised `specimen_code` generator, rejection reason codes + recollection trigger (`M07`). | Backend Lead | `TASK-2.3`, `TASK-3.2` | `M07` 9-stage orchestration + CoC append-only tables | `TC-DOM-02`, `11`, `17`, `18` |
| `TASK-3.4` | `[ENG]` | Build UI screens: `SCR-OPS-03`, `SCR-OPS-05`, `SCR-QA-04`, `SCR-STU-06`, `SCR-LAB-01`–`04`, `SCR-LAB-09` (distinct MLSCN vs ISO 15189 badges!). | Frontend Engineer | `TASK-3.1`–`3.3` | Phase 3 Lab, Student Booking & Ops screens | `TC-ACC-03`, `04`, `TC-DOM-12` |
| `TASK-3.5` | `[QA]` | Write & execute 50-worker concurrent booking race harness + fake-clock WAT↔UTC midnight cutoff & credential-expiry tests. | QA Engineer | `TASK-3.2`, `TASK-3.3` | Automated Phase 3 concurrency test report | `TC-DOM-09`, `12`, `21` |
| `TASK-3.6` | `[LEG/CLN/OPS]` | Conduct physical/documentary MLSCN verification audits on candidate primary + confirmatory partner labs; prepare independent lab agreements (`PROVIDER_VERIFICATION.md`). | Clinical/Ops Lead | `TASK-0.3`, `TASK-0.4` | Verified partner dossier packet (evidence ready for Gate B) | Manual Review |

---

## Phase 4 — Results, Confirmatory Pathway & Amendments (`EPIC-08` / `MS-4`)

| Task ID | Track | Description | Owner Role | Dependencies | Deliverable | Verification Ref |
|---|---|---|---|---|---|---|
| `TASK-4.1` | `[ENG]` | Implement `results`, `result_versions` (append-only DB triggers), `result_releases`, strict preliminary enum validator (rejects definitive/stigmatising strings) (`M08`). | Backend Lead | `TASK-3.3` | `M08` schema + result-entry service | `TC-DOM-03`, `07` |
| `TASK-4.2` | `[ENG]` | Implement MLS authorisation gate (distinct from entry when dual-control active; unexpired credential enforced), automatic confirmatory referral order routing (`GC-MS`/`LC-MS/MS`), optional flagged `MRO_CLINICAL_REVIEW` step, and confirmed-negative resolution preserving history. | Backend Lead | `TASK-4.1` | Authorisation & confirmatory routing engine | `TC-DOM-04`, `06`, `08` |
| `TASK-4.3` | `[ENG]` | Implement immutable `v+1` amendment/correction workflow with required reason code, release scoping (`student first`), zero-adverse-action event-bus assertion, and Ops clinical-read denial (`FR-055`). | Backend Lead | `TASK-4.2` | Corrections + release + boundary guardrails | `TC-DOM-05`, `07`, `16` |
| `TASK-4.4` | `[DSN]` | Review `AC-PRESUMP-CARD`, non-stigmatising terminology, counsel/appeal signposting, and `Amended Result` badge UX (`CLINICAL_GOVERNANCE_REQUIREMENTS.md` §6). | Brand/UX Designer + Clinical Adviser | `TASK-0.3` | Approved stigma-free clinical UI copy & component spec | `TC-ACC-10` |
| `TASK-4.5` | `[ENG]` | Build UI screens: `SCR-LAB-05`–`08`, `SCR-STU-07`–`08`, `SCR-QA-02`. | Frontend Engineer | `TASK-4.1`–`4.4` | Complete Results & Confirmatory UX | `TC-DOM-01`, `04`, `06`–`08`, `TC-ACC-04`, `10` |
| `TASK-4.6` | `[LEG/CLN/OPS]` | Formalise clinical governance decisions (`DEC-021`): panel/cutoffs, MRO mandatory vs optional, dual-control scope, split-sample/Bottle B appeal SOP. | Clinical Adviser + Legal | `TASK-0.3` | Signed Clinical Governance SOP package | Manual Review |

---

## Phase 5 — Finance, Payments & Double-Entry Ledger (`EPIC-09` / `MS-5`)

| Task ID | Track | Description | Owner Role | Dependencies | Deliverable | Verification Ref |
|---|---|---|---|---|---|---|
| `TASK-5.1` | `[ENG]` | Implement `chart_of_accounts`, `fee_schedules` (`10,000 bps` check, kobo integers, reject outcome-conditional keys, zero hardcoded `₦30,000`/`30/70`), `invoices`, waivers (`M09`). | Backend Lead | `TASK-2.1` | Configurable pricing & invoicing service | `TC-FIN-10`, `11` |
| `TASK-5.2` | `[ENG]` | Implement `PaymentProviderPort` + sandbox adapter, idempotent hosted checkout (zero PAN/CVV/PIN ingress), HMAC webhook verification + replay window + `webhook_events` dedup + S2S status fallback. | Backend Lead | `TASK-5.1` | Verified PSP webhook & checkout engine | `TC-FIN-02`–`05`, `12`, `TC-SEC-21` |
| `TASK-5.3` | `[ENG]` | Implement immutable balanced double-entry `ledger_journals` / `ledger_entries` (deferred zero-sum constraint trigger, no `UPDATE`/`DELETE`), maker/checker partial & full refunds with proportional split reversals. | Backend Lead | `TASK-5.2` | Audit-ready double-entry ledger & refund engine | `TC-FIN-01`, `06`–`08` |
| `TASK-5.4` | `[ENG]` | Implement 3-way settlement reconciliation parser & `reconciliation_exceptions` discrepancy queue + payout batch approval (`Checker != Maker`). | Backend Engineer | `TASK-5.3` | Settlement reconciliation workflow | `TC-FIN-09` |
| `TASK-5.5` | `[ENG]` | Build UI screens: `SCR-STU-04`–`05`, `SCR-UNI-05`, `SCR-OPS-06` + static CI scan asserting zero hardcoded AE-FUNAI defaults or card fields. | Frontend + QA Engineer | `TASK-5.1`–`5.4` | Phase 5 Finance UI + CI guard | `TC-FIN-01`–`12` |
| `TASK-5.6` | `[LEG/CLN/OPS]` | Confirm primary/backup PSP commercial & KYC terms (`DEC-014`), VAT/WHT multi-party tax treatment, and FCCPC student refund disclosure language. | Founder + Tax/Legal Adviser | `TASK-0.1`, `TASK-0.2` | PSP selection memo + tax/refund policy sign-off | Manual Review |

---

## Phase 6 — Comms, Dashboards, QA & Audit (`EPIC-10` / `MS-6` — Gate A)

| Task ID | Track | Description | Owner Role | Dependencies | Deliverable | Verification Ref |
|---|---|---|---|---|---|---|
| `TASK-6.1` | `[ENG]` | Implement `notification_templates` (privacy-safe — zero analytes/tokens!), `notification_deliveries`, bounded retries + jitter + DLQ, user prefs (`M10`). | Backend Engineer | `TASK-1.3`, `TASK-4.3` | Async notification engine + DLQ APIs | `TC-DOM-04`, `TC-SEC-19` |
| `TASK-6.2` | `[ENG]` | Implement 5 role-specific bootstrap read models, Redis tenant-scoped cache (`tenant:role:scope:filterHash`), `last_updated_at` freshness metadata, `k`-suppression + complementary suppression (`M11`). | Backend Lead | `TASK-4.3`, `TASK-5.3` | Typed dashboard APIs + suppression engine | `TC-DOM-14`, `TC-SEC-03`, `04` |
| `TASK-6.3` | `[ENG]` | Implement `SCR-UNI-06` purpose-gated student lookup (`MFA` + `X-Access-Purpose` + TTL + audit), async CSV/PDF exports with **re-auth at download** + `SYNTHETIC` watermark. | Backend Lead | `TASK-6.2`, `TASK-1.6` | Purpose-gated lookup + async export pipeline | `TC-SEC-04`, `06`, `08`, `TC-DOM-15` |
| `TASK-6.4` | `[ENG]` | Implement `support_tickets` (appeals isolated from general desk), `quality_incidents_capas` (verifier closure evidence), and `break_glass_requests` (distinct approver, TTL, alerts, review) (`M12`). | Backend Engineer | `TASK-1.3`, `TASK-1.4` | Support, CAPA & Break-Glass APIs | `TC-DOM-25`, `TC-SEC-05`–`07` |
| `TASK-6.5` | `[ENG]` | Build all remaining screens completing 50/50 inventory: `SCR-PUB-01, 06`, `SCR-STU-09..10`, `SCR-UNI-01, 04, 06..07`, `SCR-OPS-01, 07..09`, `SCR-QA-01, 03, 05..07`. | Frontend Engineer | `TASK-6.1`–`6.4` | Full 50-screen MVP on Synthetic Staging | `TC-ACC-01`–`02`, `07`, `08` |
| `TASK-6.6` | `[QA]` | Run full **Gate A** regression bundle (`TC-DOM-01`–`25`, `TC-FIN-01`–`12`, `TC-SEC-01`–`22`, `TC-ACC-01`–`02`, mobile `360px`/3G), verify `0` P0/P1 defects, archive evidence bundle. | QA Lead + Tech Lead | `TASK-6.5` | Signed Gate A Staging Release Evidence | Gate A Checklist |

---

## Phase 7 — Controlled Integrations & Hardening (`EPIC-11a` / `MS-7`)

| Task ID | Track | Description | Owner Role | Dependencies | Deliverable | Verification Ref |
|---|---|---|---|---|---|---|
| `TASK-7.1` | `[ENG]` | Implement live-capable PSP adapter (selected per `DEC-014`) + dual-key webhook secret rotation + sandbox chaos simulation (timeouts, 5xx, outages). | Backend Lead | `TASK-5.6`, `TASK-6.6` | Production-ready PSP adapter + circuit breaker | `TC-SEC-21`, `TC-PERF-06` |
| `TASK-7.2` | `[ENG]` | Implement Nigerian DND-compliant SMS & transactional email adapters (`DEC-023`) with bounce/DND webhook tracking and DLQ replay UI verification. | Backend Engineer | `TASK-6.1`, `TASK-6.6` | Live-ready comms adapters (staging mock sink only) | `TC-SEC-17`, `19` |
| `TASK-7.3` | `[ENG]` | Audit all feature flags (`NDLEA`, `FME`, `SIS`, `TISHIP`, `MRO_OPTIONAL`), confirm zero unapproved endpoints/mocks exist, and run full SSRF/rate-limit probes. | Backend Lead + QA | `TASK-7.1`, `TASK-7.2` | Feature-flag matrix & negative probe report | `TC-SEC-17`, `20`, `WNT-004` |
| `TASK-7.4` | `[LEG/CLN/OPS]` | Approve SMS/email vendor contracts, sender IDs (NCC/DND corporate route), and exact `k`-suppression floor (`DEC-020`). | Founder + Legal/DPCO | `TASK-0.2` | Approved comms vendor + `DEC-020` sign-off | Manual Review |

---

## Phase 8 — Pilot Readiness, Load, PenTest & Gate B (`EPIC-11b` / `MS-8`)

| Task ID | Track | Description | Owner Role | Dependencies | Deliverable | Verification Ref |
|---|---|---|---|---|---|---|
| `TASK-8.1` | `[QA]` | Seed `10,000` synthetic student records on prod-like staging and run reproducible `k6` scenarios (`TC-PERF-01`–`07`): `500` sessions, `100` RPS, `200` burst, slot contention, webhook replay, cross-tenant @ load. | QA/SRE + Tech Lead | `TASK-7.3` | Signed `k6` performance & invariant report | `TC-PERF-01`–`07` |
| `TASK-8.2` | `[QA]` | Execute independent 3rd-party penetration test (`DEC-024`) covering IDOR, RLS, MFA, Break-Glass, webhooks, OWASP Top 10, cloud/KMS config; remediate & re-test all Critical/High items. | External Pen-Tester + Tech Lead | `TASK-7.3` | Clean pen-test report (`0` Critical/High) + re-test proof | `TC-SEC-01`–`22` + Ext |
| `TASK-8.3` | `[QA]` | Complete manual accessibility audit (`NVDA` desktop + `TalkBack` mid-range Android, `200%`/`400%` reflow, keyboard-only booking & release, reduced motion). | QA / A11y Tester | `TASK-6.5` | Signed manual accessibility report | `TC-ACC-01`–`10` |
| `TASK-8.4` | `[ENG]` | Provision approved production cloud region (`DEC-017`), KMS encryption, private S3 ACLs, PITR backups, monitoring alerts (test-fired!), vault secrets, `< 15 min` rollback + kill-switches. | Tech Lead / SRE | `TASK-8.1`, `DEC-017` | Hardened prod infra + alert test log | `NFR-002`, `013`, `016` |
| `TASK-8.5` | `[QA]` | Execute live isolated **backup restore drill** confirming row counts, `0 kobo` ledger variance, audit integrity, file decryption, and restore time `<= RTO`. | Tech Lead + QA | `TASK-8.4` | Signed DR Restore Drill Report | `NFR-013` |
| `TASK-8.6` | `[ENG]` | Execute single controlled live PSP internal cutover dry-run (`NGN 100` or PSP minimum, refunded to `0` net variance) confirming live HMAC + ledger flow. | Finance Owner + Tech Lead | `TASK-8.4` | Reconciled live cutover proof | `TC-FIN-01`, `04` |
| `TASK-8.7` | `[LEG/CLN/OPS]` | Close **ALL Gate B non-engineering blockers**: `DEC-001` cleared entity/brand, signed DPAs (`DEC-018`), signed DPIA & DPO published (`DEC-019`), retention rules (`DEC-022`), clinical SOPs (`DEC-021`), MLSCN lab checks, pilot institution MSA (`DEC-016`), zero gov claims scrubbed. | Founder + Legal + Clinical + Pilot Lead | `TASK-0.1`–`0.4`, `2.6`, `3.6`, `4.6` | Signed Gate B Compliance & Go/No-Go Packet | Gate B Checklist |
