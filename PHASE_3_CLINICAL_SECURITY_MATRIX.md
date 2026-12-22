# AP Care — Phase 3 Clinical Security & RLS Matrix (All 27 Operational Tables)

**Migrations Covered:** `0001_phase1_foundations.sql` through `0005_phase3_clinical_safety.sql`  
**Verification Date:** `2026-12-22` (Live PostgreSQL 16 via Docker Compose `127.0.0.1:55432`)  
**Verified `FORCE RLS` Count:** **`27 / 27`** operational tables (`schema_migrations` excluded — zero runtime grants)  
**RLS Graph Topology:** **Strictly acyclic** (zero `42P17` recursion risk via immutable denormalized `student_user_id` ownership column on `appointments`, `screening_orders`, and `results`)

---

## 1. Phase 3 Tables, RLS Policies, Triggers & Grants (`0005`)

*(Phase 1/1b/2 tables #1–#21 remain active with `FORCE RLS` as documented in [`PHASE_2_SECURITY_AND_RLS_MATRIX.md`](PHASE_2_SECURITY_AND_RLS_MATRIX.md); updates to `students` and `appointments` are recorded in §2 below.)*

| # | Table | Classification | RLS / `FORCE RLS` | `ally_app_rw` Grants | Key Policy / Guard / DB Invariant |
|---|---|---|---|---|---|
| 22 | `screening_orders` | Tenant-scoped + Lab/Student-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | `STUDENT` matches `student_user_id = current_user_id`; `LAB_%` matches `assigned_lab_id` OR `confirmatory_lab_id`; Ops/QA/Uni-clinical scoped to active tenant. Composite `(tenant_id, id)` FKs to `students`, `programme_versions`, `student_authorisations`, `appointments`. Partial unique active order per student + programme version. |
| 23 | `specimens` | Tenant-scoped + Lab-scoped | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | `CHECK (specimen_code ~ '^SP-[A-Z0-9]{8,20}$')` enforces non-PII pseudonymised barcode format. `LAB_%` sees/updates ONLY specimens linked to assigned/confirmatory `screening_orders`. Structured `rejection_reason_code` `CHECK`. |
| 24 | `chain_of_custody_events` | Tenant-scoped (append-only) | `true` / `true` | **`SELECT, INSERT` ONLY** *(no `UPDATE`/`DELETE`)* | **`trg_coc_events_immutable`** (`fn_reject_mutation`) rejects all `UPDATE`/`DELETE`. `LAB_%` insert restricted to own `partner_lab_id` & `actor_user_id = current_user_id`. |
| 25 | `results` | Tenant-scoped + Clinical-restricted | `true` / `true` | `SELECT, INSERT, UPDATE` *(no `DELETE`)* | **`trg_results_dual_control_sod`** rejects `primary_authoriser_user_id = secondary_authoriser_user_id` (`42501 DUAL_CONTROL_VIOLATION`). `CHECK` requires `confirmatory_method` (`gc_ms`/`lc_ms_ms`) iff `stage = 'confirmatory'`. Zero rows for `UNI_PROG_ADMIN`, `UNI_FINANCE_OBSERVER`, `OPS_FINANCE`, `OPS_ONBOARDING`, `LAB_RECEPTION`, and Ops without `app.break_glass_grant_id`. |
| 26 | `result_versions` | Tenant-scoped (append-only + Clinical-restricted) | `true` / `true` | **`SELECT, INSERT` ONLY** *(no `UPDATE`/`DELETE`)* | **`trg_result_versions_immutable`** (`fn_reject_mutation`). **`chk_result_versions_outcome_taxonomy`** forbids definitive outcomes on `preliminary` stage even under `SYSTEM_WORKER`. `chk_result_versions_parent_required` enforces `parent_version_id` on every `v > 1` amendment. SQL-level zero-row isolation verified live for 6 non-clinical/no-Break-Glass roles. |
| 27 | `result_releases` | Tenant-scoped (append-only) | `true` / `true` | **`SELECT, INSERT` ONLY** *(no `UPDATE`/`DELETE`)* | **`trg_result_releases_immutable`** (`fn_reject_mutation`). `STUDENT` sees only `recipient_scope = 'student'` for own `results.student_user_id`. |

---

## 2. Updated Phase 2 Tables (`P2-RLS-1` Closure)

| Table | Change in `0005` | Security Benefit |
|---|---|---|
| `student_authorisations` | Added `UNIQUE (tenant_id, id)` (`uq_student_authorisations_tenant_id_id`) | Enables mathematical composite FK binding from `screening_orders` preventing cross-tenant authorisation linking. |
| `appointments` | Added `student_user_id UUID REFERENCES users(id)` (backfilled from `students.user_id`) + rewritten RLS using `student_user_id = current_user_id` | Eliminates `appointments → students` RLS dependency, keeping the entire RLS graph strictly acyclic. |
| `students` | Dropped `OR user_id IS NULL` for `STUDENT`; restricted `LAB_%` to `EXISTS` in `appointments` OR `screening_orders` matching `app.current_lab_id` | **Closes `P2-RLS-1`:** Students cannot enumerate unclaimed roster rows directly via SQL; unassigned labs cannot read unrelated students. Verified live in PG16. |

---

## 3. Clinical Isolation Verification Matrix (Proven Live in PostgreSQL 16)

| Role | `result_versions` Rows (No Break-Glass) | `GET /api/v1/institution/students/:id/clinical-view` | Draft / Authorise Result |
|---|---:|---|---|
| `UNI_PROG_ADMIN` | **`0`** | `403 ERR_ACCESS_DENIED` | `403` |
| `UNI_FINANCE_OBSERVER` | **`0`** | `403 ERR_ACCESS_DENIED` | `403` |
| `OPS_SUPPORT` *(no Break-Glass)* | **`0`** | `403 ERR_ACCESS_DENIED` | `403` |
| `OPS_SUPER_ADMIN` *(no Break-Glass)* | **`0`** | `403 ERR_ACCESS_DENIED` | `403` |
| `OPS_FINANCE` | **`0`** | `403 ERR_ACCESS_DENIED` | `403` |
| `LAB_RECEPTION` | **`0`** | `403 ERR_ACCESS_DENIED` | `403` |
| `UNI_CLINICAL_AUTH_VIEWER` *(no header)* | released rows only (SQL) | `403 ERR_PURPOSE_REQUIRED` | `403` |
| `UNI_CLINICAL_AUTH_VIEWER` *(`X-Access-Purpose`)* | released rows only | `200` + immutable `RESULT_VIEWED` audit | `403` |
| `STUDENT` *(own released only)* | own released rows only | `403` (uses `/api/v1/student/results`) | `403` |
| `LAB_SCIENTIST_MLS` / `LAB_DIRECTOR_AUTH` *(assigned lab)* | assigned/confirmatory rows | `403` | Allowed (dual-control SoD + MFA + `FR-022` credential gate) |
| `LAB_DIRECTOR_AUTH` *(cross-lab)* | **`0`** | `403` | **`404`** anti-enum |
| `QA_AUDITOR` | tenant rows (audit remit) | `403` | `403` |

---

## 4. Non-Negotiable Clinical Safety Controls Verified

- **Zero automated adverse actions (`WNT-001`):** No expulsion, admission-denial, clearance-block, or disciplinary triggers exist anywhere in `M07` or `M08`.
- **Two-step confirmatory safeguard (`FR-033`, `FR-035`):** `presumptive_positive` is enforced by both domain validator and PG `CHECK` constraint; definitive labels (`positive`, `confirmed_positive`, `FAILED_TEST`, `drug_user`, `addicted`, `dirty`) are blocked on preliminary stage (`422 ERR_PRELIMINARY_LABEL_FORBIDDEN`).
- **Privacy-safe outbox events (`FR-045`):** Verified live that `outbox_events` payloads contain strictly `{ screeningOrderId, actionRequired: "review_portal_update" }` — zero outcomes, analytes, or PII.
- **Immutable history (`FR-038`):** Post-release amendment appends `v2` referencing `v1` via `parent_version_id`; `v1` remains permanently readable and immutable (`UPDATE`/`DELETE` revoked + trigger).
