# AP Care — Phase 5 Security, Runtime Hardening & 44-Table `FORCE RLS` Matrix

| Field | Value |
|---|---|
| **Document Scope** | Phase 5 (`0007_phase5_comms_exports_qa.sql`, `R-01`, `R-03`, `R-04`, `M10`–`M12`) |
| **PostgreSQL Engine** | PostgreSQL 16 (`127.0.0.1:55432`, 4 `NOBYPASSRLS` roles) |
| **Redis Engine** | Redis 7 (`127.0.0.1:6379`) |
| **Total Operational Tables Protected** | **44 / 44 (`relrowsecurity = true` AND `relforcerowsecurity = true`)** |
| **Runtime `DELETE` / `TRUNCATE` Grants** | **ZERO** on `ally_app_rw`, `ally_auth_svc`, and `ally_worker` |

---

## 1. Phase 5 New Operational Tables (`38`–`44` of `44`)

| # | Table | Classification | `FORCE RLS` | Key Policies / DB Triggers |
|---|---|---|---|---|
| 38 | `notification_templates` | Global versioned | **`true`** | Read by authenticated roles / `ally_worker`; write by `OPS_SUPER_ADMIN`, `OPS_ONBOARDING`, `SYSTEM_WORKER`. `trg_notification_templates_active_freeze` freezes active content. |
| 39 | `notifications` | Tenant-scoped (acyclic `recipient_user_id`) | **`true`** | `STUDENT` sees/updates own rows only; `OPS_SUPER_ADMIN`/`OPS_SUPPORT`/`QA_AUDITOR` inspect tenant DLQ; `ally_worker` delivers/retries. |
| 40 | `notification_preferences` | Tenant-scoped | **`true`** | User manages own channel flags; mandatory `security`/`legal` categories locked ON in `comms.policy.ts`. |
| 41 | `async_exports` | Tenant-scoped | **`true`** | Requester / `OPS_SUPER_ADMIN` / `QA_AUDITOR` / `ally_worker`; `suppression_floor_k >= 5` `CHECK`; short expiry + `SYNTHETIC` watermark. |
| 42 | `support_tickets` | Tenant-scoped (acyclic `requester_user_id`) | **`true`** | `chk_support_appeal_confidential`; `STUDENT` sees own rows; **`OPS_SUPPORT` strictly blocked from `is_confidential_clinical = true` at DB RLS layer**; `QA_AUDITOR` / `OPS_SUPER_ADMIN` / `UNI_CLINICAL_AUTH_VIEWER` / `LAB_DIRECTOR_AUTH` scoped by tenant. |
| 43 | `quality_incidents_capas` | Tenant-scoped | **`true`** | `QA_AUDITOR` / `OPS_SUPER_ADMIN` (+ `LAB_DIRECTOR_AUTH` scoped to `partner_lab_id`); `trg_capa_verifier_sod` blocks `verifier_user_id = owner_user_id` and requires `evidence_object_ref` on closure. |
| 44 | `break_glass_requests` | Tenant-scoped | **`true`** | `OPS_*` may insert requests; `QA_AUDITOR` / `OPS_SUPER_ADMIN` decide only where `requester_user_id <> app.current_user_id`; `trg_break_glass_sod` enforces Approver != Requester and `expires_at_utc > approved_at_utc`. |

*(Tables `1`–`37` remain unchanged and verified `FORCE RLS` in [`PHASE_4_FINANCIAL_SECURITY_MATRIX.md`](PHASE_4_FINANCIAL_SECURITY_MATRIX.md), [`PHASE_3_CLINICAL_SECURITY_MATRIX.md`](PHASE_3_CLINICAL_SECURITY_MATRIX.md), [`PHASE_2_SECURITY_AND_RLS_MATRIX.md`](PHASE_2_SECURITY_AND_RLS_MATRIX.md), and [`PHASE_1B_DATABASE_ACCESS_MATRIX.md`](PHASE_1B_DATABASE_ACCESS_MATRIX.md).)*

---

## 2. Database Role Separation (`NOBYPASSRLS`)

| Role | `SUPERUSER` | `CREATEDB` | `CREATEROLE` | `BYPASSRLS` | Phase 5 Additions |
|---|---|---|---|---|---|
| `ally_migrator` | `false` | `false` | `false` | `false` | DDL owner only |
| `ally_app_rw` | `false` | `false` | `false` | `false` | `SELECT, INSERT, UPDATE` on all 7 Phase 5 tables (zero `DELETE`/`TRUNCATE`) |
| `ally_auth_svc` | `false` | `false` | `false` | `false` | Unchanged; used for live `tenant_memberships` check during export download (`FR-051`) |
| `ally_worker` | `false` | `false` | `false` | `false` | `SELECT, INSERT, UPDATE` on `notifications`, `async_exports`, `break_glass_requests`; `SELECT` on `notification_templates`, `tenants`, `tenant_configs`; existing `outbox_events` & `auth_sessions` grants power `R-03` |

---

## 3. Application & Runtime Security Proofs Verified Live

| Control | Test Proof | Result |
|---|---|---|
| **`R-01` Distributed Rate Limit & TOTP Replay** | Two `RedisSecurityStore` instances sharing live Redis 7 enforce combined login limit (`2` allowed, `3rd` blocked) and reject replayed TOTP step on replica 2 | **`PASS`** |
| **`R-03` Outbox Relay & Session Sweeper** | `ally_worker` relays pending `outbox_events` via `FOR UPDATE SKIP LOCKED` (`published`) and revokes expired `auth_sessions` (`expired_swept`) | **`PASS`** |
| **`R-04` Next.js Workspace Route Protection** | Unauthenticated requests to `/student/*`, `/lab/*`, `/institution/*`, `/ops/*`, `/qa/*` redirect to `/auth/sign-in?next=...`; `//evil.invalid` sanitized to `/` | **`PASS`** |
| **5 Workspace Bootstrap Isolation** | All 5 `/api/v1/workspaces/*/bootstrap` endpoints return `200` for authorised roles, `403` cross-workspace, `401` unauthenticated | **`PASS`** |
| **Complementary `k`-Suppression (`FR-047`)** | Floor `< 5` rejected; primary `< k` cell + next smallest non-zero cell both masked against subtraction reconstruction | **`PASS`** |
| **Dual-Point AuthZ Export (`FR-051`)** | Active download returns watermarked CSV (`SYNTHETIC DEMO DATA`); role mismatch returns **`403 ERR_EXPORT_ACCESS_REVOKED`**; revoked membership returns **`401`** | **`PASS`** |
| **Privacy-Safe Comms & DLQ (`FR-045`)** | Clinical/PHI/OTP text rejected **`422 ERR_PHI_IN_COMMS_FORBIDDEN`**; simulated failure lands in `dlq`; bounded retry succeeds | **`PASS`** |
| **Confidential Appeal Isolation** | `STUDENT` files `result_dispute_appeal`; `OPS_SUPPORT` sees `0` rows via SQL RLS & gets `403`/`404` via API; `QA_AUDITOR` reads cleanly | **`PASS`** |
| **CAPA & Break-Glass SoD (`FR-054`, `FR-055`)** | Self-closure/self-approval blocked at **both** API (`403 ERR_DUAL_CONTROL_VIOLATION`) and PostgreSQL trigger (`23514`) layers | **`PASS`** |
