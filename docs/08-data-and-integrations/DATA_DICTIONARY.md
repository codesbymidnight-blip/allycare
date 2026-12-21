# Ally Care — Data Dictionary (`DAT-003`)

| Field | Value |
|---|---|
| **Document ID** | `DAT-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Architecture & Data Governance Lead |
| **Source References** | `SRC-001` (Sections 3, 6–10, 14) |
| **Dependencies** | [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md), [`ENTITY_RELATIONSHIP_DIAGRAM.md`](ENTITY_RELATIONSHIP_DIAGRAM.md) |

> **Security & Privacy Invariant:** Zero columns anywhere in Ally Care store raw payment cardholder data (**PAN, CVV, PIN, expiry, magnetic stripe**), plaintext passwords, plaintext TOTP seeds, plaintext API keys, or unredacted national ID numbers. Any sensitive credential references a cloud KMS/Vault handle (`SECRET_REF`). Non-production databases hold **synthetic data only** (`WNT-006`).

---

## 1. Classification & Retention Legend

| Classification Tag | Meaning & Access Rule |
|---|---|
| `PUBLIC` | Safe public catalogue/metadata (no personal or clinical risk). |
| `INTERNAL` | Operational configuration, IDs, enums, counters, status codes (authenticated scoped access only). |
| `PII` | Personally identifiable data under NDPA 2023 (minimised, encrypted at rest, masked in logs, never in URLs). |
| `SENSITIVE_HEALTH` | Special-category health/screening data (`result_versions`, clinical notes, disputes). Strictest RBAC/ABAC/RLS, zero URL/SMS/log leaks, audit-logged reads. |
| `FINANCIAL` | Monetary figures, fee splits, invoices, ledger lines, settlement refs. Exact integer kobo (`BIGINT`), immutable ledger controls, firewall from clinical roles. |
| `SECRET_REF` | One-way password/token hashes or external KMS/Vault key pointers — never reversible plaintext secrets. |

Retention tags (`RET-EPHEMERAL`, `RET-OPERATIONAL`, `RET-CLINICAL`, `RET-FINANCIAL`, `RET-AUDIT`, `RET-ACCOUNT`) are defined in [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) §8. **Key Flags:** `PK` = Primary Key · `FK` = Foreign Key · `UK` = Unique Key · `CFK` = Composite `(tenant_id, id)` FK.

---

## 2. Module 1 — Identity & Membership (`M01`)

### 2.1 `users` (Tenant Scope: `GLOBAL` | Retention: `RET-ACCOUNT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | UUIDv7 global user identifier |
| `email` | `TEXT` | NO | `UK` (lower) | `PII` | Normalised login email (never logged unmasked) |
| `phone_e164` | `TEXT` | YES | — | `PII` | Verified Nigerian/international phone (`+234...`) |
| `display_name` | `TEXT` | NO | — | `PII` | User full name for workspace display |
| `password_hash` | `TEXT` | NO | — | `SECRET_REF` | Argon2id / bcrypt (`cost >= 12`) hash |
| `mfa_enabled` | `BOOLEAN` | NO | — | `INTERNAL` | Required `true` for privileged roles (`FR-002`) |
| `mfa_secret_ref` | `TEXT` | YES | — | `SECRET_REF` | KMS-encrypted TOTP seed envelope / vault pointer |
| `recovery_codes_hashes` | `JSONB` | YES | — | `SECRET_REF` | Array of single-use hashed MFA recovery codes |
| `failed_login_count` | `INT` | NO | — | `INTERNAL` | Brute-force lockout counter |
| `locked_until_utc` | `TIMESTAMPTZ` | YES | — | `INTERNAL` | Temporary account lockout expiry |
| `status` | `TEXT` | NO | — | `INTERNAL` | `invited` / `active` / `suspended` / `archived` |
| `version` | `INT` | NO | — | `INTERNAL` | Optimistic concurrency counter |
| `created_at_utc` / `updated_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | UTC audit timestamps |

### 2.2 `auth_sessions` (Tenant Scope: `GLOBAL` | Retention: `RET-EPHEMERAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Session identifier |
| `user_id` | `UUID` | NO | `FK` | `INTERNAL` | Owner `users.id` |
| `active_tenant_id` | `UUID` | YES | `FK` | `INTERNAL` | Currently selected tenant context (`FR-003`) |
| `active_membership_id` | `UUID` | YES | `FK` | `INTERNAL` | Active role binding verified server-side |
| `refresh_family_id` | `UUID` | NO | — | `INTERNAL` | Rotation family tracking reuse attacks (`FR-001`) |
| `refresh_token_hash` | `TEXT` | NO | `UK` | `SECRET_REF` | SHA-256 hash of opaque refresh token |
| `mfa_verified_at_utc` | `TIMESTAMPTZ` | YES | — | `INTERNAL` | Step-up MFA timestamp |
| `ip_prefix_masked` | `TEXT` | YES | — | `INTERNAL` | Truncated/hashed network indicator for anomaly checks |
| `expires_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Absolute expiry |
| `revoked_at_utc` | `TIMESTAMPTZ` | YES | — | `INTERNAL` | Set on logout/suspension/reuse detection |

### 2.3 `tenant_memberships` (Tenant Scope: `TENANT` | Retention: `RET-ACCOUNT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Membership ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Bound institution tenant |
| `user_id` | `UUID` | NO | `FK` | `INTERNAL` | Linked global user (`UNIQUE(tenant_id, user_id, role_code)`) |
| `role_code` | `TEXT` | NO | — | `INTERNAL` | Canonical RBAC role (e.g., `STUDENT`, `LAB_MLS`, `UNI_ADMIN`, `UNI_CLINICAL`, `OPS_FINANCE`, `QA_AUDITOR`) |
| `scoped_lab_id` | `UUID` | YES | `FK` | `INTERNAL` | Mandatory for `LAB_*` roles (`partner_labs.id`) |
| `scoped_org_unit_id` | `UUID` | YES | `FK` | `INTERNAL` | Optional campus/faculty restriction |
| `invite_token_hash` | `TEXT` | YES | `UK` | `SECRET_REF` | Expiring single-use activation hash (`FR-005`) |
| `invite_expires_at_utc` | `TIMESTAMPTZ` | YES | — | `INTERNAL` | Invite validity window |
| `approved_by_user_id` | `UUID` | YES | `FK` | `INTERNAL` | Dual-control approver for elevated roles (`FR-009`) |
| `status` | `TEXT` | NO | — | `INTERNAL` | `invited` / `active` / `suspended` / `revoked` |
| `version` | `INT` | NO | — | `INTERNAL` | Optimistic lock |

---

## 3. Module 2 — Tenant & Institution (`M02`)

### 3.1 `tenants` (Tenant Scope: `ROOT` | Retention: `RET-ACCOUNT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Immutable institution tenant ID |
| `slug` | `TEXT` | NO | `UK` | `PUBLIC` | URL-safe tenant code (non-PHI) |
| `legal_name` | `TEXT` | NO | — | `INTERNAL` | Official institution name |
| `institution_type` | `TEXT` | NO | — | `INTERNAL` | `university` / `polytechnic` / `college_of_education` / `enterprise_future` |
| `status` | `TEXT` | NO | — | `INTERNAL` | `onboarding` / `active` / `suspended` / `archived` |
| `is_synthetic` | `BOOLEAN` | NO | — | `INTERNAL` | `true` for dev/staging/demo tenants (`NFR-022`) |
| `version` / `created_at_utc` / `updated_at_utc` | `INT` / `TIMESTAMPTZ` | NO | — | `INTERNAL` | Optimistic lock & timestamps |

### 3.2 `institution_org_units` (Tenant Scope: `TENANT` | Retention: `RET-ACCOUNT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Unit ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Owning institution |
| `parent_id` | `UUID` | YES | `CFK` | `INTERNAL` | Self-reference hierarchy (Campus → Faculty → Dept) |
| `unit_type` | `TEXT` | NO | — | `INTERNAL` | `campus` / `faculty` / `department` / `academic_session` / `cohort` |
| `code` | `TEXT` | NO | `UK` (w/ tenant) | `INTERNAL` | Unique tenant-scoped code (`FR-007`) |
| `name` | `TEXT` | NO | — | `INTERNAL` | Display name |
| `status` | `TEXT` | NO | — | `INTERNAL` | `active` / `archived` |

### 3.3 `tenant_configs` (Tenant Scope: `TENANT` | Retention: `RET-AUDIT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Version row ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Owning institution |
| `version_number` | `INT` | NO | `UK` (w/ tenant) | `INTERNAL` | Monotonic config version (`FR-008`) |
| `display_name` | `TEXT` | NO | — | `PUBLIC` | Portal banner name |
| `suppression_floor_k` | `INT` | NO | — | `INTERNAL` | Minimum cell size for aggregate masking (e.g., provisional `>= 5`) |
| `allowed_channels` | `TEXT[]` | NO | — | `INTERNAL` | `['in_app','email','sms']` |
| `timezone` | `TEXT` | NO | — | `INTERNAL` | Default `'Africa/Lagos'` |
| `effective_from_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Activation timestamp |
| `approved_by_user_id` | `UUID` | NO | `FK` | `INTERNAL` | Security/Ops approver |

---

## 4. Module 3 — Programme Management (`M03`)

### 4.1 `programmes` (Tenant Scope: `TENANT` | Retention: `RET-ACCOUNT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Stable programme series ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `code` | `TEXT` | NO | `UK` (w/ tenant) | `INTERNAL` | Short programme identifier |
| `name` | `TEXT` | NO | — | `INTERNAL` | Programme title |
| `programme_type` | `TEXT` | NO | — | `INTERNAL` | `drug_screening` / `wellness` / `infectious_disease` / `occupational` / `pre_employment` (`FR-010`) |
| `status` | `TEXT` | NO | — | `INTERNAL` | `active` / `archived` |

### 4.2 `programme_versions` (Tenant Scope: `TENANT` | Retention: `RET-CLINICAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Immutable version snapshot ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `programme_id` | `UUID` | NO | `CFK` | `INTERNAL` | Parent `programmes` |
| `version_number` | `INT` | NO | `UK` (w/ prog) | `INTERNAL` | Incremental version |
| `privacy_notice_id` | `UUID` | YES | `CFK` | `INTERNAL` | Bound approved `privacy_notices` version |
| `lifecycle_state` | `TEXT` | NO | — | `INTERNAL` | `drafted` / `institution_approval` / `approved_published` / `paused` / `closed` (`FR-011`) |
| `service_panel_json` | `JSONB` | NO | — | `INTERNAL` | Screening panel & confirmatory method definition (`FR-012`) |
| `eligibility_rules_json` | `JSONB` | NO | — | `INTERNAL` | Cohort/window/cutoff rules (`FR-013`) |
| `recipient_policy_json` | `JSONB` | NO | — | `INTERNAL` | Defaults to `student` + aggregate-only university |
| `requires_dual_control` | `BOOLEAN` | NO | — | `INTERNAL` | Dual MLS result sign-off toggle |
| `window_start_utc` / `window_end_utc` | `TIMESTAMPTZ` | YES | — | `INTERNAL` | Scheduling window |
| `approved_by_user_id` / `approved_at_utc` | `UUID` / `TIMESTAMPTZ` | YES | `FK` | `INTERNAL` | Written institutional sign-off actor |
| `version` | `INT` | NO | — | `INTERNAL` | Optimistic lock while `drafted` |

### 4.3 `programme_lab_assignments` (Tenant Scope: `TENANT` | Retention: `RET-CLINICAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Assignment ID |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `programme_version_id` | `UUID` | NO | `CFK` | `INTERNAL` | Programme version |
| `lab_id` | `UUID` | NO | `FK` | `INTERNAL` | Global `partner_labs.id` (`FR-023`) |
| `service_role` | `TEXT` | NO | — | `INTERNAL` | `primary_screening` / `confirmatory_referral` / `both` |
| `status` | `TEXT` | NO | — | `INTERNAL` | `active` / `suspended` / `ended` |

---

## 5. Module 4 — Student Onboarding (`M04`)

### 5.1 `import_batches` (Tenant Scope: `TENANT` | Retention: `RET-OPERATIONAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Import run ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `uploaded_by_user_id` | `UUID` | NO | `FK` | `INTERNAL` | Importing admin |
| `mode` | `TEXT` | NO | — | `INTERNAL` | `dry_run` / `commit` (`FR-015`) |
| `file_storage_ref` | `TEXT` | NO | — | `INTERNAL` | Private encrypted object-storage key (no public URL) |
| `error_report_ref` | `TEXT` | YES | — | `INTERNAL` | Sanitised CSV error report key |
| `total_rows` / `valid_rows` / `error_count` | `INT` | NO | — | `INTERNAL` | Batch counters |
| `status` | `TEXT` | NO | — | `INTERNAL` | `processing` / `validated` / `committed` / `failed` |

### 5.2 `students` (Tenant Scope: `TENANT` | Retention: `RET-ACCOUNT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Student record ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `org_unit_id` | `UUID` | NO | `CFK` | `INTERNAL` | Assigned cohort/department |
| `user_id` | `UUID` | YES | `FK` | `INTERNAL` | Activated portal user (`FR-016`) |
| `import_batch_id` | `UUID` | YES | `CFK` | `INTERNAL` | Provenance batch |
| `institutional_ref` | `TEXT` | NO | `UK` (w/ tenant) | `PII` | Matric/admission number (never used as specimen barcode!) |
| `full_name` | `TEXT` | NO | — | `PII` | Student full name |
| `email` | `TEXT` | NO | `UK` (active) | `PII` | Contact email |
| `phone_e164` | `TEXT` | YES | — | `PII` | Mobile number for privacy-safe alerts |
| `eligibility_status` | `TEXT` | NO | — | `INTERNAL` | `pending` / `eligible` / `ineligible` / `exception_review` (`FR-017`) |
| `accommodation_note` | `TEXT` | YES | — | `PII` | Optional non-clinical check-in need only (`FR-019`) |
| `version` | `INT` | NO | — | `INTERNAL` | Optimistic lock |

### 5.3 `privacy_notices` (Tenant Scope: `TENANT` | Retention: `RET-AUDIT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Notice ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `version_number` | `INT` | NO | `UK` (w/ tenant) | `INTERNAL` | Versioned notice (`FR-018`) |
| `title` | `TEXT` | NO | — | `PUBLIC` | Plain-English notice title |
| `body_markdown` | `TEXT` | NO | — | `PUBLIC` | Legal-approved notice snapshot (frozen when published) |
| `content_sha256` | `TEXT` | NO | — | `INTERNAL` | Tamper-evidence checksum |
| `status` | `TEXT` | NO | — | `INTERNAL` | `draft` / `published` / `retired` |
| `legal_review_ref` | `TEXT` | YES | — | `INTERNAL` | Reference to DPCO/legal approval |

### 5.4 `student_authorisations` (Tenant Scope: `TENANT` | Retention: `RET-CLINICAL` | **Append-Only**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Authorisation ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `student_id` | `UUID` | NO | `CFK` | `INTERNAL` | Authorising student |
| `privacy_notice_id` | `UUID` | NO | `CFK` | `INTERNAL` | Exact notice version presented |
| `lawful_basis` | `TEXT` | NO | — | `INTERNAL` | `explicit_consent` / `documented_institutional_basis` (legal-reviewed) |
| `action_type` | `TEXT` | NO | — | `INTERNAL` | `granted` / `withdrawn_request` |
| `capture_method` | `TEXT` | NO | — | `INTERNAL` | `portal_checkbox_signed` / `paper_upload_verified` |
| `actor_user_id` | `UUID` | NO | `FK` | `INTERNAL` | Actor capturing event |
| `correlation_id` | `UUID` | NO | — | `INTERNAL` | Trace ID |
| `captured_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Immutable capture timestamp |

---

## 6. Module 5 — Provider Network (`M05`)

### 6.1 `partner_labs` (Tenant Scope: `GLOBAL` | Retention: `RET-CLINICAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Independent lab corporate ID |
| `legal_name` | `TEXT` | NO | — | `INTERNAL` | Registered entity name (`FR-020`) |
| `registration_number` | `TEXT` | YES | — | `INTERNAL` | Corporate CAC ref |
| `supports_primary` / `supports_confirmatory` | `BOOLEAN` | NO | — | `INTERNAL` | Contracted service capabilities |
| `bank_account_ref` | `TEXT` | YES | — | `SECRET_REF` | Masked/vaulted payout destination ref (changed only via out-of-band callback!) |
| `status` | `TEXT` | NO | — | `INTERNAL` | `onboarding` / `active` / `suspended` / `offboarded` |
| `version` | `INT` | NO | — | `INTERNAL` | Optimistic lock |

### 6.2 `lab_locations` (Tenant Scope: `GLOBAL` | Retention: `RET-OPERATIONAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Branch ID |
| `lab_id` | `UUID` | NO | `FK` | `INTERNAL` | Parent `partner_labs.id` |
| `branch_code` | `TEXT` | NO | `UK` (w/ lab) | `INTERNAL` | Location code |
| `display_name` | `TEXT` | NO | — | `PUBLIC` | Student-facing branch name |
| `address_line` / `state_region` | `TEXT` | NO | — | `PUBLIC` | Physical directions |
| `status` | `TEXT` | NO | — | `INTERNAL` | `active` / `temporarily_closed` / `retired` |

### 6.3 `provider_credentials` (Tenant Scope: `GLOBAL` | Retention: `RET-CLINICAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Credential evidence ID |
| `lab_id` | `UUID` | NO | `FK` | `INTERNAL` | Associated partner lab |
| `practitioner_user_id` | `UUID` | YES | `FK` | `INTERNAL` | Populated for individual MLS licences |
| `credential_type` | `TEXT` | NO | — | `INTERNAL` | `mlscn_facility` / `mlscn_mls_licence` / `iso_15189_eqa` / `qa_audit` (`FR-021`) |
| `licence_ref` | `TEXT` | NO | — | `INTERNAL` | Issuing body licence/certificate ref |
| `evidence_storage_ref` | `TEXT` | NO | — | `INTERNAL` | Private encrypted object-storage ref |
| `expires_on` | `DATE` | NO | — | `INTERNAL` | Expiry gating operational readiness (`FR-022`) |
| `verification_status` | `TEXT` | NO | — | `INTERNAL` | `pending` / `verified` / `rejected` / `expired` / `suspended` |
| `verified_by_user_id` / `verified_at_utc` | `UUID` / `TIMESTAMPTZ` | YES | `FK` | `INTERNAL` | Verifier accountability |

---

## 7. Module 6 — Scheduling (`M06`)

### 7.1 `slot_templates` (Tenant Scope: `TENANT` | Retention: `RET-OPERATIONAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Template ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `lab_location_id` | `UUID` | NO | `FK` | `INTERNAL` | Partner branch |
| `day_of_week` | `SMALLINT` | NO | — | `INTERNAL` | `1..7` (ISO weekday) |
| `start_time_local` / `end_time_local` | `TIME` | NO | — | `INTERNAL` | Local `Africa/Lagos` hours (`FR-024`) |
| `slot_duration_min` / `buffer_min` | `INT` | NO | — | `INTERNAL` | Slot granularity |
| `default_capacity` | `INT` | NO | — | `INTERNAL` | Max concurrent bookings per slot |
| `blackout_dates` | `DATE[]` | NO | — | `INTERNAL` | Holidays / unavailable dates |

### 7.2 `appointment_slots` (Tenant Scope: `TENANT` | Retention: `RET-OPERATIONAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Slot ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `slot_template_id` | `UUID` | YES | `CFK` | `INTERNAL` | Originating template |
| `lab_location_id` | `UUID` | NO | `FK` | `INTERNAL` | Assigned branch |
| `slot_start_utc` / `slot_end_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | UTC interval |
| `capacity` | `INT` | NO | — | `INTERNAL` | Hard cap (`> 0`) |
| `booked_count` | `INT` | NO | — | `INTERNAL` | `CHECK (booked_count >= 0 AND booked_count <= capacity)` (`FR-025`) |
| `status` | `TEXT` | NO | — | `INTERNAL` | `open` / `full` / `blocked` |

### 7.3 `appointments` (Tenant Scope: `TENANT` | Retention: `RET-OPERATIONAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Appointment ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `slot_id` | `UUID` | NO | `CFK` | `INTERNAL` | Reserved slot |
| `student_id` | `UUID` | NO | `CFK` | `INTERNAL` | Booked student |
| `screening_order_id` | `UUID` | NO | `CFK` | `INTERNAL` | Linked order (partial unique where active!) |
| `rescheduled_from_id` | `UUID` | YES | `CFK` | `INTERNAL` | Previous appointment lineage (`FR-026`) |
| `status` | `TEXT` | NO | — | `INTERNAL` | `booked` / `rescheduled` / `cancelled` / `attended` / `no_show` (`FR-027`) |
| `checked_in_by_user_id` / `checked_in_at_utc` | `UUID` / `TIMESTAMPTZ` | YES | `FK` | `INTERNAL` | Check-in desk audit |
| `version` | `INT` | NO | — | `INTERNAL` | Optimistic lock |

---

## 8. Module 7 — Screening Coordination (`M07`)

### 8.1 `screening_orders` (Tenant Scope: `TENANT` | Retention: `RET-CLINICAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Order ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `student_id` | `UUID` | NO | `CFK` | `INTERNAL` | Subject student |
| `programme_version_id` | `UUID` | NO | `CFK` | `INTERNAL` | Pinned immutable rules (`FR-029`) |
| `authorisation_id` | `UUID` | NO | `CFK` | `INTERNAL` | Required consent/lawful-basis row (`FR-018`) |
| `invoice_id` | `UUID` | YES | `CFK` | `FINANCIAL` | Payment or waiver invoice ref |
| `assigned_lab_id` | `UUID` | YES | `FK` | `INTERNAL` | Primary collection/testing lab |
| `confirmatory_lab_id` | `UUID` | YES | `FK` | `INTERNAL` | Assigned referral lab (`FR-033`) |
| `current_stage` | `TEXT` | NO | — | `INTERNAL` | Mirrors canonical 9-stage lifecycle (`UX-005`) |
| `is_synthetic` | `BOOLEAN` | NO | — | `INTERNAL` | Explicit demo/test marker |
| `version` | `INT` | NO | — | `INTERNAL` | Optimistic lock |
| `created_at_utc` / `updated_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | UTC timestamps |

### 8.2 `specimens` (Tenant Scope: `TENANT` | Retention: `RET-CLINICAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Specimen record ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `screening_order_id` | `UUID` | NO | `CFK` | `INTERNAL` | Parent order |
| `specimen_code` | `TEXT` | NO | `UK` | `INTERNAL` | **Pseudonymised non-PII barcode** (e.g., `AC-7K4M-9X2P`, zero PII!) (`FR-030`) |
| `collection_status` | `TEXT` | NO | — | `INTERNAL` | `pending` / `collected` / `rejected` / `recollection_required` (`FR-031`) |
| `rejection_reason_code` | `TEXT` | YES | — | `INTERNAL` | Structured quality code (no punitive label) |
| `collected_at_utc` / `collected_by_user_id` | `TIMESTAMPTZ` / `UUID` | YES | `FK` | `INTERNAL` | Desk collector audit |

### 8.3 `chain_of_custody_events` (Tenant Scope: `TENANT` | Retention: `RET-CLINICAL` | **Append-Only**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Custody event ID |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `specimen_id` | `UUID` | NO | `CFK` | `INTERNAL` | Pseudonymised specimen |
| `event_type` | `TEXT` | NO | — | `INTERNAL` | `collected` / `sealed` / `dispatched` / `received_primary` / `dispatched_referral` / `received_referral` / `exception_flagged` (`FR-032`) |
| `from_lab_id` / `to_lab_id` | `UUID` | YES | `FK` | `INTERNAL` | Custody transfer endpoints |
| `handler_ref` | `TEXT` | YES | — | `INTERNAL` | Courier/batch seal reference |
| `condition_note` | `TEXT` | YES | — | `INTERNAL` | Integrity observation |
| `actor_user_id` / `correlation_id` | `UUID` | NO | `FK` | `INTERNAL` | Accountability & trace |
| `recorded_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Immutable event time |

### 8.4 `screening_state_events` (Tenant Scope: `TENANT` | Retention: `RET-AUDIT` | **Append-Only**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Transition ID |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `screening_order_id` | `UUID` | NO | `CFK` | `INTERNAL` | Affected order |
| `prior_state` / `new_state` | `TEXT` | NO | — | `INTERNAL` | Validated server-side transition pair (`UX-005` §1) |
| `actor_user_id` / `actor_role` | `UUID` / `TEXT` | NO | — | `INTERNAL` | User or `SYSTEM_WEBHOOK` |
| `source` | `TEXT` | NO | — | `INTERNAL` | `web_portal` / `ops_console` / `psp_webhook` / `worker_job` / `api` |
| `reason_code` / `note` | `TEXT` | YES | — | `INTERNAL` | Redacted reason (zero clinical values!) |
| `policy_version_id` / `correlation_id` | `UUID` | NO | — | `INTERNAL` | Rule snapshot & trace ID |
| `occurred_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Immutable timestamp |

---

## 9. Module 8 — Results (`M08`)

### 9.1 `results` (Tenant Scope: `TENANT` | Retention: `RET-CLINICAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Result container ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `screening_order_id` | `UUID` | NO | `CFK` | `INTERNAL` | Originating order |
| `specimen_id` | `UUID` | NO | `CFK` | `INTERNAL` | Tested specimen |
| `parent_result_id` | `UUID` | YES | `CFK` | `INTERNAL` | Links confirmatory record back to preliminary (`FR-037`) |
| `result_stage` | `TEXT` | NO | — | `INTERNAL` | `preliminary` / `confirmatory` |
| `lab_id` | `UUID` | NO | `FK` | `INTERNAL` | Performing independent lab |
| `status` | `TEXT` | NO | — | `INTERNAL` | `draft` / `pending_auth` / `authorised` / `released` / `amended` |

### 9.2 `result_versions` (Tenant Scope: `TENANT` | Retention: `RET-CLINICAL` | **Append-Only**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `SENSITIVE_HEALTH` | Immutable version ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `result_id` | `UUID` | NO | `CFK` | `INTERNAL` | Parent `results` |
| `version_number` | `INT` | NO | `UK` (w/ result) | `INTERNAL` | Monotonic version (`FR-038`) |
| `supersedes_version_id` | `UUID` | YES | `CFK` | `INTERNAL` | Prior version preserved untouched |
| `assay_method` | `TEXT` | NO | — | `SENSITIVE_HEALTH` | e.g., `immunoassay_panel`, `gc_ms`, `lc_ms_ms` |
| `outcome_code` | `TEXT` | NO | — | `SENSITIVE_HEALTH` | Preliminary: `negative`/`presumptive_positive`/`invalid`/`inconclusive`; Confirmatory: `confirmed_negative`/`confirmed_positive`/`inconclusive` (`FR-035`) |
| `structured_payload_json` | `JSONB` | NO | — | `SENSITIVE_HEALTH` | Analyte details (RLS-gated; never logged/emailed!) |
| `correction_reason_code` | `TEXT` | YES | — | `SENSITIVE_HEALTH` | Mandatory when `version_number > 1` |
| `entered_by_user_id` | `UUID` | NO | `FK` | `INTERNAL` | Entry technician (`FR-034`) |
| `authoriser_user_id` | `UUID` | YES | `FK` | `INTERNAL` | Credentialed MLS primary sign-off (`FR-036`) |
| `secondary_authoriser_user_id` | `UUID` | YES | `FK` | `INTERNAL` | Dual-control second MLS (distinct from entry!) |
| `is_current` | `BOOLEAN` | NO | — | `INTERNAL` | Derived via latest version rule (no mutation of payload) |
| `recorded_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Immutable timestamp |

### 9.3 `result_releases` (Tenant Scope: `TENANT` | Retention: `RET-CLINICAL` | **Append-Only**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Release audit ID |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `result_version_id` | `UUID` | NO | `CFK` | `SENSITIVE_HEALTH` | Authorised version released |
| `recipient_type` | `TEXT` | NO | — | `INTERNAL` | `student` / `authorised_uni_clinical` (`FR-039`) |
| `recipient_user_id` | `UUID` | NO | `FK` | `INTERNAL` | Permitted recipient |
| `policy_basis_ref` | `UUID` | NO | — | `INTERNAL` | Pinned `programme_version_id` authorising release |
| `released_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Release timestamp |

---

## 10. Module 9 — Finance (`M09`)

### 10.1 `chart_of_accounts` (Tenant Scope: `GLOBAL` | Retention: `RET-FINANCIAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `FINANCIAL` | Account ID |
| `account_code` | `TEXT` | NO | `UK` | `FINANCIAL` | Canonical GL code (e.g., `1010`, `2010`, `4010` — see [`FINANCIAL_LEDGER_DESIGN.md`](FINANCIAL_LEDGER_DESIGN.md)) |
| `account_name` | `TEXT` | NO | — | `FINANCIAL` | Descriptive title |
| `account_type` | `TEXT` | NO | — | `FINANCIAL` | `asset` / `liability` / `equity` / `revenue` / `contra_revenue` / `expense` |
| `normal_balance` | `TEXT` | NO | — | `FINANCIAL` | `DEBIT` / `CREDIT` |
| `is_pass_through` | `BOOLEAN` | NO | — | `FINANCIAL` | Flags ring-fenced lab/institution/confirmatory funds |

### 10.2 `fee_schedules` (Tenant Scope: `TENANT` | Retention: `RET-FINANCIAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `FINANCIAL` | Schedule version ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `programme_version_id` | `UUID` | NO | `CFK` | `INTERNAL` | Contracted programme version (`FR-040`) |
| `version_number` | `INT` | NO | `UK` | `FINANCIAL` | Effective-dated version (no AE-FUNAI defaults!) |
| `currency_code` | `CHAR(3)` | NO | — | `FINANCIAL` | Default `'NGN'` |
| `gross_amount_kobo` | `BIGINT` | NO | — | `FINANCIAL` | Integer kobo (`>= 0`) |
| `gateway_fee_bearer` | `TEXT` | NO | — | `FINANCIAL` | `payer` / `platform` / `institution` / `deducted_from_gross` |
| `tax_rule_json` | `JSONB` | NO | — | `FINANCIAL` | Effective-dated VAT/WHT config (tax-counsel verified) |
| `lab_share_kobo` / `ally_share_kobo` / `institution_share_kobo` / `confirmatory_pool_kobo` | `BIGINT` | YES | — | `FINANCIAL` | Fixed kobo splits (or matching `*_bps` summing to `10000`) |
| `effective_from_utc` / `effective_to_utc` | `TIMESTAMPTZ` | NO / YES | — | `FINANCIAL` | Validity window |
| `status` | `TEXT` | NO | — | `FINANCIAL` | `draft` / `active` / `superseded` |
| `approved_by_user_id` | `UUID` | YES | `FK` | `INTERNAL` | Maker-checker sign-off |

### 10.3 `invoices` (Tenant Scope: `TENANT` | Retention: `RET-FINANCIAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `FINANCIAL` | Invoice ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `student_id` | `UUID` | NO | `CFK` | `INTERNAL` | Billed participant |
| `fee_schedule_id` | `UUID` | NO | `CFK` | `FINANCIAL` | Pinned fee snapshot (`FR-041`) |
| `invoice_number` | `TEXT` | NO | `UK` (w/ tenant) | `FINANCIAL` | Human-readable opaque receipt number |
| `currency_code` | `CHAR(3)` | NO | — | `FINANCIAL` | `'NGN'` |
| `gross_amount_kobo` | `BIGINT` | NO | — | `FINANCIAL` | Server-calculated gross |
| `waiver_amount_kobo` | `BIGINT` | NO | — | `FINANCIAL` | Authorised subsidy/waiver (`>= 0`) |
| `waiver_funding_source` | `TEXT` | YES | — | `FINANCIAL` | Institution/sponsor ref (hidden from lab desk) |
| `total_due_kobo` | `BIGINT` | NO | — | `FINANCIAL` | Derived server-side (`>= 0`) |
| `status` | `TEXT` | NO | — | `FINANCIAL` | `pending` / `verification_pending` / `paid` / `waived` / `partially_refunded` / `refunded` / `cancelled` |
| `version` | `INT` | NO | — | `INTERNAL` | Optimistic lock |

### 10.4 `payment_transactions` (Tenant Scope: `TENANT` | Retention: `RET-FINANCIAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `FINANCIAL` | Transaction attempt ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `invoice_id` | `UUID` | NO | `CFK` | `FINANCIAL` | Target invoice |
| `idempotency_key` | `TEXT` | NO | `UK` (w/ tenant) | `INTERNAL` | Prevents double checkout/settlement (`FR-041`) |
| `provider_code` | `TEXT` | NO | — | `FINANCIAL` | `paystack` / `monnify` / `flutterwave` / `remita` / `bank_transfer` |
| `provider_reference` | `TEXT` | NO | `UK` (w/ provider) | `FINANCIAL` | Gateway reference / RRR |
| `channel` | `TEXT` | YES | — | `FINANCIAL` | `card_hosted` / `bank_transfer` / `reserved_va` / `ussd` (**zero PAN/CVV!**) |
| `amount_kobo` / `gateway_fee_kobo` / `gateway_vat_kobo` | `BIGINT` | NO | — | `FINANCIAL` | Verified kobo breakdown |
| `status` | `TEXT` | NO | — | `FINANCIAL` | `initiated` / `verification_pending` / `verified_paid` / `failed` / `reversed` |
| `verified_via` | `TEXT` | YES | — | `FINANCIAL` | `signed_webhook` / `s2s_verify` (never `browser_redirect`!) (`FR-042`) |
| `settled_at_utc` | `TIMESTAMPTZ` | YES | — | `FINANCIAL` | Gateway verification timestamp |

### 10.5 `webhook_events` (Tenant Scope: `GLOBAL/TENANT` | Retention: `RET-FINANCIAL` | **Append-Only**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Event row ID |
| `provider_code` | `TEXT` | NO | `UK` (w/ event_id) | `FINANCIAL` | PSP identifier |
| `provider_event_id` | `TEXT` | NO | `UK` (w/ provider) | `FINANCIAL` | Replay-protection deduplication key (`NFR-011`) |
| `signature_valid` | `BOOLEAN` | NO | — | `INTERNAL` | Cryptographic HMAC check result |
| `event_type` | `TEXT` | NO | — | `FINANCIAL` | e.g., `charge.success`, `refund.processed` |
| `payload_sha256` | `TEXT` | NO | — | `INTERNAL` | Integrity digest |
| `payload_redacted_json` | `JSONB` | NO | — | `FINANCIAL` | Sanitised body (zero raw auth headers/tokens/card PAN) |
| `processing_status` | `TEXT` | NO | — | `INTERNAL` | `received` / `processed` / `duplicate_ignored` / `rejected_signature` / `failed` |
| `received_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Immutable receipt timestamp |

### 10.6 `ledger_journals` (Tenant Scope: `TENANT` | Retention: `RET-FINANCIAL` | **Immutable Once Posted**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `FINANCIAL` | Journal ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `journal_number` | `TEXT` | NO | `UK` (w/ tenant) | `FINANCIAL` | Sequential/opaque ref |
| `source_event_type` / `source_event_id` | `TEXT` / `UUID` | NO | `UK` (w/ tenant) | `FINANCIAL` | Idempotency guard (`payment_verified`, `refund_posted`, `payout_settled`) |
| `reversal_of_journal_id` | `UUID` | YES | `CFK` | `FINANCIAL` | Links compensating reversal to original (`FR-043`) |
| `currency_code` | `CHAR(3)` | NO | — | `FINANCIAL` | `'NGN'` |
| `description` | `TEXT` | NO | — | `FINANCIAL` | Non-PHI accounting narrative |
| `status` | `TEXT` | NO | — | `FINANCIAL` | `draft` → `posted` (immutable thereafter!) |
| `posted_by_user_id` / `posted_at_utc` | `UUID` / `TIMESTAMPTZ` | YES | `FK` | `INTERNAL` | Posting actor & UTC timestamp |

### 10.7 `ledger_entries` (Tenant Scope: `TENANT` | Retention: `RET-FINANCIAL` | **Append-Only**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `FINANCIAL` | Entry line ID |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `journal_id` | `UUID` | NO | `CFK` | `FINANCIAL` | Parent `ledger_journals` |
| `account_id` | `UUID` | NO | `FK` | `FINANCIAL` | `chart_of_accounts.id` |
| `entry_side` | `TEXT` | NO | — | `FINANCIAL` | `DEBIT` / `CREDIT` |
| `amount_kobo` | `BIGINT` | NO | — | `FINANCIAL` | Strictly `> 0` (`BIGINT` minor units) |
| `component_code` | `TEXT` | NO | — | `FINANCIAL` | Canonical 8-component taxonomy (`BUS-006`: `GROSS_AMOUNT`, `TAXES_LEVIES`, `GATEWAY_FEE`, `LAB_PAYABLE`, `ALLY_CARE_FEE`, `INSTITUTION_ALLOCATION`, `REFUNDS_ADJUSTMENTS`, `NET_SETTLEMENT`) |
| `counterparty_type` / `counterparty_id` | `TEXT` / `UUID` | YES | — | `FINANCIAL` | e.g., `partner_lab` / `lab.id` for sub-ledger payables |
| `posted_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Immutable timestamp |

### 10.8 `refund_requests` (Tenant Scope: `TENANT` | Retention: `RET-FINANCIAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `FINANCIAL` | Refund ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `payment_transaction_id` | `UUID` | NO | `CFK` | `FINANCIAL` | Original verified payment |
| `refund_type` | `TEXT` | NO | — | `FINANCIAL` | `partial` / `full` (`FR-044`) |
| `refund_amount_kobo` | `BIGINT` | NO | — | `FINANCIAL` | `> 0`, cumulative `<= original amount` |
| `reason_code` / `notes` | `TEXT` | NO | — | `FINANCIAL` | Redacted justification |
| `maker_user_id` / `checker_user_id` | `UUID` | NO / YES | `FK` | `INTERNAL` | Dual-control (`checker <> maker`!) |
| `reversal_journal_id` | `UUID` | YES | `CFK` | `FINANCIAL` | Linked posted reversal journal |
| `provider_refund_ref` | `TEXT` | YES | — | `FINANCIAL` | PSP refund reference |
| `status` | `TEXT` | NO | — | `FINANCIAL` | `pending_approval` / `approved` / `processing` / `completed` / `rejected` / `failed` |

### 10.9 `settlement_batches` (Tenant Scope: `TENANT` | Retention: `RET-FINANCIAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `FINANCIAL` | Batch ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `batch_type` | `TEXT` | NO | — | `FINANCIAL` | `reconciliation_run` / `lab_payout` / `institution_payout` / `ally_fee_sweep` |
| `counterparty_type` / `counterparty_id` | `TEXT` / `UUID` | YES | — | `FINANCIAL` | Payout target |
| `period_start_utc` / `period_end_utc` | `TIMESTAMPTZ` | NO | — | `FINANCIAL` | Reconciled window |
| `provider_code` | `TEXT` | YES | — | `FINANCIAL` | PSP statement source |
| `gross_total_kobo` / `fee_total_kobo` / `net_settlement_kobo` | `BIGINT` | NO | — | `FINANCIAL` | Reconciled kobo totals |
| `variance_kobo` | `BIGINT` | NO | — | `FINANCIAL` | Must equal `0` before payout release! |
| `bank_transfer_ref` | `TEXT` | YES | — | `FINANCIAL` | Disbursed NIBSS/bank reference |
| `maker_user_id` / `checker_user_id` | `UUID` | NO / YES | `FK` | `INTERNAL` | Dual-control payout approval |
| `status` | `TEXT` | NO | — | `FINANCIAL` | `open` / `exceptions_found` / `balanced` / `approved_payout` / `settled` |

### 10.10 `reconciliation_exceptions` (Tenant Scope: `TENANT` | Retention: `RET-FINANCIAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `FINANCIAL` | Exception ID |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `settlement_batch_id` | `UUID` | NO | `CFK` | `FINANCIAL` | Parent recon run |
| `payment_transaction_id` | `UUID` | YES | `CFK` | `FINANCIAL` | Linked internal txn (if matched) |
| `exception_category` | `TEXT` | NO | — | `FINANCIAL` | `missing_webhook` / `duplicate_webhook` / `amount_mismatch` / `fee_variance` / `delayed_settlement` / `chargeback_dispute` (`DAT-009`) |
| `variance_kobo` | `BIGINT` | NO | — | `FINANCIAL` | Signed discrepancy |
| `severity` | `TEXT` | NO | — | `INTERNAL` | `low` / `medium` / `high` / `critical` |
| `resolution_journal_id` | `UUID` | YES | `CFK` | `FINANCIAL` | Compensating journal if adjusted |
| `status` | `TEXT` | NO | — | `FINANCIAL` | `open` / `investigating` / `pending_approval` / `resolved` / `escalated` |

---

## 11. Module 10 — Communications (`M10`)

### 11.1 `notification_templates` (Tenant Scope: `GLOBAL/TENANT` | Retention: `RET-AUDIT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Template ID |
| `tenant_id` | `UUID` | YES | `FK` | `INTERNAL` | `NULL` for platform defaults |
| `template_key` | `TEXT` | NO | — | `INTERNAL` | e.g., `result_update_available` (`FR-045`) |
| `channel` | `TEXT` | NO | — | `INTERNAL` | `in_app` / `email` / `sms` |
| `version_number` | `INT` | NO | — | `INTERNAL` | Versioned copy |
| `body_template` | `TEXT` | NO | — | `PUBLIC` | Privacy-safe copy (**zero PHI/result/token placeholders!**) |
| `is_mandatory` | `BOOLEAN` | NO | — | `INTERNAL` | Security/legal notices cannot be opted out |

### 11.2 `notification_deliveries` (Tenant Scope: `TENANT` | Retention: `RET-OPERATIONAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Delivery log ID |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `template_id` | `UUID` | NO | `FK` | `INTERNAL` | Rendered version |
| `recipient_user_id` | `UUID` | NO | `FK` | `INTERNAL` | Target user |
| `destination_masked` | `TEXT` | NO | — | `PII` | Masked email/phone (`e***@domain`, `+234***1234`) |
| `channel` / `provider_code` / `provider_msg_ref` | `TEXT` | NO / YES / YES | — | `INTERNAL` | Telecom/email delivery ref (`FR-046`) |
| `status` | `TEXT` | NO | — | `INTERNAL` | `queued` / `sent` / `delivered` / `bounced` / `dnd_blocked` / `dlq` |
| `attempt_count` | `INT` | NO | — | `INTERNAL` | Bounded retry counter |
| `correlation_id` | `UUID` | NO | — | `INTERNAL` | End-to-end trace |

---

## 12. Module 11 — Dashboards & Reports (`M11`)

### 12.1 `async_exports` (Tenant Scope: `TENANT` | Retention: `RET-OPERATIONAL`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Export job ID |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `requested_by_user_id` | `UUID` | NO | `FK` | `INTERNAL` | Requester (re-checked at download!) (`FR-051`) |
| `export_type` | `TEXT` | NO | — | `INTERNAL` | `uni_aggregate_csv` / `finance_ledger_csv` / `qa_audit_csv` |
| `filter_params_json` | `JSONB` | NO | — | `INTERNAL` | Bounded filter snapshot |
| `suppression_floor_k` | `INT` | NO | — | `INTERNAL` | Privacy floor applied (`FR-049`) |
| `file_storage_ref` | `TEXT` | YES | — | `INTERNAL` | Private KMS-encrypted blob key |
| `is_synthetic` | `BOOLEAN` | NO | — | `INTERNAL` | Watermark marker |
| `download_expires_at_utc` | `TIMESTAMPTZ` | YES | — | `INTERNAL` | Short-lived signed URL window |
| `status` | `TEXT` | NO | — | `INTERNAL` | `queued` / `running` / `ready` / `expired` / `denied_revoked` / `failed` |

---

## 13. Module 12 — Quality, Support & Audit (`M12`)

### 13.1 `audit_events` (Tenant Scope: `TENANT` / nullable for global auth | Retention: `RET-AUDIT` | **Append-Only**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Audit row ID |
| `tenant_id` | `UUID` | YES | `FK` | `INTERNAL` | Institution tenant (NULL only for pre-tenant login failures) |
| `actor_user_id` / `actor_role` | `UUID` / `TEXT` | YES / NO | — | `INTERNAL` | Who performed action (`FR-052`) |
| `action_code` | `TEXT` | NO | — | `INTERNAL` | Canonical verb (e.g., `RESULT_VIEWED`, `ROLE_GRANTED`, `EXPORT_DOWNLOADED`, `BREAK_GLASS_USED`) |
| `entity_type` / `entity_id` | `TEXT` / `UUID` | NO | — | `INTERNAL` | Opaque resource ref |
| `purpose_code` | `TEXT` | YES | — | `INTERNAL` | Mandatory for `UNI_CLINICAL` student-level views (`FR-050`) |
| `diff_redacted_json` | `JSONB` | YES | — | `INTERNAL` | Redacted metadata (**zero raw result payloads, passwords, or tokens!**) |
| `correlation_id` | `UUID` | NO | — | `INTERNAL` | Distributed trace link (`NFR-005`) |
| `occurred_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Immutable UTC timestamp |

### 13.2 `outbox_events` (Tenant Scope: `TENANT` | Retention: `RET-OPERATIONAL` | **Immutable Payload**)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Event ID |
| `tenant_id` | `UUID` | YES | `FK` | `INTERNAL` | Tenant scope |
| `event_type` | `TEXT` | NO | — | `INTERNAL` | e.g., `order.payment_verified`, `result.updated` |
| `payload_json` | `JSONB` | NO | — | `INTERNAL` | Opaque IDs only (**zero PHI/secrets in queue payloads!**) |
| `correlation_id` | `UUID` | NO | — | `INTERNAL` | Trace propagation |
| `status` | `TEXT` | NO | — | `INTERNAL` | `pending` / `retry_scheduled` / `published` / `dlq` |
| `attempt_count` | `INT` | NO | — | `INTERNAL` | Bounded retries |
| `next_retry_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Backoff + jitter schedule |

### 13.3 `support_tickets` (Tenant Scope: `TENANT` | Retention: `RET-AUDIT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Ticket ID (`UNIQUE(tenant_id, id)`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Institution tenant |
| `requester_user_id` | `UUID` | NO | `FK` | `INTERNAL` | Opening user (`FR-053`) |
| `screening_order_id` | `UUID` | YES | `CFK` | `INTERNAL` | Opaque link (no result value shown to general desk!) |
| `category` | `TEXT` | NO | — | `INTERNAL` | `payment_issue` / `booking_help` / `lab_exception` / `result_dispute_appeal` / `privacy_query` |
| `is_confidential_clinical` | `BOOLEAN` | NO | — | `INTERNAL` | Blocks general Ops helpdesk visibility when `true` |
| `summary_redacted` | `TEXT` | NO | — | `PII` | Requester issue text (PHI-restricted) |
| `assigned_role` / `assigned_user_id` | `TEXT` / `UUID` | YES | — | `INTERNAL` | Routing queue |
| `sla_due_at_utc` | `TIMESTAMPTZ` | NO | — | `INTERNAL` | Escalation target |
| `status` | `TEXT` | NO | — | `INTERNAL` | `open` / `in_review` / `awaiting_lab` / `resolved` / `closed` |
| `version` | `INT` | NO | — | `INTERNAL` | Optimistic lock |

### 13.4 `quality_incidents_capas` (Tenant Scope: `TENANT` | Retention: `RET-AUDIT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | CAPA ID |
| `tenant_id` | `UUID` | YES | `FK` | `INTERNAL` | Nullable for cross-tenant lab EQA failure |
| `lab_id` | `UUID` | YES | `FK` | `INTERNAL` | Affected partner lab (`FR-054`) |
| `incident_type` | `TEXT` | NO | — | `INTERNAL` | `specimen_rejection_spike` / `tat_sla_breach` / `eqa_failure` / `privacy_incident` / `security_event` |
| `severity` | `TEXT` | NO | — | `INTERNAL` | `low` / `medium` / `high` / `critical` |
| `root_cause` / `corrective_action` | `TEXT` | YES | — | `INTERNAL` | Redacted QA findings |
| `closure_evidence_ref` | `TEXT` | YES | — | `INTERNAL` | Private object storage evidence key |
| `owner_user_id` / `verifier_user_id` | `UUID` | NO / YES | `FK` | `INTERNAL` | Assignment & independent closure sign-off |
| `due_date` | `DATE` | NO | — | `INTERNAL` | Overdue alert target |
| `status` | `TEXT` | NO | — | `INTERNAL` | `open` / `investigating` / `action_pending` / `verification` / `closed` |

### 13.5 `break_glass_requests` (Tenant Scope: `TENANT` | Retention: `RET-AUDIT`)
| Column | Type | Null | Keys | Class | Description |
|---|---|---|---|---|---|
| `id` | `UUID` | NO | `PK` | `INTERNAL` | Grant ID (`app.break_glass_grant_id`) (`FR-055`) |
| `tenant_id` | `UUID` | NO | `FK` | `INTERNAL` | Target tenant |
| `target_entity_type` / `target_entity_id` | `TEXT` / `UUID` | NO | — | `INTERNAL` | Scoped single record only (no blanket access!) |
| `requester_user_id` | `UUID` | NO | `FK` | `INTERNAL` | Internal Ops/QA requester |
| `approver_user_id` | `UUID` | YES | `FK` | `INTERNAL` | Distinct Security/QA approver (`approver <> requester`) |
| `justification_code` / `justification_note` | `TEXT` | NO | — | `INTERNAL` | Mandatory emergency/support reason |
| `expires_at_utc` | `TIMESTAMPTZ` | YES | — | `INTERNAL` | Short auto-expiring TTL (e.g., 15–60 min `PROPOSED`) |
| `post_review_completed_at_utc` | `TIMESTAMPTZ` | YES | — | `INTERNAL` | Mandatory QA/Security post-incident review |
| `status` | `TEXT` | NO | — | `INTERNAL` | `requested` / `approved_active` / `denied` / `expired` / `reviewed` |

---

## 14. Explicitly Prohibited Columns Verification Checklist

- [x] **Zero** `card_number`, `pan`, `cvv`, `cvc`, `pin`, `card_expiry`, or raw track data columns.
- [x] **Zero** plaintext `password`, `otp_code`, `totp_secret`, `api_key`, or `webhook_secret` columns.
- [x] **Zero** `student_matric` / `student_name` inside `specimens.specimen_code`.
- [x] **Zero** `expelled`, `admission_denied`, `disciplinary_action`, or `clearance_blocked` columns anywhere in `results`, `result_versions`, `screening_orders`, or `students`.
- [x] **Zero** `outcome_multiplier`, `positive_bonus_kobo`, or `result_linked_fee` columns anywhere in `fee_schedules`, `invoices`, or `ledger_*`.
- [x] **Zero** hardcoded AE-FUNAI `3000000` kobo (`₦30,000`) or `30/70` defaults in schema definitions.
