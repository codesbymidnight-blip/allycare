# Ally Care — Role & Permission Matrix (RBAC + ABAC)

| Field | Value |
|---|---|
| **Document ID** | `SEC-006` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Security & Architecture Lead |
| **Source References** | `SRC-001` (Sections 3–4, 6–8, 10, 14) |
| **Dependencies** | [`SECURITY_ARCHITECTURE.md`](SECURITY_ARCHITECTURE.md), [`PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](CLINICAL_GOVERNANCE_REQUIREMENTS.md) |

> **Core Enforcement Rule (`FR-004`, `NFR-001`, `NFR-020`):** Permissions are **deny-by-default** and enforced **server-side** on every API endpoint, read model, async worker, and export download. UI visibility is purely ergonomic — never a security boundary.

---

## 1. Canonical Roles Across All 5 Workspaces (13 Roles)

| Workspace | Role Code | Description | Mandatory MFA | Max Session TTL (`PROPOSED`) |
|---|---|---|---|---|
| **1. Student Portal** | `STUDENT` | Admitted/enrolled eligible student | Optional (rec.) | 7d idle / 14d abs |
| **2. Laboratory Portal** | `LAB_RECEPTION` | Front-desk check-in, barcode bind, scheduling attendance | Optional (rec.) | 8h idle / 12h abs |
| **2. Laboratory Portal** | `LAB_SCIENTIST_MLS` | Partner lab technician / MLS performing specimen intake, CoC & draft result entry | **Required** | 4h idle / 12h abs |
| **2. Laboratory Portal** | `LAB_DIRECTOR_AUTH` | Authorised MLSCN-licensed supervising MLS / Lab Director authorising, releasing & amending results | **Required** | 2h idle / 8h abs |
| **3. University Dashboard** | `UNI_PROG_ADMIN` | Programme/cohort coordinator & institutional approver (aggregate reporting ONLY) | **Required** | 4h idle / 12h abs |
| **3. University Dashboard** | `UNI_FINANCE_OBSERVER` | Bursary / finance observer viewing institutional fee summaries & reconciliation | **Required** | 4h idle / 12h abs |
| **3. University Dashboard** | `UNI_CLINICAL_AUTH_VIEWER` | Explicitly authorised Campus Medical / Counselling Lead (student-level ONLY with documented purpose) | **Required** | 1h idle / 8h abs |
| **4. Ops Console** | `OPS_SUPPORT` | Frontline support agent handling bookings, payment queries & non-clinical tickets | **Required** | 2h idle / 8h abs |
| **4. Ops Console** | `OPS_ONBOARDING` | Tenant, programme, provider onboarding & slot template configuration | **Required** | 2h idle / 8h abs |
| **4. Ops Console** | `OPS_FINANCE` | Fee schedules, PSP reconciliation, refunds (Maker/Checker) & settlements | **Required** | 2h idle / 8h abs |
| **4. Ops Console** | `OPS_SUPER_ADMIN` | Platform governance, tenant activation, Break-Glass approver (**NO blanket clinical read!**) | **Required** | 1h idle / 6h abs |
| **5. Quality & Audit** | `QA_AUDITOR` | Read/oversight access to audit logs, credentials, CAPA, EQA & incident reviews | **Required** | 2h idle / 8h abs |
| **System / Internal** | `SYSTEM_WORKER` | Narrowly scoped service identities for async queues, webhooks, alerts & retention jobs | mTLS / IAM | Short-lived token |

---

## 2. Permission Legend

- `C` Create · `R` Read · `U` Update (non-immutable fields only) · `D` Soft-Delete / Archive / Deactivate (**hard delete prohibited on clinical, financial & audit records**)
- `A` Approve / Authorise / Verify / Sign-Off · `E` Export (async queue with re-verified download check) · `BG` Break-Glass ONLY (requires ticketed reason + distinct approver + expiring TTL + alert + post-review)
- Scopes: `[own]` self-owned · `[t]` active tenant · `[p]` assigned provider/programme · `[agg]` aggregate + `k`-suppressed ONLY · `[meta]` metadata only (zero clinical outcome value!) · `[purp]` explicit documented purpose required · `—` **Denied (HTTP 403)**

---

## 3. Complete Permission Matrix (13 Roles × 12 Domain Modules)

| Module / Resource Type | `STUDENT` | `LAB_RECEPTION` | `LAB_SCIENTIST_MLS` | `LAB_DIRECTOR_AUTH` | `UNI_PROG_ADMIN` | `UNI_FINANCE_OBSERVER` | `UNI_CLINICAL_AUTH_VIEWER` | `OPS_SUPPORT` | `OPS_ONBOARDING` | `OPS_FINANCE` | `OPS_SUPER_ADMIN` | `QA_AUDITOR` | `SYSTEM_WORKER` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **`M01` Users, Auth & Sessions** | `R,U[own]` | `R,U[own]` | `R,U[own]` | `R,U[own]`, `C,D[p staff req]` | `C,R,U,D[t non-clin]` | `R,U[own]` | `R,U[own]` | `R[meta]`, `U[reset/lock]` | `C,R[t/p invite]` | `R,U[own]` | `C,R,U,D,A` *(no self-grant)* | `R[meta]` | `U[expiry/revoke]` |
| **`M02` Tenants & Org Hierarchy** | `R[own t name]` | `R[p t]` | `R[p t]` | `R[p t]` | `C,R,U[t hierarchy]` | `R[t]` | `R[t]` | `R[meta]` | `C,R,U` | `R[meta]` | `C,R,U,A[suspend]` | `R` | `R` |
| **`M03` Programmes & Approvals** | `R[elig pub]` | `R[p pub]` | `R[p pub]` | `R[p pub]` | `R,U[draft]`, `A[t inst.]` | `R[t meta]` | `R[t pub]` | `R[meta]` | `C,R,U[draft]` | `R[meta]` | `R,U,A[platform]` | `R` | `R[pinned ver]` |
| **`M04` Rosters & Eligibility** | `R[own]`, `U[contact]` | `R[p appt id]` | `R[p order id]` | `R[p order id]` | `C,R,U,E[t]`, `A[exc.]` | — | `R[t purp]` | `R[meta]`, `U[assist]` | `C,R,U[import]` | — | `R[meta]` | `R[meta]` | `C,U[import job]` |
| **`M04` Notice & Consent Records** | `C,R[own]` | `R[p status]` | `R[p status]` | `R[p status]` | `R[t status agg]` | — | `R[t purp]` | `R[meta status]` | `U[notice ver]` | — | `R[meta]` | `R,E[audit]` | `R[gate check]` |
| **`M05` Partner Labs & Assignments** | `R[pub site]` | `R[own p]` | `R[own p]` | `R[own p]` | `R[t assigned]` | — | `R[t assigned]` | `R[meta]` | `C,R,U[assign]` | `R[payout ref]` | `C,R,U,A[suspend]` | `R,A[verify]` | `R,U[expiry gate]` |
| **`M05` MLSCN/EQA Evidence Files** | — | — | `R[own p]` | `C,R[own p]` | `R[badge only]` | — | `R[badge only]` | — | `C,R[intake]` | — | `R` | `R,A,E` | `R[scan/expiry]` |
| **`M06` Slot Templates & Capacity** | `R[open]` | `R[own p]` | `R[own p]` | `C,R,U[own p]` | `R[t agg]` | — | `R[t agg]` | `R[meta]` | `C,R,U[tpl]` | — | `R,U` | `R` | `C[generate]` |
| **`M06` Appointments & Check-In** | `C,R,U[own]` | `R,U[p attend]` | `R,U[p attend]` | `R,U[p attend]` | `R[t agg]` | — | `R[t purp]` | `R,U[assist]` | `R[meta]` | — | `R[meta]` | `R[meta]` | `U[reminders]` |
| **`M07` Screening Orders (Meta)** | `R[own]` | `R[p check-in]` | `R[p]` | `R[p]` | `R[t agg]` | `R[t agg count]` | `R[t purp]` | `R[meta]` | `R[meta]` | `R[meta bill]` | `R[meta]` | `R[meta]` | `C,U[state]` |
| **`M07` Specimens & CoC Events** | `R[own status]` | `C[barcode bind], R[p]` | `C,R[p append]` | `C,R[p append]` | — | — | `R[t status purp]` | `BG` *(exc.)* | — | — | `BG` *(exc.)* | `R[audit]` | `U[flag alert]` |
| **`M07` Confirmatory Referrals** | `R[own status]` | — | `C,R[p send/rx]` | `C,R,A[p]` | — | — | `R[t purp]` | `R[meta status]` | — | — | `BG` *(exc.)* | `R[audit]` | `C[auto-route]` |
| **`M08` Draft Result Entry** | — | — | `C,R,U[p draft]` | `R,U[p]` | — | — | — | — | — | — | — | — | — |
| **`M08` Authorised Results & History** | `R[own released]` | — | `R[p hist]` | `R,A[p sign/rel/amend]` | — *(agg ONLY)* | — | `R[t purp released]` | `BG` *(no blanket)* | — | — | `BG` *(no blanket)* | `R[audit/BG]*` | `R[release msg]` |
| **`M09` Fee Schedules & Splits** | `R[active own]` | — | — | — | `R[t]` | `R[t]` | — | `R[meta]` | `R[meta]` | `C,R,U[ver]` | `R,A[publish]` | `R` | `R[snapshot]` |
| **`M09` Invoices & Payments** | `C,R[own]` | `R[p paid flag]` | — | — | `R[t agg]` | `R,E[t]` | — | `R[meta]` | — | `R,U[waiver/recon]` | `R` | `R` | `C,U[webhook]` |
| **`M09` Ledger Journals & Refunds** | `R[own receipt]` | — | — | — | — | `R[t summary]` | — | `C[refund req]` | — | `C,R[Maker], A[Checker†]` | `A[Checker†]` | `R,E` | `C[balanced only]` |
| **`M10` Templates & Comms Logs** | `R[own inbox]` | `R[p alerts]` | `R[p alerts]` | `R[p alerts]` | `C[t announce]` | — | `R[own inbox]` | `R[meta DLQ]` | `R[meta]` | — | `C,R,U,A[tpl]` | `R[meta]` | `C,U[dispatch]` |
| **`M11` Workspace Dashboards** | `R[own]` | `R[p desk]` | `R[p lab]` | `R[p lab]` | `R[t agg k-supp]` | `R[t fin agg]` | `R[t agg + purp]` | `R[ops meta]` | `R[onb meta]` | `R[fin agg]` | `R[platform agg]` | `R[qa agg]` | — |
| **`M11` Async Exports** | `R[own copy]` | — | — | `C,R,E[p lab]` | `C,R,E[t agg k-supp]` | `C,R,E[t fin]` | `C,R,E[t purp†]` | — | — | `C,R,E[fin]` | `C,R,E[meta]` | `C,R,E[audit]` | `C[build file]` |
| **`M12` Support Tickets & Appeals** | `C,R[own]` | `C,R[p]` | `C,R[p]` | `C,R[p]` | `C,R[t non-clin]` | `C,R[t fin]` | `C,R[t clin]` | `R,U[meta]` | `R,U[onb]` | `R,U[fin]` | `R,U,A` | `R,U[dispute]` | `U[SLA alert]` |
| **`M12` Incidents, CAPA & EQA Reviews** | — | — | `R[p]` | `C,R,U[p CAPA]` | `R[t summary]` | — | `R[t clin summary]` | `C[flag]` | `C[flag]` | `C[flag]` | `R,A` | `C,R,U,A,E` | `C[auto-alert]` |
| **`M12` Audit Log Store** | — | — | — | `R[p actions]` | — | — | — | — | — | — | `R[meta security]` | `R,E[immutable]` | `C[append ONLY]` |
| **`M12` Break-Glass Requests** | — | — | — | — | — | — | — | `C[req]` | — | — | `A[Checker]` | `R,A[review]` | `U[auto-expire]` |

*\*`QA_AUDITOR` sees metadata, version hashes, correction reason codes, and authorising credentials by default; raw clinical result value inspection during a disputed `SEV-1` investigation requires documented ticketed purpose / Break-Glass approval (`FR-055`).*
*† Refunds above approval threshold and exports of student-level clinical data require distinct **Maker + Checker** dual-control sign-off (never the same user).*

---

## 4. Contextual ABAC Policy Rules (`FR-004`, `FR-023`, `FR-050`)

Role membership alone is **never** sufficient. The policy engine evaluates all active contextual predicates:

1. **Tenant Match:** `resource.tenant_id === session.active_tenant_id` (except explicitly cross-tenant `OPS_*` / `QA_AUDITOR` metadata views).
2. **Provider Assignment Match:** For `LAB_*` roles, `EXISTS provider_assignment WHERE provider_id = actor.provider_id AND programme_id = resource.programme_id AND service_scope MATCHES stage` (e.g., primary lab cannot view confirmatory lab's internal bench queue).
3. **Practitioner Credential Gate (`FR-022`):** `LAB_DIRECTOR_AUTH` clinical actions (`authorise`, `release`, `amend`) **fail closed** (HTTP 403/422) if practitioner's or facility's MLSCN licence is `EXPIRED` or `SUSPENDED`.
4. **Record Ownership:** `STUDENT` requests must match `resource.student_id === session.actor_student_id`.
5. **Workflow State Preconditions:** Result entry allowed only when specimen is `collected`; authorisation allowed only when status is `draft_entered`; download allowed only when export status is `ready` AND actor **still** holds active permission.
6. **Documented Access Purpose (`FR-050`):** `UNI_CLINICAL_AUTH_VIEWER` must supply a structured `purpose_code` (`welfare_followup`, `counselling_referral`, `dispute_verification`, `mro_support`) + ticket/note before unlocking a student-level record — auto-expiring after short viewing window (`15 min` proposed).

---

## 5. Separation of Duties (SoD) Conflicts Table

| Conflict Pair | Risk Prevented | System Enforcement |
|---|---|---|
| **Draft Result Entry ≠ Result Authorisation** (`LAB_SCIENTIST_MLS` vs. `LAB_DIRECTOR_AUTH`) | Unreviewed/fabricated clinical result release | Creator ID checked `!== authoriser_id` when dual-control enabled (`FR-036`). |
| **Refund Initiator (Maker) ≠ Refund Approver (Checker)** | Embezzlement / fraudulent refund drain | Same `actor_id` blocked from approving own refund above threshold (`FR-044`). |
| **Break-Glass Requester ≠ Break-Glass Approver** | Unchecked Ops snooping on student results | Self-approval rejected server-side (`FR-055`). |
| **Admin Role Grantor ≠ Target Self-Grant** | Privilege escalation by compromised admin | Cannot grant `OPS_SUPER_ADMIN`, `UNI_CLINICAL_AUTH_VIEWER`, or `LAB_DIRECTOR_AUTH` to self (`FR-009`). |
| **Lab Onboarding Intake ≠ Independent QA Verifier** | Collusion onboarding fake/unlicensed lab | Provider `VERIFIED` state requires QA sign-off distinct from onboarding drafter ([`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md)). |
| **Audit Log Writer ≠ Audit Log Modifier/Deleter** | Tampering with forensic history | App DB role holds `INSERT` + `SELECT` only (zero `UPDATE`/`DELETE`) (`FR-052`). |

---

## 6. Step-Up Re-Authentication Triggers (`PROPOSED`)

Even within an active MFA-authenticated session, require **fresh password or TOTP MFA verification** (valid `<= 5 min`) before executing:
1. Authorising a `confirmed_positive` result or **post-release result amendment** (`FR-038`);
2. Initiating or approving a **Break-Glass** session (`FR-055`);
3. Approving a **refund / payout** or changing a partner lab's **settlement bank account** or **fee split** (`FR-040`, `FR-044`);
4. Granting/revoking **privileged roles** (`OPS_SUPER_ADMIN`, `LAB_DIRECTOR_AUTH`, `UNI_CLINICAL_AUTH_VIEWER`);
5. Lowering any tenant **small-group suppression floor** (`FR-008`) or generating a **student-level bulk export**.
