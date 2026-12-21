# AP Care — End-to-End Requirements Traceability Matrix

| Field | Value |
|---|---|
| **Document ID** | `GOV-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product, Architecture & QA Leads |
| **Source References** | `SRC-001` (Sections 1–18), `SRC-002` |
| **Dependencies** | [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`../04-user-experience/USER_STORIES.md`](../04-user-experience/USER_STORIES.md), [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md), [`../08-data-and-integrations/API_SPECIFICATION.md`](../08-data-and-integrations/API_SPECIFICATION.md), [`../08-data-and-integrations/DATABASE_DESIGN.md`](../08-data-and-integrations/DATABASE_DESIGN.md), [`../10-quality-assurance/TEST_CASE_CATALOG.md`](../10-quality-assurance/TEST_CASE_CATALOG.md), [`../13-delivery-roadmap/IMPLEMENTATION_MILESTONES.md`](../13-delivery-roadmap/IMPLEMENTATION_MILESTONES.md) |

> **Canonical Anchoring (`DEC-025`):** All `SCR-*` screen IDs in this matrix are anchored strictly to [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) (`DSN-006`: `/institution/*`, `/auth/sign-in`, canonical `SCR-STU-01..10`) to eliminate drift pending Phase 0 sweep of `USER_STORIES.md`. Every single **`FR-001`–`FR-055` (`55`)** and **`NFR-001`–`NFR-022` (`22`)** maps end-to-end across Module, Workspace, Story, Screen, API/Table, Test Case, and Phase/Milestone.

---

## 1. Functional Requirements Traceability (`FR-001` – `FR-055`)

| Req ID | Src Ref | Module | Workspace(s) | User Story (`US-*`) | Canonical Screen (`SCR-*`) | Primary API Endpoint / Table(s) | Test Case(s) (`TC-*`) | Milestone |
|---|---|---|---|---|---|---|---|---|
| `FR-001` | `SRC-001` §§7, 14 | `M01` | All / `PUB` | `US-STU-01`, `US-OPS-10` | `SCR-PUB-02` | `POST /auth/login`, `/refresh`, `/logout` · `users`, `auth_sessions` | `TC-SEC-11`, `12`, `TC-ACC-09` | `MS-1` |
| `FR-002` | `SRC-001` §14 | `M01` | `LAB`, `UNI`, `OPS`, `QA` | `US-LAB-01`, `US-UNI-06`, `US-OPS-09` | `SCR-PUB-04` | `POST /auth/mfa/enroll`, `/mfa/verify` · `users`, `auth_sessions` | `TC-SEC-10`, `TC-FIN-08` | `MS-1` |
| `FR-003` | `SRC-001` §§4, 6–7 | `M01` | Multi-role | `US-OPS-01`, `US-LAB-01` | `SCR-PUB-02`, Shell Header | `POST /auth/context-switch` · `tenant_memberships`, `auth_sessions` | `TC-SEC-03` | `MS-1` |
| `FR-004` | `SRC-001` §§3, 6, 16 | `M01` | All 5 | All | All 50 screens | Global RBAC/ABAC Guard · `tenant_memberships` | `TC-SEC-01`–`04`, `18` | `MS-1` |
| `FR-005` | `SRC-001` §§7, 14, 16 | `M01` | `PUB`, `OPS`, `UNI` | `US-OPS-02`, `US-UNI-08` | `SCR-PUB-03`, `05`, `SCR-OPS-10` | `POST /auth/invites/accept`, `/password-reset/*`, `/memberships/invite`, `PATCH /memberships/{id}/status` · `users` | `TC-SEC-11`, `12` | `MS-1` |
| `FR-006` | `SRC-001` §§2, 6–7 | `M02` | `OPS` | `US-OPS-02` | `SCR-OPS-02` | `GET/POST /ops/tenants`, `PATCH /ops/tenants/{id}/status` · `tenants` | `TC-DOM-24`, `TC-SEC-03` | `MS-1` |
| `FR-007` | `SRC-001` §7 | `M02` | `UNI`, `OPS` | `US-UNI-03` | `SCR-UNI-03`, `08` | `GET/POST/PATCH /institution/org-units` · `institution_org_units` | `TC-DOM-19` | `MS-2` |
| `FR-008` | `SRC-001` §§7, 10 | `M02` | `UNI`, `OPS` | `US-UNI-08`, `US-OPS-02` | `SCR-UNI-08`, `SCR-OPS-02` | `GET/POST /institution/config` · `tenant_configs` | `TC-DOM-14` | `MS-1`/`MS-2` |
| `FR-009` | `SRC-001` §§3–4, 7 | `M02` | `UNI`, `OPS` | `US-UNI-08`, `US-OPS-10` | `SCR-UNI-08`, `SCR-OPS-10` | `POST /memberships/invite` · `tenant_memberships` | `TC-SEC-04`, `10` | `MS-1`/`MS-2` |
| `FR-010` | `SRC-001` §§2, 7 | `M03` | `OPS`, `UNI` | `US-OPS-04`, `US-UNI-04` | `SCR-OPS-04`, `SCR-UNI-02` | `programmes`, `programme_versions` | `TC-DOM-13` | `MS-2` |
| `FR-011` | `SRC-001` §§8, 18 | `M03` | `OPS`, `UNI` | `US-OPS-04`, `US-UNI-04` | `SCR-OPS-04`, `SCR-UNI-02` | `programme_versions` (state machine) | `TC-DOM-01`, `02`, `13` | `MS-2` |
| `FR-012` | `SRC-001` §§3, 7–8 | `M03` | `OPS`, `QA`, `UNI` | `US-OPS-04`, `US-UNI-04` | `SCR-OPS-04`, `SCR-UNI-02` | `programme_versions`, `programme_lab_assignments` | `TC-DOM-13` | `MS-2` |
| `FR-013` | `SRC-001` §§3, 7–8 | `M03` | `OPS`, `UNI` | `US-UNI-04` | `SCR-OPS-04`, `SCR-UNI-02` | `programme_versions`, `programme_lab_assignments` | `TC-DOM-13`, `TC-SEC-04` | `MS-2` |
| `FR-014` | `SRC-001` §§2, 7 (`Could`) | `M03` | `OPS` | `US-OPS-04` | `SCR-OPS-04` | Clone programme helper · `programme_versions` | `TC-DOM-13` *(ext)* | `MS-2` *(Could)* |
| `FR-015` | `SRC-001` §§7, 14 | `M04` | `UNI`, `OPS` | `US-UNI-02` | `SCR-UNI-03` | Import batch endpoints · `import_batches`, `students` | `TC-DOM-19` | `MS-2` |
| `FR-016` | `SRC-001` §§7–8 | `M04` | `STU`, `PUB` | `US-STU-01` | `SCR-PUB-03`, `SCR-STU-02` | Claim/match endpoint · `students`, `users` | `TC-DOM-20` | `MS-2` |
| `FR-017` | `SRC-001` §§7–8 | `M04` | `STU`, `UNI`, `OPS` | `US-STU-02`, `US-UNI-03` | `SCR-STU-01`, `02`, `SCR-UNI-03` | Eligibility eval · `students` | `TC-DOM-01`, `20` | `MS-2` |
| `FR-018` | `SRC-001` §§3, 7–8, 14 | `M04` | `STU`, `QA` | `US-STU-03` | `SCR-STU-03`, `SCR-PUB-06` | Consent submit · `privacy_notices`, `student_authorisations` | `TC-DOM-01`, `10` | `MS-2` |
| `FR-019` | `SRC-001` §§4, 15 | `M04` | `STU`, `LAB` | `US-STU-04` | `SCR-STU-02`, `06`, `SCR-LAB-02` | `PATCH /student/accommodations` · `students` | `TC-ACC-06`, `10` | `MS-2` |
| `FR-020` | `SRC-001` §§2–3, 7 | `M05` | `OPS` | `US-OPS-03` | `SCR-OPS-03` | `GET/POST /ops/labs`, `PATCH /ops/labs/{id}/status`, `POST /ops/labs/{id}/locations` · `partner_labs`, `lab_locations` | `TC-DOM-12` | `MS-3` |
| `FR-021` | `SRC-001` §§4, 7, 14 | `M05` | `OPS`, `QA`, `LAB` | `US-LAB-10`, `US-OPS-03`, `US-QA-04` | `SCR-LAB-09`, `SCR-OPS-03`, `SCR-QA-04` | `POST /lab/credentials`, `POST /qa/credentials/{id}/verify` · `provider_credentials` | `TC-DOM-12`, `TC-SEC-09` | `MS-3` |
| `FR-022` | `SRC-001` §§4, 7–8 | `M05` | `QA`, `OPS`, `LAB` | `US-LAB-07`, `US-QA-04` | `SCR-LAB-06`, `09`, `SCR-QA-04` | Credential gate · `provider_credentials` | `TC-DOM-12` | `MS-3` |
| `FR-023` | `SRC-001` §§4, 7, 16 | `M05` | `OPS`, `LAB` | `US-LAB-01`, `US-OPS-03` | `SCR-OPS-03`, `SCR-LAB-03` | `programme_lab_assignments` | `TC-SEC-02` | `MS-3` |
| `FR-024` | `SRC-001` §§7, 11 | `M06` | `OPS`, `LAB` | `US-OPS-05` | `SCR-LAB-09`, `SCR-OPS-05` | `POST /lab/slot-templates`, `/slots/generate`, `GET /scheduling/slots` · `slot_templates`, `appointment_slots` | `TC-DOM-23` | `MS-3` |
| `FR-025` | `SRC-001` §§11–12, 16 | `M06` | `STU` | `US-STU-07` | `SCR-STU-06` | `POST /student/appointments` · `appointment_slots`, `appointments` | `TC-DOM-01`, `09`, `TC-PERF-05`, `TC-ACC-03` | `MS-3` |
| `FR-026` | `SRC-001` §§7–8 | `M06` | `STU`, `LAB`, `OPS` | `US-STU-08` | `SCR-STU-06`, `SCR-OPS-05` | `POST /appointments/{id}/reschedule`, `/cancel` · `appointments` | `TC-DOM-21` | `MS-3` |
| `FR-027` | `SRC-001` §§3, 7–8 | `M06` | `LAB`, `STU`, `UNI` | `US-LAB-02` | `SCR-LAB-02`, `SCR-UNI-01` | `POST /lab/appointments/{id}/attendance` · `appointments` | `TC-DOM-22` | `MS-3` |
| `FR-028` | `SRC-001` §7 (`Could`) | `M06` | `STU`, `OPS` | `US-STU-07` | `SCR-STU-06`, `SCR-OPS-05` | Waitlist helper · `appointment_slots` | `TC-DOM-09` *(ext)* | `MS-3` *(Could)* |
| `FR-029` | `SRC-001` §§7–8 | `M07` | `STU`, `LAB`, `OPS` | `US-STU-07`, `US-LAB-01` | `SCR-STU-01`, `SCR-LAB-03` | `GET /screening-orders/{id}` · `screening_orders`, `screening_state_events` | `TC-DOM-01`, `02`, `16` | `MS-3` |
| `FR-030` | `SRC-001` §§4, 7–8, 14 | `M07` | `LAB` | `US-LAB-03` | `SCR-LAB-02`, `04` | `POST /lab/orders/{id}/check-in` · `specimens` | `TC-DOM-01`, `17` | `MS-3` |
| `FR-031` | `SRC-001` §§7–8 | `M07` | `LAB`, `STU`, `QA` | `US-LAB-04` | `SCR-LAB-04`, `SCR-STU-01` | `PATCH /lab/specimens/{id}/collection` · `specimens` | `TC-DOM-11` | `MS-3` |
| `FR-032` | `SRC-001` §§3, 7–8 | `M07` | `LAB`, `OPS`, `QA` | `US-LAB-05` | `SCR-LAB-04`, `07` | `POST /lab/specimens/{id}/custody-events` · `chain_of_custody_events` | `TC-DOM-18` | `MS-3` |
| `FR-033` | `SRC-001` §§3, 7–8, 16 | `M07` | `LAB`, `STU`, `OPS` | `US-LAB-08` | `SCR-LAB-07`, `SCR-STU-08` | `GET /lab/referrals` · `screening_orders`, `results` | `TC-DOM-04` | `MS-4` |
| `FR-034` | `SRC-001` §§3–4, 7–8 | `M08` | `LAB` | `US-LAB-06` | `SCR-LAB-05` | `POST /lab/orders/{id}/results/draft` · `results`, `result_versions` | `TC-DOM-03`, `06` | `MS-4` |
| `FR-035` | `SRC-001` §§3, 8, 16 | `M08` | `LAB`, `STU` | `US-LAB-06`, `US-STU-09` | `SCR-LAB-05`, `SCR-STU-07`, `08` | `POST /lab/orders/{id}/results/draft` · `result_versions` | `TC-DOM-03`, `04`, `TC-ACC-10` | `MS-4` |
| `FR-036` | `SRC-001` §§3, 8, 16 | `M08` | `LAB` | `US-LAB-07` | `SCR-LAB-06` | `POST /lab/results/{id}/authorise` · `result_versions` | `TC-DOM-06`, `TC-ACC-04` | `MS-4` |
| `FR-037` | `SRC-001` §§3, 8, 16 | `M08` | `LAB`, `STU`, `QA` | `US-LAB-08`, `US-STU-09` | `SCR-LAB-07`, `SCR-STU-07`, `08`, `SCR-QA-02` | `POST /lab/referrals/{id}/results/draft` · `results`, `result_versions` | `TC-DOM-04`, `08` | `MS-4` |
| `FR-038` | `SRC-001` §§3, 8, 16 | `M08` | `LAB`, `QA`, `STU` | `US-LAB-09`, `US-QA-02` | `SCR-LAB-08`, `SCR-QA-02` | `POST /lab/results/{id}/amendments` · `result_versions` (append-only) | `TC-DOM-07` | `MS-4` |
| `FR-039` | `SRC-001` §§3, 8, 16 | `M08` | `STU`, `UNI`, `OPS` | `US-STU-09`, `US-OPS-01` | `SCR-STU-07`, `SCR-UNI-06` | `GET /student/results` · `result_releases` | `TC-DOM-05`, `16`, `TC-SEC-07` | `MS-4` |
| `FR-040` | `SRC-001` §§2–3, 9 | `M09` | `OPS` | `US-OPS-07` | `SCR-OPS-04`, `06` | `GET/POST /ops/finance/fee-schedules` · `fee_schedules` | `TC-FIN-10`, `11` | `MS-5` |
| `FR-041` | `SRC-001` §§7, 9, 14 | `M09` | `STU`, `OPS` | `US-STU-05`, `06` | `SCR-STU-04`, `05` | `POST /student/invoices`, `POST /student/payments/initiate` · `invoices`, `payment_transactions` | `TC-FIN-12` | `MS-5` |
| `FR-042` | `SRC-001` §§9, 12, 16 | `M09` | `STU`, `OPS` | `US-STU-05`, `US-OPS-07` | `SCR-STU-04`, `SCR-OPS-06`, `07` | `GET /student/payments/{txnId}/status`, `POST /webhooks/payments/{provider}` · `webhook_events` | `TC-FIN-02`–`05`, `TC-SEC-21`, `TC-PERF-06` | `MS-5` |
| `FR-043` | `SRC-001` §9 | `M09` | `OPS`, `QA`, `UNI` | `US-OPS-08`, `US-UNI-05` | `SCR-OPS-06`, `SCR-UNI-05` | `GET /ops/finance/ledger/journals` · `chart_of_accounts`, `ledger_journals`, `ledger_entries` | `TC-FIN-01`, `TC-PERF-06` | `MS-5` |
| `FR-044` | `SRC-001` §9 | `M09` | `OPS`, `STU` | `US-OPS-08`, `09` | `SCR-OPS-06`, `SCR-STU-05` | `POST /ops/finance/refunds`, `/{id}/decision`, `/reconciliation/runs`, `/settlement-batches/{id}/approve` · `refund_requests`, `settlement_batches`, `reconciliation_exceptions` | `TC-FIN-06`–`09` | `MS-5` |
| `FR-045` | `SRC-001` §§7, 13–14 | `M10` | All 5 | `US-STU-09`, `US-OPS-09` | `SCR-STU-10`, `SCR-OPS-09` | `GET /notifications`, `PATCH /notifications/{id}/read` · `notification_templates`, `notification_deliveries` | `TC-DOM-04`, `TC-SEC-19` | `MS-6` |
| `FR-046` | `SRC-001` §§7, 11 | `M10` | `STU`, `OPS` | `US-OPS-06` | `SCR-OPS-07`, `09`, `SCR-STU-10` | `PUT /notifications/preferences`, `GET/POST /ops/comms/dlq` · `notification_deliveries` | `TC-SEC-17` *(ext)* | `MS-6`/`MS-7` |
| `FR-047` | `SRC-001` §7 (`Could`) | `M10` | `UNI`, `OPS` | `US-UNI-07` | `SCR-UNI-07` | `POST /institution/announcements` · `notification_deliveries` | `TC-DOM-14` *(guard)* | `MS-6` *(Could)* |
| `FR-048` | `SRC-001` §§4, 10, 15 | `M11` | All 5 | `US-STU-02`, `US-LAB-01`, `US-UNI-01`, `US-OPS-01`, `US-QA-01` | `SCR-STU-01`, `LAB-01`, `UNI-01`, `OPS-01`, `QA-01` | `GET /student/dashboard`, `/lab/workbench`, `/institution/overview`, `/ops/overview`, `/quality/overview` | `TC-PERF-01`, `02`, `04`, `TC-ACC-01` | `MS-6` |
| `FR-049` | `SRC-001` §§3, 10, 18 | `M11` | `UNI` | `US-UNI-01`, `06` | `SCR-UNI-01`, `04` | `GET /institution/analytics/cohorts` · Read Models | `TC-DOM-14`, `TC-SEC-04` | `MS-6` |
| `FR-050` | `SRC-001` §§3–4, 10, 14 | `M11` | `UNI` | `US-UNI-06` | `SCR-UNI-06` | `GET /institution/students/{studentId}/clinical-view` (`X-Access-Purpose`) · `audit_events` | `TC-SEC-04`, `06`, `10` | `MS-6` |
| `FR-051` | `SRC-001` §§10, 14, 16 | `M11` | `UNI`, `OPS`, `QA` | `US-UNI-06`, `US-QA-07` | `SCR-UNI-04`, `SCR-QA-05` | `POST /exports`, `GET /exports/{jobId}/download` · `async_exports` | `TC-DOM-14`, `15`, `TC-SEC-08`, `TC-PERF-04` | `MS-6` |
| `FR-052` | `SRC-001` §§6, 8, 14, 16 | `M12` | `QA`, `OPS` | `US-QA-03` | `SCR-QA-03` | `GET /qa/audit-events` · `audit_events` (append-only) | `TC-SEC-06`, `14`, `TC-DOM-24` | `MS-1`/`MS-6` |
| `FR-053` | `SRC-001` §§4, 7–8, 18 | `M12` | All 5 | `US-STU-10`, `US-OPS-06` | `SCR-STU-09`, `SCR-OPS-08`, `SCR-QA-06` | `POST/GET/PATCH /support/tickets` · `support_tickets` | `TC-SEC-01`, `TC-DOM-25` | `MS-6` |
| `FR-054` | `SRC-001` §§4, 7 | `M12` | `QA`, `LAB`, `OPS` | `US-QA-05`, `US-LAB-10` | `SCR-QA-01`, `06`, `SCR-LAB-09` | `GET/POST /qa/incidents`, `PATCH /qa/incidents/{id}/close` · `quality_incidents_capas` | `TC-DOM-11`, `25` | `MS-6` |
| `FR-055` | `SRC-001` §§3–4, 14 | `M12` | `OPS`, `QA` | `US-OPS-06`, `US-QA-06` | `SCR-OPS-08`, `SCR-QA-03`, `06` | `POST /ops/break-glass/requests`, `POST /qa/break-glass/{id}/decision` · `break_glass_requests` | `TC-SEC-05`, `06`, `07`, `TC-DOM-16` | `MS-6` |

---

## 2. Non-Functional Requirements Traceability (`NFR-001` – `NFR-022`)

| Req ID | Summary Requirement | Primary `ADR` / Layer | Key API / Infra Enforcement | Test Case(s) (`TC-*`) | Milestone / Gate |
|---|---|---|---|---|---|
| `NFR-001` | Strict multi-tenant isolation across API, DB/RLS, cache, queues, storage, exports | `ADR-002`, `006`, `011` | `tenant_id` composite FKs + `FORCE ROW LEVEL SECURITY` + scoped Redis keys | `TC-SEC-01`, `02`, `03`, `TC-PERF-07` | `MS-1` → `MS-8` |
| `NFR-002` | TLS 1.2+/1.3, HSTS, encryption at rest (AES-256/KMS), vault secrets | `ADR-010` | Managed DB/S3 KMS, HTTPS redirect, secret manager | `TC-SEC-22` + Gate B audit | `MS-1`, `MS-8` |
| `NFR-003` | OWASP Top 10 hardening (XSS, CSRF, SQLi, SSRF, IDOR, mass assign, rate limit) | `ADR-007` | Helmet/CSP, strict DTOs, parameterised SQL, rate limits | `TC-SEC-13`, `15`–`18`, `20`, `22` | `MS-1`, `MS-8` |
| `NFR-004` | Privacy-by-design, NDPA 2023 readiness, synthetic non-prod, zero PII in URLs/logs | `ADR-004`, `010` | Pino log scrubber, non-PII specimen codes, DPIA gate | `TC-SEC-19`, `TC-DOM-15` + DPIA | `MS-1`, Gate A/B |
| `NFR-005` | Tamper-evident UTC auditability + end-to-end `correlation_id` | `ADR-002`, `005` | OpenTelemetry + `audit_events` append-only triggers | `TC-SEC-14`, `TC-DOM-01`, `18` | `MS-1`, `MS-6` |
| `NFR-006` | Provisional target: `500` concurrent authenticated sessions | `ADR-001`, `011` | Stateless API + PG pool limits | `TC-PERF-01` | `MS-8` (Gate B) |
| `NFR-007` | Provisional target: `100` RPS mixed API for `15 min` | `ADR-002`, `003`, `011` | Fastify + indexed summary read models | `TC-PERF-02` | `MS-8` (Gate B) |
| `NFR-008` | Provisional burst: `200` RPS (`2×`) for `60 s` + clean recovery | `ADR-005` | Backpressure, rate limiting, BullMQ queues | `TC-PERF-03` | `MS-8` (Gate B) |
| `NFR-009` | Provisional scale: `10,000` synthetic student records | `ADR-011` | Cursor pagination, virtualised tables, async exports | `TC-PERF-04` | `MS-6`, `MS-8` |
| `NFR-010` | Zero appointment overbooking under contention | `ADR-002` | `FOR UPDATE` row lock + `CHECK (booked_count <= capacity)` | `TC-DOM-09`, `TC-PERF-05` | `MS-3`, `MS-8` |
| `NFR-011` | Zero duplicate credits/debits under webhook replay/OOO | `ADR-005`, `008` | `provider_event_id` unique + idempotent handler + ledger check | `TC-FIN-04`, `05`, `TC-PERF-06` | `MS-5`, `MS-8` |
| `NFR-012` | Resilience: timeouts, circuit breakers, backoff/jitter, DLQ, graceful degradation | `ADR-005`, `009` | BullMQ retries + `SCR-OPS-09` DLQ + freshness warnings | Simulated outage test (`MS-7`) | `MS-7` |
| `NFR-013` | Encrypted backups, approved RPO/RTO, verified restore drill | `ADR-002` | PITR snapshots + S3 versioning + isolated restore test | Live DR Restore Drill (`TASK-8.5`) | `MS-8` (Gate B) |
| `NFR-014` | WCAG 2.2 AA contrast (`#1D6F77` per `DEC-008`), keyboard, screen readers, zoom | `ADR-004` | Radix UI + Design Tokens + axe-core | `TC-ACC-01`–`09` | `MS-6`, `MS-8` |
| `NFR-015` | Mobile-first UX for mid-range Android / throttled 3G (`360px`) | `ADR-004` | Responsive CSS, small bundles, retry banners | `TC-ACC-06` + Playwright 3G | `MS-2`, `MS-6` |
| `NFR-016` | Structured redacted logs, `/health/live`, `/health/ready`, queue/pool alerts | `ADR-005` | Pino + OpenTelemetry + Sentry + uptime alerts | Alert test-fire (`TASK-8.4`), `TC-SEC-19` | `MS-1`, `MS-8` |
| `NFR-017` | Zero PAN/CVV/PIN card storage, integer kobo money, balanced ledger | `ADR-008` | Hosted PSP checkout, `BIGINT` kobo, `SUM(dr)==SUM(cr)` | `TC-FIN-01`, `10`–`12` | `MS-5` |
| `NFR-018` | Modular monolith (`M01`–`M12`), stateless API, separate workers, OpenAPI 3.1 | `ADR-001`, `003`, `012` | ESLint boundary rules + OpenAPI CI drift check | CI gate (`TASK-1.2`) | `MS-1` |
| `NFR-019` | Feature-flagged typed adapters; unapproved integrations locked `false` | `ADR-009` | `PaymentProviderPort`, `Email/SmsAdapterPort`, flag table | `TC-SEC-17`, flag audit (`TASK-7.3`) | `MS-1`, `MS-7` |
| `NFR-020` | Server-side enforcement testable without UI | `ADR-001`, `007` | Pure domain services + Vitest/Supertest suites | `TC-DOM-02`, all `Unit`/`Contract` | `MS-1`–`MS-6` |
| `NFR-021` | Nigerian context (`NGN` kobo, UTC → `Africa/Lagos`, `+234`, externalised copy) | `ADR-002`, `008` | `timestamptz`, phone validator, i18n copy baseline | `TC-DOM-21` (WAT midnight) | `MS-2`, `MS-3`, `MS-5` |
| `NFR-022` | Non-punitive guardrails + presumptive wording + `SYNTHETIC` watermarking | `ADR-007` | Event-bus assertion, `AC-DEMO-BAR`, export watermarks | `TC-DOM-05`, `15`, `TC-ACC-10` | `MS-1`, `MS-4`, `MS-6` |

---

## 3. Coverage Verification Summary

- **Functional Requirements:** `55 / 55` traced (`FR-001`–`FR-055` across `M01`–`M12` and all `5` workspaces).
- **Non-Functional Requirements:** `22 / 22` traced (`NFR-001`–`NFR-022`).
- **Screens Covered:** `50 / 50` canonical `SCREEN_INVENTORY.md` (`DSN-006`) screens (`SCR-PUB-01`–`06` note: `SCR-PUB-01` landing page & `SCR-PUB-06` legal notices are public static/governance routes tied to `DEC-005`, `DEC-019`, and `NFR-004`/`014` verified by `TC-ACC-01`, `02`, `10` and Gate B copy scrub).
- **Traceability Integrity Note:** Zero requirements are mapped to prohibited capabilities (`WNT-001`–`WNT-006`), hardcoded AE-FUNAI prices (`DEC-004`), or unapproved NDLEA/FME integrations (`DEC-005`).
