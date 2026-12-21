# Ally Care — Product Success Metrics & Anti-Metrics

| Field | Value |
|---|---|
| **Document ID** | `PRD-008` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product Lead |
| **Source References** | `SRC-001` (Sections 3, 10–12, 15, 18) |
| **Dependencies** | [`PRODUCT_VISION.md`](PRODUCT_VISION.md), [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md), [`../10-quality-assurance/PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](../10-quality-assurance/PERFORMANCE_AND_LOAD_TEST_STRATEGY.md) |

> **Provisional Targets Notice:** Operational SLA figures marked **`PROPOSED — CALIBRATE IN PILOT`** are starting engineering/product planning targets, **not** contracted SLAs or achieved metrics. Final SLA values must be agreed per institution and partner laboratory contract (`SRC-001` §18).

---

## 1. Strict Anti-Metrics (Explicitly Forbidden KPIs)

Per `SRC-001` §3 (Rule 11 & Rule 8), the following metrics must **never** be used as product goals, dashboard scorecards, commercial benchmarks, partner rankings, or staff/team incentives:

| Forbidden Metric | Why It Is Explicitly Banned | Risk Prevented |
|---|---|---|
| **Positive Test Rate / Detection Rate** | Creates a perverse incentive to over-flag students, skew cutoffs, or celebrate adverse personal outcomes. | Conflict of interest, clinical distortion, stigma. |
| **Number of Presumptive Positives or Confirmed Positives** | Screening outcome volume is a neutral clinical fact, never a platform performance target. | Outcome-linked revenue/incentive bias (`SRC-001` §3). |
| **Revenue Per Positive Case / Confirmatory Upsell Conversion** | Financially rewarding positive screens violates ethical healthcare coordination principles. | Predatory referral pressure and loss of institutional trust. |
| **Number of Expulsions, Suspensions, or Admission Denials** | Ally Care explicitly forbids automated or incentivised adverse disciplinary decisions. | Harm to student welfare, unfair due process, legal liability. |
| **Fastest Time-to-Negative-Release Ignoring Dual Control** | Optimising raw speed at the expense of credentialed verification compromises clinical safety. | Misattributed or erroneous results. |
| **Student-Level Dashboard Drill-Down Frequency as "Engagement"** | High individual record browsing inside a University Dashboard signals privacy creep, not healthy adoption. | Unnecessary disclosure of sensitive personal data. |

---

## 2. North-Star Metric (`PROPOSED`)

**End-to-End Governed Screening Completion Rate**
- **Definition:** `(Eligible, authorised students whose screening order reaches an authorised, policy-released final state—including confirmatory completion where triggered—within contracted SLA) ÷ (Total eligible, authorised students with verified payment or approved waiver) × 100`.
- **Freshness / Window:** Calculated asynchronously per programme cohort (`last_updated_at` displayed); weekly and end-of-window rollups.
- **Outcome Neutrality Check:** Treats `negative`, `confirmed`, and properly closed `inconclusive/resolved` workflows equally.

---

## 3. Role-Specific Product KPIs

### 3.1 Student Portal (`STU`)
| KPI | Definition | Initial Pilot Target (`PROPOSED`) | Data Source |
|---|---|---|---|
| Registration-to-Booking Completion | % of cohort-matched students completing notice/authorisation, payment/waiver, and slot booking without ops intervention. | `>= 90%` | Onboarding + Scheduling read model |
| Checkout Success Rate | % of initiated PSP checkout sessions reaching verified paid status (excluding user abandonments). | `>= 95%` | Finance + PSP logs |
| Self-Service Reschedule Success | % of appointment changes completed by students without opening a support ticket. | `>= 85%` | Scheduling + Support |
| Student Clarity / Confidence Rating | Post-journey optional anonymous 1–5 rating on *"instructions & privacy felt clear and respectful"*. | `>= 4.2 / 5.0` | Optional non-clinical feedback form |
| Result-View Privacy Compliance | % of result notifications containing zero sensitive result values in SMS/email previews. | `100%` (hard gate) | Automated template & audit check |

### 3.2 Laboratory Portal (`LAB`)
| KPI | Definition | Initial Pilot Target (`PROPOSED`) | Data Source |
|---|---|---|---|
| Primary Screening Turnaround Time (TAT) | Median / p90 time from `specimen collected` to `laboratory-authorised preliminary result`. | Calibrate per lab contract (e.g., provisional p90 `<= 48 hrs`) | Screening + Results timestamps |
| Confirmatory Referral TAT | Median / p90 time from `referral created` to `confirmatory result authorised`. | Calibrate per reference lab contract (e.g., provisional p90 `<= 7 business days`) | Referral + Results timestamps |
| Rejected Specimen Rate | % of collected specimens rejected for quality/custody issues requiring recollection (tracked for **quality improvement**, never punished clinically). | `< 3%` (investigate spike `> 5%`) | Screening rejection codes |
| Dual-Control Compliance | % of programme-designated result authorisations completed by distinct entry vs. authorising credentialed users. | `100%` (server-enforced) | Results + Audit log |
| Result Correction Rate & Traceability | % of corrections preserving original version, reason, and authorising MLS user. | `100%` traceability (target rate `< 1%`) | Results amendment log |

### 3.3 University Dashboard (`UNI`)
| KPI | Definition | Initial Pilot Target (`PROPOSED`) | Data Source |
|---|---|---|---|
| Cohort Roster Import Success | % of bulk CSV/XLSX roster uploads processed with zero manual DB intervention. | `>= 95%` | Onboarding import logs |
| Aggregate Dashboard Adoption | Active weekly institutional programme leads using `SCR-UNI-01`–`05` during live screening windows. | `>= 80%` of assigned leads | Redacted route telemetry |
| Small-Group Suppression Enforcement | % of aggregate queries/exports correctly suppressing buckets below privacy floor `k`. | `100%` (hard gate) | Automated security test + runtime audit |
| Unauthorised Student-Level Attempt Rate | Count of denied attempts to open `SCR-UNI-06` without role/purpose (used to refine training & RBAC). | Tracked; `0` unauthorised successes | Security audit log |

### 3.4 Ally Care Operations Console (`OPS`)
| KPI | Definition | Initial Pilot Target (`PROPOSED`) | Data Source |
|---|---|---|---|
| Booking Fill Rate | % of published lab appointment slots booked during peak campus weeks (capacity efficiency). | `75% – 90%` (avoid >95% crunch) | Scheduling read model |
| Automated Payment Reconciliation Match | % of settled PSP transactions automatically matched to balanced ledger entries without manual edit. | `>= 99.5%` | Finance reconciliation worker |
| Stuck-Workflow Recovery SLA | % of flagged exception orders (e.g., pending webhook, stalled referral) resolved within 1 business day. | `>= 95%` | Exceptions queue |
| Support Ticket First-Response SLA | Median time to first human response on student/lab/university tickets (`urgent payment/check-in` vs `general`). | Urgent `< 2 hrs`; General `< 1 business day` | Support desk |
| Break-Glass Access Rate | Count of privileged internal clinical access requests (should be near-zero; every grant audited post-facto). | `0` routine; `100%` reviewed if used | Audit log |

### 3.5 Quality & Audit Workspace (`QA`)
| KPI | Definition | Initial Pilot Target (`PROPOSED`) | Data Source |
|---|---|---|---|
| Partner Credential Currency | % of active partner labs and authorising practitioners with non-expired verified credentials. | `100%` (gate blocks expired assignment) | Provider Network |
| CAPA Closure On-Time Rate | % of open quality/rejection/incident CAPAs closed within agreed due dates. | `>= 90%` | QA incident register |
| Audit-Event Completeness | % of sensitive mutations and record reads producing structured immutable audit rows with correlation IDs. | `100%` (hard gate) | Automated test + log integrity check |
| Security & Tenant-Isolation Incidents | Number of confirmed cross-tenant disclosures or unauthorised result accesses. | `0` (zero tolerance) | Security incident log |

---

## 4. Technical, Resilience & UX/Accessibility Metrics

| Category | Metric | Provisional Target (`SRC-001` §12 / `NFR`) | Measurement Method |
|---|---|---|---|
| **API Performance** | Sustained load (100 mixed req/s, 15 min) error rate & p95 latency | Error rate `< 1%`; p95 baseline reported & approved after load test (`NFR-007`) | Reproducible load-test report (k6/similar) |
| **Concurrency** | Simultaneous authenticated sessions | `500` stable sessions (`NFR-006`) | Load-test report |
| **Burst** | 2× sustained load for 60 seconds | Graceful queueing & recovery, zero crashes (`NFR-008`) | Load-test report |
| **Booking Integrity** | Overbookings during final-slot race test | `0` overbookings (`NFR-010`) | Automated concurrency test |
| **Payment Integrity** | Duplicate credits under webhook replay test | `0` duplicates (`NFR-011`) | Automated webhook replay test |
| **Accessibility** | WCAG 2.2 Level AA audit findings (Critical/Serious) | `0` critical/serious blockers (`NFR-014`) | axe-core + manual keyboard & screen-reader QA |
| **Mobile Usability** | Core Student Portal flow initial payload (compressed) on 3G/mid-range Android | Lightweight, responsive, no desktop-only tables (`NFR-015`) | Lighthouse / WebPageTest budget check |
| **Freshness Transparency** | Aggregate panels displaying `last_updated_at` & stale warnings | `100%` of async panels (`FR-048`) | UI QA & contract tests |

---

## 5. Measurement Guardrails

1. **Zero Sensitive Data in Product Analytics:** Browser analytics/telemetry (if enabled) must never capture student names, matric numbers, emails, phone numbers, URL tokens, or screening outcomes (`SRC-001` §14).
2. **Denominators & Time Windows Displayed:** Every KPI chart/card rendered inside Ally Care must expose its definition, denominator, time window, and `last_updated_at` timestamp (`SRC-001` §15).
3. **Synthetic Banner Separation:** Pilot readiness demos run on synthetic data visibly tagged `SYNTHETIC`; test metrics never mix into live operational reporting.
