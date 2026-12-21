# Ally Care — Master Acceptance Criteria

| Field | Value |
|---|---|
| **Document ID** | `QA-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product & QA Leads |
| **Source References** | `SRC-001` (Sections 2–16, 18), `SRC-002` |
| **Dependencies** | [`../00-foundation/PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`../04-user-experience/USER_STORIES.md`](../04-user-experience/USER_STORIES.md), [`../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md`](../05-brand-and-design/ACCESSIBILITY_GUIDELINES.md) |

> **Purpose:** Consolidates the binary (`PASS` / `FAIL`) **master acceptance criteria** governing Ally Care across every non-negotiable business/clinical rule, workspace, domain module, API contract, audit, finance, accessibility, and privacy boundary. Individual executable test steps live in [`TEST_CASE_CATALOG.md`](TEST_CASE_CATALOG.md), [`SECURITY_TEST_CASES.md`](SECURITY_TEST_CASES.md), [`ACCESSIBILITY_TESTING.md`](ACCESSIBILITY_TESTING.md), and [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](PERFORMANCE_AND_LOAD_TEST_STRATEGY.md).

---

## 1. Non-Negotiable Clinical & Business Rule Criteria (`SRC-001` §3 — All 15 Rules)

Every single criterion below is a **mandatory release blocker (`P0`/`P1`)**.

| Rule # | Non-Negotiable Rule | Binary Acceptance Criterion (`PASS` Condition) | Verification Ref |
|---:|---|---|---|
| **1** | Ally Care does not own or operate laboratories at launch | Provider entities (`M05`) are architecturally distinct independent legal entities linked to programmes by explicit assignment; zero Ally Care-owned lab flags or internal testing workflows enabled; public/UI copy explicitly states *"Independent Partner Laboratories"*. | `FR-020`, `SCR-PUB-01`, Manual Copy Review |
| **2** | Ally Care does not collect or process specimens | Zero Ally Care internal Ops roles possess specimen check-in, collection, or custody-entry permissions; specimen actions execute exclusively under verified Partner Lab roles. | `FR-030`, `FR-031`, `TC-SEC-07` |
| **3** | Ally Care does not perform laboratory tests | Only Partner Lab technician roles assigned to an active order's programme/service scope can enter draft assay data; Ops/Uni roles receive HTTP `403`. | `FR-023`, `FR-034`, `TC-SEC-02` |
| **4** | Ally Care does not independently interpret, validate, or authorise results | Result authorisation endpoints reject internal Ally Care Ops, QA, Uni Admin, and Student tokens (`HTTP 403`) regardless of Break-Glass status. | `FR-036`, `TC-DOM-06`, `TC-SEC-07` |
| **5** | Partner labs & authorised practitioners retain testing, validation, correction & release responsibility | Every authorised result and correction records an independent partner lab ID and active credentialed MLS practitioner ID whose credential expiry is valid at sign-off time; expired credential blocks authorisation. | `FR-022`, `FR-036`, `TC-DOM-06`, `TC-DOM-12` |
| **6** | Preliminary immunoassay positive is **presumptive**, not definitive diagnosis | Preliminary method enums permit strictly `negative`, `presumptive_positive`, `invalid`, `inconclusive`; API rejects `confirmed_positive`/`addicted`/`positive_final` on preliminary assays; UI always pairs `Presumptive Positive` with plain-English non-diagnostic disclaimer. | `FR-035`, `TC-DOM-04`, `TC-ACC-10` |
| **7** | Confirmatory testing pathway supported (e.g., GC-MS / LC-MS/MS) | Drug-screening programme cannot publish without a configured confirmatory pathway and eligible referral lab; authorising `presumptive_positive` auto-routes to `confirmatory_required` linked to `parent_result_id`; confirmed negative resolves pending state without erasing history. | `FR-012`, `FR-033`, `FR-037`, `TC-DOM-04`, `TC-DOM-18` |
| **8** | Zero automatic expulsion, admission denial, disciplinary action, or adverse decision | Codebase, domain events, outbox topics, webhooks, and API schemas contain **zero** expulsion/admission-block/clearance-revoke hooks; automated tests assert zero outbound adverse events across every result enum. | `FR-039`, `NFR-022`, `TC-DOM-05` |
| **9** | University dashboards default to aggregate reporting with small-group suppression | `SCR-UNI-01` & `SCR-UNI-04` expose aggregate counts/percentages only; buckets `< k` (configurable per tenant, never below platform floor without security approval) are suppressed server-side **and** guarded against complementary inference in both UI charts and async CSV/PDF exports. | `FR-049`, `TC-DOM-14`, `TC-SEC-04` |
| **10** | Student-level access requires specific authorised role, documented purpose & audit trail | General `university_admin` / `bursar` receive HTTP `403` on `SCR-UNI-06`; authorised clinical/counselling role must hold active MFA, submit mandatory purpose-of-access, receives short expiring view, and triggers an append-only audit row on every single record viewed. | `FR-050`, `TC-SEC-04`, `TC-SEC-06` |
| **11** | No revenue, fee, incentive, or performance metric depends on test outcomes | Fee-schedule schema rejects any outcome-linked condition/key; multi-party splits sum strictly to `10,000 bps` invariant of outcome; no hardcoded AE-FUNAI `₦30,000` or `30/70` defaults exist; dashboards/QA reports contain zero positive-rate KPIs. | `FR-040`, `WNT-002`, `WNT-003`, `TC-FIN-09`, `TC-FIN-10` |
| **12** | Every sensitive record access is authorised & audited | Server-side middleware enforces RBAC/ABAC + tenant scope on every route, job, and export; append-only audit store records actor, tenant, role, action, resource ref, UTC timestamp, `correlation_id`, and reason (zero raw result values/secrets); DB app role cannot `UPDATE`/`DELETE` audit rows. | `FR-052`, `NFR-005`, `TC-SEC-06`, `TC-SEC-14` |
| **13** | Result corrections preserve original version, reason, timestamp & authorising professional | DB rejects `UPDATE`/`DELETE` on authorised result payloads; amendment creates immutable `v(N+1)` linking to `v(N)` with mandatory structured reason code, authorising MLS ID, and UTC timestamp; *Amended* badge renders alongside viewable version history for authorised roles. | `FR-038`, `TC-DOM-07` |
| **14** | Critical business rules & state transitions enforced server-side | Full 9-stage lifecycle, eligibility, consent, payment verification, slot capacity, dual-control, suppression, and fee calculation execute and reject invalid inputs directly via API/domain services — independent of UI. | `NFR-020`, `TC-DOM-01`–`25`, `TC-FIN-01`–`12` |
| **15** | Legal, clinical & privacy review required before live processing; zero gov claims | Production pilot Gate B stays `BLOCKED` until qualified Nigerian legal/NDPA DPIA, MLSCN partner checks, and clinical SOP sign-offs exist; zero UI/API/docs claim NDLEA or Federal Ministry of Education partnership, endorsement, or portal integration (`WNT-004`). | `NFR-004`, `WNT-004`, [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md) |

---

## 2. Workspace-Level Acceptance Criteria (All 5 Workspaces)

| # | Workspace | Canonical Route Base | Acceptance Criteria |
|---|---|---|---|
| **1** | **Student Portal** | `/student/*` (`SCR-STU-01..10`) | Scoped strictly to authenticated student's own records (`HTTP 403` on peer ID tampering); mobile-first 360px/3G clean with no horizontal overflow; plain-English timeline, consent before pay/book, hosted PSP checkout only, appointment pass free of PII in URL, presumptive disclaimer banner, privacy-safe receipts & notifications, self-service appeal/support intake. |
| **2** | **Laboratory Portal** | `/lab/*` (`SCR-LAB-01..09`) | Assigned institutions/programmes/service scopes only; MFA enforced on MLS/authorisers; pseudonymised non-PII specimen IDs; chain-of-custody append-only logging; draft entry separated from MLS authorisation (dual-control enforced); confirmatory referral handoff & GC-MS/LC-MS/MS entry; immutable amendment workflow; credential-expiry warning banner & blocking gate. |
| **3** | **University Dashboard** | `/institution/*` (`SCR-UNI-01..08`) | Tenant-scoped strictly; executive overview defaults to aggregate metrics with denominators, time windows, and `last_updated_at`; small-group suppression (`<k`) identical on screen and in async exports; CSV/XLSX dry-run import with formula sanitisation; programme approval lock; outcome-neutral bursary summary; `SCR-UNI-06` locked behind specialised role + MFA + purpose + audit. |
| **4** | **Ally Care Operations Console** | `/ops/*` (`SCR-OPS-01..10`) | **Zero blanket clinical-record access** (raw result payloads stripped from Ops read models); tenant/lab/programme onboarding gates enforced; configurable kobo fee schedules & balanced ledger viewer (no edit/delete); reconciliation exception queue & dual-control Maker/Checker refunds; stuck-workflow/DLQ monitors; Break-Glass request requires distinct approver, TTL expiry, and QA alert; feature flags default unapproved integrations to `false`. |
| **5** | **Quality & Audit Workspace** | `/qa/*` (`SCR-QA-01..07`) | Read/oversight access constrained to QA/compliance remit (cannot mutate clinical results or ledger entries); private expiring signed links for lab credential evidence; outcome-neutral QC/EQA/TAT & rejection metrics; CAPA lifecycle requires closure evidence; immutable audit explorer searchable by `correlation_id` (zero raw secrets/result values); async watermarked compliance exports. |

---

## 3. Domain Module Acceptance Criteria (All 12 Modules)

| Module | Code | Key Milestone Acceptance Criteria |
|---|---|---|
| **Identity & Membership** | `M01` | Argon2id/bcrypt >= 12 hashing; short-lived access + rotating refresh tokens (reuse revokes family); mandatory MFA for privileged roles; server-verified tenant/role context switch clearing client cache; uniform non-enumerating password reset; instant session kill on suspension. |
| **Tenant & Institution** | `M02` | Immutable `tenant_id`; RLS isolation on all tenant tables + pool reset; hierarchy CRUD without hard deletes when referenced; suppression floor `k` clamped safely; self-granting elevated roles blocked. |
| **Programme Management** | `M03` | Versioned extensible schema (`drug_screening` launch; future wellness/infectious/occupational ready); `drafted → institution_approval → approved_published → paused/closed` immutable snapshot on publish; cannot publish without confirmatory pathway + verified lab + notice + fee schedule. |
| **Student Onboarding** | `M04` | Bulk CSV/XLSX dry-run validation + malware scan + CSV formula neutralisation; cohort matching with non-revealing mismatch queue; server-side eligibility gating; versioned notice & consent capture preceding payment/booking. |
| **Provider Network** | `M05` | Independent lab corporate entity separate from Ally Care; private encrypted credential storage (zero public URLs) + malware scan; expiry alerts (`60/30/7d` configurable); hard runtime gate blocking assignment/authorisation when mandatory credential is expired/suspended. |
| **Scheduling** | `M06` | Deterministic slot templates + blackout safety (cannot silently reduce cap below `booked_count`); atomic DB-level booking lock (`0` overbooking under race); atomic reschedule within cutoff; attendance states (`attended`/`no_show`) without punitive penalties. |
| **Screening Coordination** | `M07` | Single `ScreeningOrder` pinned to `programme_version_id`; pseudonymised non-PII specimen ID unique DB-wide; structured rejection codes trigger private recollection flow; append-only chain-of-custody logs; automatic confirmatory referral creation on `presumptive_positive`. |
| **Results** | `M08` | Strict preliminary enum; separation of entry vs. MLS authorisation (+ configurable dual-control); confirmatory linked via `parent_result_id`; immutable versioned amendments preserving `v1`; policy-scoped release; zero automated adverse-action hooks. |
| **Finance** | `M09` | Integer kobo arithmetic; configurable effective-dated fee schedules (no hardcoded `₦30,000` or `30/70`, no outcome links, `10,000 bps` split check); server-side invoices + idempotency keys; zero PAN/CVV; HMAC webhook / S2S verification (redirect never proves payment); replay-safe immutable balanced double-entry ledger (`Debits == Credits`); reconciliation discrepancies + dual-control proportional refunds. |
| **Communications** | `M10` | Privacy-safe versioned templates (zero result value/analyte/auth token in SMS/email/push); delivery status + bounded retries with exponential backoff/jitter + Ops DLQ visibility; mandatory legal/security alerts non-opt-outable. |
| **Dashboards & Reports** | `M11` | Typed workspace bootstrap read models; cursor pagination with strict max page size; `last_updated_at` freshness metadata; complete loading/empty/error/retry/denied UI states; small-group suppression (`<k`) + complementary protection; async permission-rechecked watermarked exports with short-lived signed URLs. |
| **Quality, Support & Audit** | `M12` | Tamper-evident append-only audit log with UTC ISO-8601 + `correlation_id`; tenant-scoped SLA support & student result appeal intake (redacted from general helpdesk); incident/CAPA register requiring closure evidence; Break-Glass dual-approved TTL workflow with immediate QA alert. |

---

## 4. Cross-Cutting Engineering Acceptance Criteria

### 4.1 API Standards & Security Hygiene
- Versioned REST API (`/api/v1/...`) matching published OpenAPI 3.1 contract with automated CI drift checks (`NFR-018`).
- Standardised error envelope containing opaque `error_code`, human-safe `message`, and `correlation_id` — **never** stack traces, SQL fragments, or tenant/user existence leaks.
- Strict input validation rejecting unknown properties (mass-assignment protection), raw card fields (`pan`, `cvv`, `card_number`), oversized payloads, and invalid enums.
- Security headers enforced on all responses: HTTPS/HSTS, strict CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` (or `strict-origin-when-cross-origin`), `frame-ancestors 'none'`.
- Rate limiting enabled on public auth, invite verification, OTP, booking, and webhook endpoints.

### 4.2 Auditability, Observability & Privacy
- Single `correlation_id` propagates across API request → DB transaction → outbox event → async worker → outbound webhook/notification log (`NFR-005`).
- Structured JSON logs pass automated redaction checks proving passwords, tokens, session cookies, emails, phone numbers, matric numbers, and clinical result values are never logged (`NFR-004`, `NFR-016`).
- Zero sensitive IDs, auth tokens, or clinical result statuses in URL query strings, path slugs, browser `<title>` tags, or analytics events.
- Health endpoints separate `/health/live` (process up) from `/health/ready` (DB/Redis reachable without leaking credentials).

### 4.3 Accessibility & Nigerian Mobile Usability
- Zero critical/serious `axe-core` / Lighthouse violations across all 50 screens (`NFR-014`).
- `#54C1C9` and `#7A6FB8` **never** appear as normal body text/links on `#FFFFFF` or `#F4F7FB`; approved accessible tokens (`#1D6F77`, `#5E5399`) used instead (`DEC-008`).
- Full keyboard navigation, visible `≥3:1` focus rings, `scroll-padding` protecting focus against fixed headers/bottom nav (SC 2.4.11), paste-friendly login/OTP forms (SC 3.3.8), `44–48px` mobile touch targets, `320px/400%` reflow, and `prefers-reduced-motion` honoured.
- Student Portal core flows complete cleanly on `360px` viewport under throttled 3G/mid-tier Android CPU profile with graceful retry banners (`NFR-015`).
- All dates/times stored strictly in UTC ISO-8601 and displayed accurately in `Africa/Lagos` (`WAT`, `UTC+1`); currency formatted cleanly in `NGN` (`₦`) from integer kobo (`NFR-021`).

### 4.4 Milestone Sign-Off Record Matrix

| Milestone | Scope Gate | Required Sign-Offs |
|---|---|---|
| **M1 — Foundation Ready** | `M01`, `M02`, `M12` audit skeleton | Tech Lead + Security Reviewer |
| **M2 — Onboarding & Partner Ready** | `M03`, `M04`, `M05` | Product Lead + QA Lead + Tech Lead |
| **M3 — Financial Core Ready** | `M09` (sandbox + balanced ledger) | Finance Owner + Tech Lead + QA Lead |
| **M4 — Clinical Workflow Ready** | `M06`, `M07`, `M08`, `M10` | Tech Lead + QA Lead + Clinical Adviser (workflow review) |
| **M5 — MVP Staging Complete (Gate A)** | All 5 workspaces + `M11` + `TC-ACC` + smoke load | Product Lead + UX Lead + QA Lead + Tech Lead |
| **M6 — Production Pilot Ready (Gate B)** | Full [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md) | Founder + Tech Lead + Legal/NDPA + Clinical Governance + Pilot Institution |
