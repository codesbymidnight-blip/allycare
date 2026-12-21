# Ally Care — Quality Assurance Strategy

| Field | Value |
|---|---|
| **Document ID** | `QA-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Engineering & QA Lead |
| **Source References** | `SRC-001` (Sections 1, 3, 8–12, 14–18), `SRC-002` |
| **Dependencies** | [`../00-foundation/PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`../03-product/PRODUCT_SUCCESS_METRICS.md`](../03-product/PRODUCT_SUCCESS_METRICS.md), [`TEST_STRATEGY.md`](TEST_STRATEGY.md), [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md) |

> **Governance Note:** This document defines Ally Care's pre-development quality assurance philosophy, gates, and operating model (**`PROPOSED`** pending Founder and Tech Lead approval). It is an engineering specification — **not** clinical laboratory accreditation, ISO 15189 certification, NDPC compliance sign-off, or legal advice.

---

## 1. Purpose & Scope

Ally Care coordinates sensitive campus healthcare workflows across Nigerian tertiary institutions, students, and independent partner laboratories (`SRC-001` §2–3). A defect in Ally Care is not merely an inconvenience — it can expose sensitive health screening records across institutions, misrepresent a preliminary immunoassay result as a definitive diagnosis, overbook physical laboratories, corrupt multi-party financial settlements, or trigger unjust student harm.

This QA Strategy governs quality across all **5 workspaces** (`Student Portal`, `Laboratory Portal`, `University Dashboard`, `Ally Care Operations Console`, `Quality & Audit Workspace`), all **12 domain modules** (`M01`–`M12`), background workers, external integration adapters (PSP, SMS, email), reporting/exports, and operational readiness procedures.

---

## 2. Core Quality Philosophy (`VERIFIED` Principles + `PROPOSED` Execution)

1. **Invariant-First & UI-Independent Verification (`SRC-001` Rule 14, `NFR-020`):** Clinical safety boundaries, tenant isolation, RBAC/ABAC authorisation, double-entry ledger balance, small-group suppression, and the 9-stage screening state machine are verified **directly at the domain, database, and API layers** — independent of any browser or frontend control. UI hiding is never treated as a security or correctness boundary.
2. **Shift Left & Defect Prevention:** Ambiguous requirements, invalid state transitions, pricing edge cases, and privacy leaks are caught during PR design review, OpenAPI contract checks, and automated CI unit/integration runs before code reaches staging.
3. **Risk-Based Testing Prioritisation:** Testing effort scales proportionally with potential harm:
   - **Tier 1 (Zero-Tolerance):** Multi-tenant isolation, clinical result semantics (`presumptive` vs. `confirmatory`), zero automated adverse/disciplinary actions, immutable result corrections, credentialed MLS authorisation, double-entry ledger integrity, webhook replay idempotency, privacy-safe notifications, and synthetic-only non-prod data.
   - **Tier 2 (High Operational Impact):** Appointment booking concurrency (zero overbooking), consent/notice version gating, small-group suppression (`<k`), bulk CSV/XLSX roster import hygiene, and MFA/session revocation.
   - **Tier 3 (Usability & Resilience):** WCAG 2.2 AA accessibility, mobile 360px/3G resilience, async exports, DLQ retries, and non-clinical UX polish.
4. **Evidence Over Assumption:** Claims about security, performance capacity, accessibility, or disaster recovery require **timestamped, reproducible test artifacts** committed to release dossiers — never verbal assurance.
5. **Synthetic Data Only (`WNT-006`, `NFR-004`):** Production or real student health/screening data is **strictly prohibited** in development, QA, automated tests, staging environments, live sales demos, screenshots, and AI coding/review assistants. Every non-production environment displays the `SYNTHETIC DEMO DATA` banner and watermark (`NFR-022`).
6. **Outcome-Neutral Quality Culture (`SRC-001` Rule 11):** QA measures platform correctness, privacy integrity, turnaround accuracy, and defect escape rate — **never** positive/negative test-outcome counts or detection rates.

---

## 3. Quality Gates Across Phases 0–8 (`PROPOSED` Roadmap Alignment)

The roadmap spans pre-development establishment through pilot operation and multi-programme scaling. Advancement past any gate requires documented pass evidence from the named gate owner(s).

```mermaid
flowchart LR
    P0["Phase 0: Docs & Governance Baseline"] --> P1["Phase 1: Repo, CI & Architecture Skeleton"]
    P1 --> P2["Phase 2: Identity, Tenancy & Audit Core"]
    P2 --> P3["Phase 3: Programme, Onboarding & Consent"]
    P3 --> P4["Phase 4: Finance, Ledger & PSP Sandbox"]
    P4 --> P5["Phase 5: Scheduling, Screening & Results"]
    P5 --> P6["Phase 6: Dashboards, Exports & QA Workspace"]
    P6 --> P7["Phase 7: Hardening, Load, Pentest & Legal/Clinical Gate"]
    P7 --> P8["Phase 8: Controlled Pilot & Scale Readiness"]
```

| Phase | Scope | Mandatory Quality Gate Criteria | Primary Evidence | Approver |
|---|---|---|---|---|
| **Phase 0** | Pre-development establishment (current phase) | `DEC-001` naming risk acknowledged; all 15 non-negotiables embedded in PRD/UX/QA/Security docs; zero broken internal doc links; synthetic-only rule agreed. | Completed doc baseline & Founder review notes | Founder / Sponsor |
| **Phase 1** | Repository, modular monolith skeleton, CI/CD, OpenAPI scaffold | Architecture boundary lint passes (no circular cross-module DB writes); secrets scanning active; synthetic fixture generator runs cleanly; containerised PostgreSQL/Redis CI green. | CI pipeline URL, architecture lint log, SAST baseline | Tech Lead |
| **Phase 2** | `M01` Identity, `M02` Tenancy, `M12` Audit foundation | `TC-SEC-01`–`04`, `TC-SEC-10`–`12` pass (Argon2id/bcrypt, MFA enforced on privileged roles, RLS session reset verified, append-only audit DB role denies `UPDATE`/`DELETE`). | Integration/security test report, DB role privilege dump | Tech Lead / Security Reviewer |
| **Phase 3** | `M03` Programmes, `M04` Student Onboarding, `M05` Provider Network | Programme state machine rejects invalid transitions & missing confirmatory path; bulk CSV dry-run sanitises formula injection; consent version pinning verified; expired lab credential blocks assignment. | Domain & E2E report (`TC-DOM-09`, `10`, `12`, `13`, `14`) | Product Lead / QA Lead |
| **Phase 4** | `M09` Finance, double-entry ledger, PSP sandbox adapter | `TC-FIN-01`–`12` pass: zero hardcoded `₦30,000` / `30/70`; outcome-neutral fee schema; exact `10,000 bps` validation; forged HMAC rejected; 5× webhook replay posts 1 balanced journal; dual-control refund verified. | Finance invariant test report, reconciliation dry run | Finance Owner / Tech Lead |
| **Phase 5** | `M06` Scheduling, `M07` Screening Coordination, `M08` Results, `M10` Comms | Full 9-stage lifecycle (`TC-DOM-01`–`08`, `11`, `15`–`19`) passes; 50 concurrent bookings for 3 slots yields exact 3 wins (`FR-025`); zero automatic adverse action hooks; immutable result amendments preserve v1; SMS/email templates pass PHI-free scan. | Concurrency test log, domain report, template privacy scan | Tech Lead / Clinical Adviser |
| **Phase 6** | `M11` Dashboards, Async Exports, 5 complete workspaces | All 5 workspaces enforce distinct role/tenant boundaries; small-group suppression (`<k`) verified across UI + exports; `TC-ACC-01`–`10` WCAG 2.2 AA scan + manual NVDA/TalkBack keyboard pass complete. | Playwright E2E report, axe/Lighthouse + manual A11y log | UX Lead / QA Lead |
| **Phase 7** | Pre-pilot hardening (Gate B preparation) | All 7 provisional load scenarios (`TC-PERF-01`–`07`) executed with published report; external/independent pentest shows 0 open `P0/P1` findings; DR backup/restore drill completed; NDPA DPIA, MLSCN partner checks, and clinical SOP sign-offs recorded. | Load test report, pentest attestation, DR log, legal/clinical sign-off memo | Founder + Legal/NDPA + Clinical Governance |
| **Phase 8** | Controlled single-institution pilot & post-pilot scaling | Pilot institution written approval signed; live monitoring/alerting active; incident/on-call runbook rehearsed; zero `P0` defects in pilot window; SLAs recalibrated using real operational telemetry (no outcome metrics!). | Post-pilot readiness review, [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md) signed | Founder + Pilot Institution Lead |

---

## 4. Roles & Quality Ownership (Bootstrapped Team Model)

In a bootstrapped startup, quality cannot rely on a large standalone QA department. Responsibilities are explicitly distributed while preserving **independent verification** on high-risk changes:

| Role (May Be Multi-Hatted Early On) | Core QA Responsibilities | Cannot Self-Approve |
|---|---|---|
| **Founder / Product Lead** | Owns acceptance criteria sign-off, Gate A/B Go/No-Go decisions, outcome-neutral metric enforcement, and institutional stakeholder expectations. | Security pentest waiver or clinical SOP sign-off |
| **Tech Lead / Backend Engineer** | Writes unit, domain state-machine, DB/RLS integration, concurrency, and contract tests; enforces PR review and CI gates; maintains synthetic seeders. | Own high-risk PR affecting `M01`, `M08`, `M09`, or RLS without peer/security review |
| **Frontend / Design-System Engineer** | Implements Playwright critical journeys, responsive 360px/3G checks, `axe-core` automated scans, keyboard focus management, and brand contrast rules (`DEC-008`). | Visual/A11y sign-off on clinical status cards without manual audit |
| **Designated QA / Test Lead** *(part-time or shared pre-pilot)* | Curates `TEST_CASE_CATALOG.md`, runs exploratory & manual screen-reader/TalkBack testing, coordinates regression & load-test execution, tracks defect triage and release evidence packets. | Production waivers for `P0/P1` security or clinical defects |
| **Independent Security Tester / Pentester** *(pre-Gate B)* | Executes independent penetration test, IDOR/cross-tenant probing, webhook replay, and OWASP verification prior to live student data processing. | Remediation verification without re-test proof |
| **Qualified Legal / NDPA & Clinical Advisers** *(external pre-Gate B)* | Reviews privacy notices, consent/lawful basis, DPIA, retention, disclosure rules, confirmatory testing SOPs, result-release language, and dispute/appeal procedures. | N/A (external authority required for live launch) |

---

## 5. Defect Severity Taxonomy & Triage SLA

Every defect logged in the issue tracker must be assigned a severity label (`P0`–`P3`), affected workspace/module, reproducibility steps (using synthetic IDs only — never real student PII), and linked `FR`/`TC` reference.

| Severity | Label | Definition & Ally Care Examples | Triage / Fix Target (`PROPOSED`) | Release Impact |
|---|---|---|---|---|
| **`P0`** | **Critical / Blocker** | Cross-tenant data leak or IDOR; student accessing another student's result; unauthorised clinical result release; presumptive positive displayed as definitive diagnosis; automated expulsion/disciplinary action triggered; unbalanced ledger or duplicate settlement/credit; forged webhook accepted; raw PAN/CVV persisted; production/real health data discovered in non-prod/AI tool; unauthenticated bypass of MFA on privileged role. | Immediate stop-the-line containment (`< 1 hr`); hotfix / revert + root-cause post-mortem (`< 24 hrs`). | **Hard Release Blocker** (zero exceptions; halt pilot/rollout immediately if in prod). |
| **`P1`** | **High** | Appointment overbooking under contention; expired MLSCN/practitioner credential fails to block result release; dual-control bypass on result sign-off or refund above threshold; small-group suppression (`<k`) bypassed via filters/exports; PHI/result value leaked into SMS/email/URL/logs; core workflow completely blocked with no workaround (e.g., payments stuck pending permanently). | Triage `< 4 hrs`; fix before next deployment / pilot release (`<= 2 business days`). | **Release Blocker** unless formally risk-mitigated & temporary feature-flagged off with Founder + Security sign-off (never waived for live clinical/tenant leaks). |
| **`P2`** | **Medium** | Non-critical workflow bug with documented manual workaround; missing `last_updated_at` badge on secondary chart; WCAG 2.2 AA contrast or focus-order violation on secondary screen; CSV import error report poorly formatted; transient DLQ notification missing retry metadata; minor responsive clipping on uncommon viewport. | Triage `< 2 business days`; schedule in current or next sprint. | Allowed in Staging; **must have documented fix plan** before Production Pilot unless non-impacting UI polish. |
| **`P3`** | **Low / Cosmetic** | Minor typo in non-clinical helper copy; slight spacing inconsistency; non-blocking icon alignment; cosmetic tooltip lag. | Backlog triage weekly. | Does not block release. |

> **Clinical & Security Escalation Rule:** Any suspected `P0` involving health data exposure, cross-tenant leakage, or result misattribution automatically activates the incident playbook in [`../11-operations/INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md) (contain → preserve audit evidence → assess NDPA 72-hour breach reporting clock with counsel).

---

## 6. Universal Entry & Exit Criteria

### 6.1 Test Phase Entry Criteria
- Requirements (`FR-xxx`/`NFR-xxx`) and acceptance criteria are reviewed and unambiguous for the milestone under test.
- Target environment is deployed cleanly from immutable CI artifact with `SYNTHETIC DEMO DATA` banner verified active.
- Synthetic seed fixtures (multi-tenant orgs, partner labs, fee schedules, synthetic student cohorts) reset deterministically without residual state.
- Feature flags for unapproved external/government integrations default strictly to `false` (`NFR-019`).
- Mocking/sandbox credentials for PSP, SMS, email, and malware test scanner (`EICAR`) are active and isolated from live provider accounts.

### 6.2 Test Phase Exit Criteria
- **100% pass rate** on all automated Tier 1 invariants (`tenancy`, `RBAC`, `ledger balance`, `state machine`, `webhook idempotency`, `PHI-redaction scan`).
- **0 open `P0` defects** and **0 open `P1` defects** across automated and exploratory cycles.
- Code coverage meets floor targets defined in [`TEST_STRATEGY.md`](TEST_STRATEGY.md) (focus on branch coverage in clinical, auth, and financial modules rather than vanity totals).
- All failed/flaky tests triaged and resolved (no silent `skip` or `xfail` on Tier 1 invariants).
- Release evidence packet archived (test summary, coverage snapshot, `axe-core` report, OpenAPI contract validation, and — for Gate B — load test, pentest, DR, and external sign-offs).

---

## 7. Quality Metrics & Explicit Anti-Metrics

### 7.1 Tracked QA Metrics (`PROPOSED` Calibration)

| Metric | Definition | Initial Target (`PROPOSED`) | Cadence |
|---|---|---|---|
| **Tier 1 Invariant Pass Rate** | % of tenancy, RBAC, ledger, state-machine, idempotency, and PHI-log-redaction suites passing per CI run. | `100%` (strict PR/release gate) | Every PR & release |
| **Domain / Critical-Path Branch Coverage** | Automated branch coverage on `M01`, `M06`, `M07`, `M08`, `M09`, and suppression logic (`M11`). | `>= 90%` branch coverage (`PROPOSED`) | Every PR |
| **Requirement-to-Test Traceability** | % of `Must` `FR-xxx`/`NFR-xxx` linked to at least one executable `TC-xxx` specification. | `100%` before Gate B | Milestone close |
| **Defect Escape Rate** | Count of `P0`/`P1` defects discovered in staging/pilot after passing PR gates divided by total defects in cycle. | `0` `P0` escaped; `< 5%` `P1` | Monthly / Pilot review |
| **Flaky Test Rate** | % of CI test executions switching pass/fail on unchanged commit over trailing 14 days. | `< 1%` (quarantine non-Tier-1 flakes `<= 48 hrs`) | Weekly |
| **Mean Time to Detect / Contain `P0`/`P1`** | Elapsed time from alert/report to containment or verified fix PR. | Detect `< 15 min` (alerted invariants); Contain `< 1 hr` (`P0`) | Per incident |
| **A11y Automated Blocker Count** | Critical/serious `axe-core` violations across core routes & 50-screen sweep. | `0` critical/serious | Every UI PR / Release |

### 7.2 Strictly Forbidden QA Metrics (Anti-Metrics — `SRC-001` Rule 11)

Consistent with [`../03-product/PRODUCT_SUCCESS_METRICS.md`](../03-product/PRODUCT_SUCCESS_METRICS.md) §1, QA teams and dashboards **MUST NOT** track, target, benchmark, or optimise:
- **Positive test rate / presumptive-positive volume / confirmed-positive rate** (even in synthetic testing, never treat outcome ratios as a quality KPI).
- **Revenue per positive case or confirmatory referral volume**.
- **Number of student expulsions, suspensions, or admission denials**.
- **Fastest result release time achieved by bypassing dual control or MLS verification**.
- **Student-level lookup frequency inside the University Dashboard as an adoption score**.

---

## 8. Companion Quality Documents

- [`TEST_STRATEGY.md`](TEST_STRATEGY.md) — Testing pyramid, proposed tooling, environment matrix, synthetic fixtures, CI & flaky-test policy.
- [`ACCEPTANCE_CRITERIA.md`](ACCEPTANCE_CRITERIA.md) — Master milestone-level and cross-cutting acceptance criteria.
- [`TEST_CASE_CATALOG.md`](TEST_CASE_CATALOG.md) — `TC-DOM-01`–`25` and `TC-FIN-01`–`12` executable test specifications.
- [`SECURITY_TEST_CASES.md`](SECURITY_TEST_CASES.md) — `TC-SEC-01`–`22` multi-tenant, IDOR, OWASP, privacy, and upload test cases.
- [`ACCESSIBILITY_TESTING.md`](ACCESSIBILITY_TESTING.md) — WCAG 2.2 AA verification plan and `TC-ACC-01`–`10`.
- [`REGRESSION_TESTING.md`](REGRESSION_TESTING.md) — Risk-tiered regression suites, contract-drift, and expand/contract migration testing.
- [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](PERFORMANCE_AND_LOAD_TEST_STRATEGY.md) — Provisional load targets `TC-PERF-01`–`07`, methodology, and report template.
- [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md) — Operational Go/No-Go checklist for Staging and Production Pilot Gate B.
