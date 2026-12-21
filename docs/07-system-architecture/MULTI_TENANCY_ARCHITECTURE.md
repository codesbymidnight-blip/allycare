# Ally Care — Multi-Tenancy Architecture & Isolation Model

| Field | Value |
|---|---|
| **Document ID** | `ARC-008` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Security & Architecture Lead |
| **Source References** | `SRC-001` (Sections 3–4, 6–7, 10, 14, 16) |
| **Dependencies** | [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md), [`DATABASE_ARCHITECTURE.md`](DATABASE_ARCHITECTURE.md), [`AUTHENTICATION_AND_AUTHORIZATION.md`](AUTHENTICATION_AND_AUTHORIZATION.md) |

> **Zero-Tolerance Invariant (`NFR-001`):** A single cross-tenant disclosure of student identity or screening data destroys institutional trust and creates severe NDPA 2023 liability. Isolation MUST hold across **every single layer**—API, domain service, DB composite keys, PostgreSQL RLS, cache, queue, object storage, and exports.

---

## 1. Institution-as-Tenant Model (`ADR-006`)

- Each onboarded tertiary institution (university, polytechnic, or college of education) is an independent **Tenant** identified by an immutable UUIDv7 **`tenant_id`**.
- **Pooled-Schema Design:** All tenants share one PostgreSQL 16 schema, isolating data strictly via:
  1. Mandatory `NOT NULL tenant_id` column on **every** institution-owned table.
  2. **Composite Foreign Keys** (`(tenant_id, parent_id) -> parent(tenant_id, id)`) making cross-tenant relational references structurally impossible.
  3. **PostgreSQL Row-Level Security (RLS)** enabled and **`FORCE ROW LEVEL SECURITY`** active on tenant-scoped tables (`ally_app_rw` holds `NOBYPASSRLS`).
- **Tenant Lifecycle States:** `onboarding` → `active` → `suspended` (blocks logins/bookings immediately while retaining immutable records for audit/disputes) → `archived` (read-only legal retention).

---

## 2. Five-Layer Isolation Stack

```mermaid
flowchart TD
    L1["1. Edge / API Session Layer<br/>Ignore client-supplied tenant_id;<br/>resolve active_tenant_id strictly from<br/>server-verified session membership"]
    L2["2. Application & Domain Layer<br/>Every facade / command requires typed<br/>TenantContext object; policy checks<br/>tenant, role, assignment, purpose"]
    L3["3. Repository & Composite FK Layer<br/>Explicit WHERE tenant_id = ctx.tenantId;<br/>composite FKs block cross-tenant joins"]
    L4["4. PostgreSQL RLS Defence-in-Depth<br/>SET LOCAL app.current_tenant_id +<br/>app.current_provider_id inside transaction;<br/>auto-reset on COMMIT / ROLLBACK"]
    L5["5. Non-DB Surfaces<br/>Cache keys · Queue payloads · S3 prefixes ·<br/>Exports re-check live AuthZ at download"]

    L1 --> L2 --> L3 --> L4 --> L5
```

### Never Trust Client-Supplied `tenant_id`
- Request bodies, query strings, headers, and URL path segments carrying a `tenant_id` are **never** used to authorise access.
- Active tenant context derives **exclusively** from the server-stored session/membership record (`FR-003`). If a request explicitly includes a tenant identifier that mismatches the active session context, the API immediately rejects with **`HTTP 403 Forbidden`** and emits a security audit event.

---

## 3. PostgreSQL RLS Defence-in-Depth Patterns

Conceptual policy structure enforced across three distinct access modes (bound strictly via **`SET LOCAL`** inside every DB transaction—never session-level `SET`!):

| Access Mode (`app.access_mode`) | Typical Caller | Conceptual RLS Predicate |
|---|---|---|
| **`tenant_scoped`** | Student (`STU`), University (`UNI`) | `tenant_id = current_setting('app.current_tenant_id')::uuid` *(plus row-owner check `student_user_id = current_setting('app.current_actor_id')::uuid` for Student clinical reads)* |
| **`provider_assigned`** | Partner Lab (`LAB`) | `EXISTS` join to active `provider_assignments` row matching `(provider_id = app.current_provider_id AND tenant_id = row.tenant_id AND programme_id = row.programme_id AND status = 'active')` |
| **`ops_metadata_only`** | Ally Care Ops (`OPS`) | Allowed on operational tables (`tenants`, `providers`, `programmes`, `tickets`, `ledger_journals`); **DENIED on raw `result_versions` / clinical values** unless a valid, unexpired, approved `break_glass_grant_id` matches (`FR-055`)! |
| **`qa_audit_read`** | Quality & Audit (`QA`) | Read-only access to `audit_logs`, `provider_credentials`, `qc_eqa_evidence`, `quality_incidents`, `capa_items`, and redacted/version metadata per QA remit |

**Fail-Closed Rule:** If `app.current_tenant_id` or `app.access_mode` is unset or null on a pooled connection, `current_setting(..., true)` yields `NULL` and **RLS returns zero rows / rejects writes**—never failing open!

---

## 4. Partner Laboratory Cross-Tenant Assignment Grants (`FR-023`)

Partner laboratories are **independent corporate entities (`M05`)**—**not** children of a single university tenant. One accredited laboratory may legitimately serve **multiple universities** (e.g., primary screening for University A, confirmatory GC-MS referral lab for University B).

How cross-tenant safety works without leaking data between universities:
1. A Lab user belongs to a `provider_id`. When signing in (or switching context per `FR-003`), they operate inside **one active assignment grant**: `(provider_id, tenant_id, programme_id, service_scope)`.
2. `service_scope` distinguishes **`PRIMARY_SCREENING`** vs **`CONFIRMATORY_REFERRAL`**.
3. A lab assigned *only* to University A **receives HTTP `403` and zero RLS rows** when attempting to fetch orders, specimens, or referrals belonging to University B (or unassigned programmes within University A!).
4. A lab whose credential expires or assignment is revoked loses active write/authorisation access **immediately** (`FR-022`).

---

## 5. Ally Care Internal Ops: Zero Blanket Clinical Access (`FR-055`)

Unlike typical SaaS platforms where internal super-admins can view every row:
- **Ops staff** manage tenant onboarding, provider verification, programme setup, scheduling capacity, non-clinical exceptions, financial ledgers, reconciliation, queues, and support tickets.
- Ops staff **CANNOT** browse student screening results, raw analytes, or individual clinical histories in routine operations.
- When genuine emergency/support investigation requires inspecting a specific clinical record, Ops/QA must execute the **Break-Glass Workflow (`FR-055`)**: structured reason + specific `order_id` + **distinct approver** (no self-approval!) + short expiring TTL (`e.g., 30 min`) + immediate high-priority alert to QA/Security + mandatory post-event review in `SCR-QA-06`.

---

## 6. Isolation Across Cache, Queues, Storage & Exports

| Surface | Mandatory Scoping Convention |
|---|---|
| **Redis Cache Keys** | `ally:{env}:t:{tenantId}:p:{providerIdOrDash}:r:{roleCode}:s:{scope}:{resource}:{filterHash}` — **never** `dashboard:latest` or `student:{id}` without tenant/role scope! |
| **BullMQ Queue Jobs** | Every job payload explicitly carries `{ tenant_id, actor_id, correlation_id, access_mode }` + opaque record IDs (no raw clinical payloads). Consumer **re-hydrates RLS `SET LOCAL` context** before reading/writing DB! |
| **Object Storage Prefixes** | `tenants/{tenant_id}/exports/{export_id}.csv` · `tenants/{tenant_id}/imports/{batch_id}.csv` · `providers/{provider_id}/credentials/{doc_id}.pdf`. Bucket private; zero directory listing (`ListBucket` denied to clients). |
| **Async Exports (`FR-051`)** | Export job records requester ID, role, active tenant, filter scope, and suppression floor `k` at creation. **Re-validates active membership & permission at DOWNLOAD time** (revoking role between request and download returns `HTTP 403`!). Signed URL minted briefly (`60–300s`). |
| **Audit Logs (`FR-052`)** | Every audit event carries `tenant_id` (or `PLATFORM` for global tenant onboarding events). University admins viewing institutional audit activity in `SCR-UNI-08` see **strictly their own `tenant_id`**. |

---

## 7. Multi-Tenant Security Verification Checklist (`TC-SEC`)

Before Gate B live pilot, automated integration/security tests MUST pass with **zero failures**:

- [ ] `TC-SEC-01` **Cross-tenant IDOR read/write:** Student or Uni Admin from Tenant A guesses valid UUID belonging to Tenant B across every core resource → returns `HTTP 403`/`404` and zero bytes leaked.
- [ ] `TC-SEC-02` **Tampered `tenant_id` payload:** Injecting Tenant B's `tenant_id` in POST/PATCH body/query/header under Tenant A session → rejected `HTTP 403`.
- [ ] `TC-SEC-03` **Unassigned Lab queue probe:** Lab assigned to Tenant A Programme 1 queries Tenant A Programme 2 or Tenant B orders/specimens/results → `HTTP 403` + zero RLS rows.
- [ ] `TC-SEC-04` **Pooled connection RLS leak test:** Concurrent interleaved transactions across Tenant A, Tenant B, and missing-context probe on a tiny pool (`size = 2`) → zero cross-tenant bleed; unset context returns `0` rows.
- [ ] `TC-SEC-05` **Cache poisoning / key collision:** Identical filter hashes queried sequentially by Tenant A vs Tenant B → completely isolated responses (and verified distinct Redis keys).
- [ ] `TC-SEC-06` **Export permission revocation:** User requests export, admin revokes user's role, user tries to download export → `HTTP 403` (no signed URL minted).
- [ ] `TC-SEC-07` **Ops blanket clinical denial:** Standard Ops admin requests raw student result endpoint without approved Break-Glass token → `HTTP 403` + security audit event logged.
- [ ] `TC-SEC-08` **Tenant context-switch cache purge:** Multi-role user switches Tenant A → Tenant B in browser → zero Tenant A data remains in DOM, query cache, or session state.
- [ ] `TC-SEC-09` **Small-group suppression isolation:** Uni user probes narrow faculty/cohort filter (`< k` students) via API and export → returns suppressed marker, never exact count (`FR-049`).
- [ ] `TC-SEC-10` **Composite FK integrity:** Direct DB test attempting to insert child row pairing Tenant A `tenant_id` with Tenant B `parent_id` → PostgreSQL rejects with FK violation.
