# Ally Care — Feature Catalog

| Field | Value |
|---|---|
| **Document ID** | `PRD-007` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product Lead |
| **Source References** | `SRC-001` (Sections 4, 7–11, 13–15) |
| **Dependencies** | [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md), [`PRODUCT_SCOPE.md`](PRODUCT_SCOPE.md), [`MVP_DEFINITION.md`](MVP_DEFINITION.md), [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) |

> **Workspace Key:** `PUB` = Public / Auth Shell · `STU` = Student Portal · `LAB` = Laboratory Portal · `UNI` = University Dashboard · `OPS` = Ally Care Operations Console · `QA` = Quality & Audit Workspace.

---

## 1. Complete Feature Mapping (All 12 Domain Modules)

### Module 1: Identity & Membership
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-IDN-01` | Password Auth & Session Rotation | Argon2id/scrypt hashing, short-lived access + rotated refresh tokens, logout/revoke-all devices. | `PUB`, All | **MVP** | `FR-001` |
| `FEAT-IDN-02` | Mandatory Privileged MFA | TOTP/authenticator MFA enforcement for Lab authorisers, Uni student-level viewers, Ops, Finance, and QA/Audit users. | All (Privileged) | **MVP** | `FR-002` |
| `FEAT-IDN-03` | Tenant Context & Role Switcher | Server-verified tenant/workspace selection for multi-role or multi-institution users with full cache reset on switch. | All | **MVP** | `FR-003` |
| `FEAT-IDN-04` | Server-Side RBAC/ABAC Guard | Attribute-aware permission checks (tenant, assignment, credential, purpose) enforced on API, query, and export layers. | All | **MVP** | `FR-004` |
| `FEAT-IDN-05` | Account Invite & Revocation Lifecycle | Invite-token onboarding, brute-force lockout, self-service reset, admin suspension, immediate session kill. | `PUB`, `UNI`, `OPS` | **MVP** | `FR-005` |
| `FEAT-IDN-06` | Institutional SSO (SAML/OIDC) | Optional university identity federation behind feature-flagged adapter. | `PUB`, `STU`, `UNI` | Post-MVP | `FR-001` (ext) |

### Module 2: Tenant & Institution
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-TEN-01` | Institution Tenant Onboarding | Create/approve/suspend institution tenants with isolated logical boundary & RLS context. | `OPS` | **MVP** | `FR-006` |
| `FEAT-TEN-02` | Campus & Cohort Hierarchy | Manage campuses, faculties/colleges, departments, academic sessions, and named cohorts. | `UNI`, `OPS` | **MVP** | `FR-007` |
| `FEAT-TEN-03` | Tenant Policy Configuration | Display name, contact email, approved notice links, small-group suppression floor (`k`), allowed comms channels. | `UNI`, `OPS` | **MVP** | `FR-008` |
| `FEAT-TEN-04` | Admin Roster & Delegation | Manage institutional admin seats, dual-control programme approvers, and medical/counselling access grants. | `UNI`, `OPS` | **MVP** | `FR-009` |

### Module 3: Programme Management
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-PRG-01` | Configurable Programme Builder | Define drug-screening programmes today; extensible metadata for wellness, infectious disease, occupational, pre-employment. | `OPS`, `UNI` | **MVP** | `FR-010` |
| `FEAT-PRG-02` | Approval & Publishing Lifecycle | Enforced `drafted → institution approval → approved/published → paused/closed` flow with immutable version snapshots. | `OPS`, `UNI` | **MVP** | `FR-011` |
| `FEAT-PRG-03` | Panel & Confirmatory Binding | Attach approved screening services/methods and mandatory confirmatory referral pathway (e.g., GC-MS/LC-MS/MS). | `OPS`, `UNI`, `QA` | **MVP** | `FR-012` |
| `FEAT-PRG-04` | Cohort, Window & Recipient Rules | Bind eligible cohorts, assigned partner labs, schedule windows, and permitted result-recipient rules per version. | `OPS`, `UNI` | **MVP** | `FR-013` |
| `FEAT-PRG-05` | Multi-Programme Template Cloning | Clone vetted programme blueprints across new academic sessions or non-drug health programmes. | `OPS` | Post-MVP | `FR-014` |

### Module 4: Student Onboarding
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-ONB-01` | Bulk Cohort Roster Import | Validated CSV/XLSX upload with dry-run preview, duplicate flags, sanitised download error report, and import audit. | `UNI`, `OPS` | **MVP** | `FR-015` |
| `FEAT-ONB-02` | Self-Registration & Cohort Match | Student invite claim/sign-up matched server-side against pre-loaded cohort records (matric/admission ref + verifier). | `PUB`, `STU` | **MVP** | `FR-016` |
| `FEAT-ONB-03` | Eligibility Verification & Exceptions | Automated rule evaluation with human exception review queue and documented override reasons. | `STU`, `UNI`, `OPS` | **MVP** | `FR-017` |
| `FEAT-ONB-04` | Notice & Consent/Authorisation Capture | Display approved versioned notice; record explicit acknowledgement/authorisation, timestamp, policy version, and withdrawal path. | `STU`, `UNI`, `QA` | **MVP** | `FR-018` |
| `FEAT-ONB-05` | Prep Guidance & Accessibility Notes | Plain-English test-day prep checklist, location notes, and non-clinical accessibility accommodation flag for check-in. | `STU`, `LAB` | **MVP** | `FR-019` |
| `FEAT-ONB-06` | University SIS Roster API Sync | Automated read-only roster sync behind feature-flagged adapter (contract-gated). | `UNI`, `OPS` | Post-MVP | `FR-015` (ext) |

### Module 5: Provider Network
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-PRV-01` | Partner Lab Profile & Service Scope | Corporate legal identity, physical collection/lab locations, hours, and approved test/confirmatory service scope. | `OPS`, `LAB` | **MVP** | `FR-020` |
| `FEAT-PRV-02` | Credential & MLSCN Evidence Registry | Store facility/practitioner licence numbers, uploaded evidence in private storage, verifier notes, and expiry dates. | `OPS`, `QA`, `LAB` | **MVP** | `FR-021` |
| `FEAT-PRV-03` | QA/EQA & Readiness Gate | Record QA/EQA submissions; block programme assignment or auto-flag suspension when critical credentials expire. | `OPS`, `QA` | **MVP** | `FR-022` |
| `FEAT-PRV-04` | Programme-to-Provider Assignment | Explicitly scope which verified labs handle primary screening vs. confirmatory referrals for each institution programme. | `OPS`, `LAB` | **MVP** | `FR-023` |

### Module 6: Scheduling
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-SCH-01` | Slot Templates & Capacity Caps | Create recurring/one-off appointment windows per lab location with seat caps and blackout dates. | `OPS`, `LAB` | **MVP** | `FR-024` |
| `FEAT-SCH-02` | Concurrency-Safe Slot Booking | Transactional booking preventing double-booking/overbooking on final seats; issues digital appointment pass. | `STU`, `LAB` | **MVP** | `FR-025` |
| `FEAT-SCH-03` | Reschedule & Cancellation Rules | Student self-service and staff-assisted reschedule/cancel subject to configurable cutoff hours & limits. | `STU`, `LAB`, `OPS` | **MVP** | `FR-026` |
| `FEAT-SCH-04` | Check-In Attendance Tracking | Mark `attended` / `no-show`, releasing abandoned capacity cleanly and prompting rebooking guidance. | `LAB`, `STU`, `UNI` | **MVP** | `FR-027` |
| `FEAT-SCH-05` | Waitlist & Auto Slot-Fill | Notify waitlisted students automatically when cancelled slots reopen during peak weeks. | `STU`, `OPS` | Post-MVP | `FR-028` |

### Module 7: Screening Coordination
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-SCR-01` | Screening Order Orchestration | Create immutable order record binding student, programme version, authorisation, payment/waiver, and appointment. | `STU`, `LAB`, `OPS` | **MVP** | `FR-029` |
| `FEAT-SCR-02` | Check-In & Pseudonymised Specimen ID | Verify identity at lab desk and issue non-PII alphanumeric/barcode specimen identifier to minimise exposure. | `LAB` | **MVP** | `FR-030` |
| `FEAT-SCR-03` | Collection Status & Rejection Codes | Record collected specimen or reject with structured reason code (e.g., tampering suspicion, insufficient volume) triggering recollection workflow. | `LAB`, `STU`, `QA` | **MVP** | `FR-031` |
| `FEAT-SCR-04` | Chain-of-Custody & Handoff Log | Timestamped custody transfers (collection → processing lab → referral lab) with exception flagging. | `LAB`, `OPS`, `QA` | **MVP** | `FR-032` |
| `FEAT-SCR-05` | Confirmatory Referral Coordination | Auto-create/route referral order from primary lab to approved confirmatory partner lab for presumptive positive/inconclusive results. | `LAB`, `OPS`, `STU` | **MVP** | `FR-033` |

### Module 8: Results
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-RES-01` | Scoped Laboratory Result Entry | Draft result entry restricted to assigned work orders and credentialed lab roles. | `LAB` | **MVP** | `FR-034` |
| `FEAT-RES-02` | Presumptive Terminology Guardrails | Enforce `negative`, `presumptive positive`, `invalid`, `inconclusive` enums; prohibit definitive diagnosis labels on preliminary methods. | `LAB`, `STU`, `UNI` | **MVP** | `FR-035` |
| `FEAT-RES-03` | Credentialed Single/Dual Authorisation | Separate *entry* from *authorisation*; support dual-control MLS sign-off rules configurable per programme/outcome. | `LAB` | **MVP** | `FR-036` |
| `FEAT-RES-04` | Confirmatory Result Linkage | Ingest and authorise GC-MS / LC-MS/MS confirmatory result linked cleanly to original preliminary record. | `LAB`, `STU`, `QA` | **MVP** | `FR-037` |
| `FEAT-RES-05` | Immutable Result Corrections | Append-only amendment record preserving original value, correction reason, authorising user, and timestamp. | `LAB`, `QA`, `STU` | **MVP** | `FR-038` |
| `FEAT-RES-06` | Purpose-Limited Result Release | Policy-governed release to student and explicitly permitted recipients; **zero** automated disciplinary/admission triggers. | `STU`, `UNI`, `LAB` | **MVP** | `FR-039` |
| `FEAT-RES-07` | External LIS / HL7 / FHIR Adapter | Feature-flagged automated result ingestion once lab contract & clinical specs are approved. | `LAB`, `OPS` | Post-MVP | `FR-034` (ext) |

### Module 9: Finance
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-FIN-01` | Configurable Fee Schedules | Versioned per-contract splits (gross, tax, gateway fee, lab payable, Ally Care fee, institution allocation). Outcome-neutral. Zero hardcoded defaults. | `OPS` | **MVP** | `FR-040` |
| `FEAT-FIN-02` | Invoicing, Waivers & Checkout | Server-side invoices, waiver/exemption credits, idempotent hosted PSP checkout initiation, privacy-safe receipts. | `STU`, `OPS`, `UNI` | **MVP** | `FR-041` |
| `FEAT-FIN-03` | Signed Webhook & S2S Verification | Verify PSP payments strictly server-side with HMAC signature checks, replay protection, and idempotency keys. | `OPS` (System) | **MVP** | `FR-042` |
| `FEAT-FIN-04` | Immutable Balanced Ledger | Double-entry/sub-ledger journal posting separate accounts for all fee components; append-only adjustments. | `OPS` | **MVP** | `FR-043` |
| `FEAT-FIN-05` | Reconciliation & Partial/Full Refunds | Match PSP statements, resolve discrepancies, execute dual-controlled partial/full refunds reversing splits proportionally. | `OPS`, `STU` | **MVP** | `FR-044` |
| `FEAT-FIN-06` | Secondary PSP Failover Routing | Feature-flagged multi-gateway fallback once volume warrants redundancy. | `OPS` (System) | Post-MVP | `FR-042` (ext) |

### Module 10: Communications
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-COM-01` | Privacy-Safe Event Notifications | In-app, email, and SMS templates for invites, booking passes, payment verified, status ready (*"check portal"*, no result text). | All | **MVP** | `FR-045` |
| `FEAT-COM-02` | Delivery Tracking, Retries & DLQ | Channel preferences, delivery/bounce logs, exponential backoff retries, and dead-letter visibility in Ops. | `STU`, `OPS` | **MVP** | `FR-046` |
| `FEAT-COM-03` | Bulk Cohort Announcement Tool | Approved venue/schedule notice broadcasts with audience preview and audit log. | `UNI`, `OPS` | Post-MVP | `FR-047` |

### Module 11: Dashboards & Reports
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-DSH-01` | 5 Role-Specific Bootstrap Dashboards | Dedicated typed read models, cursor pagination, virtualised large tables, `last_updated_at` freshness labels, empty/error states. | All 5 | **MVP** | `FR-048` |
| `FEAT-DSH-02` | Small-Group-Suppressed Analytics | University aggregate outcomes suppressing buckets below configured privacy floor `k` (prevents re-identification). | `UNI`, `QA` | **MVP** | `FR-049` |
| `FEAT-DSH-03` | Purpose-Declared Student-Level Unlock | Time-bounded, MFA-gated, reason-logged view for explicitly authorised campus medical/counselling leads. | `UNI` | **MVP** | `FR-050` |
| `FEAT-DSH-04` | Async Permission-Checked Exports | Background export generation re-checked at creation & download, watermarked, served via expiring signed links. | `UNI`, `OPS`, `QA` | **MVP** | `FR-051` |
| `FEAT-DSH-05` | Multi-Institution Benchmarking | Anonymised cross-tenant operational turnaround/fill-rate comparisons (once sample size avoids re-identification). | `OPS`, `UNI` | Post-MVP | `FR-049` (ext) |

### Module 12: Quality, Support & Audit
| Feature ID | Feature Name | Description | Workspaces | Phase | `FR` Mapping |
|---|---|---|---|---|---|
| `FEAT-QSA-01` | Tamper-Evident Audit Log Explorer | Append-only event log searchable by tenant, actor, action, correlation ID, and date (no PII in log payloads). | `QA`, `OPS` | **MVP** | `FR-052` |
| `FEAT-QSA-02` | Support, Disputes & Appeals Desk | SLA-tracked ticketing for payment issues, booking changes, result appeals, and lab escalations across all workspaces. | All 5 | **MVP** | `FR-053` |
| `FEAT-QSA-03` | Incident & CAPA Quality Register | Track specimen rejections, TAT breaches, privacy/security incidents, corrective actions, and closure evidence. | `QA`, `LAB`, `OPS` | **MVP** | `FR-054` |
| `FEAT-QSA-04` | Break-Glass Privileged Access Flow | Exceptional internal clinical access request requiring documented reason, separate approver, short TTL, and audit review. | `OPS`, `QA` | **MVP** | `FR-055` |

---

## 2. Feature Distribution Summary

- **Total Catalogued Features:** 60 core features (52 **MVP**, 8 **Post-MVP** extensions + modular hooks noted).
- **Domain Coverage:** All 12 domain modules represented.
- **Workspace Coverage:** All 5 authenticated workspaces + Public/Auth shell represented.
- **Prohibited Features:** Zero outcome-linked fees, zero automated discipline triggers, zero raw card storage, zero unapproved government portal integrations.
