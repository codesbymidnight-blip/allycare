---
name: ally-security-and-privacy
description: "Applies Ally Care's NDPA 2023/GAID privacy posture, STRIDE threat modelling, deny-by-default RBAC/ABAC, break-glass rules (FR-055), encryption, audit logging, PHI hygiene, incident response, and security test planning."
---

# Ally Care — Security & Privacy Skill

## Purpose

Embed security-by-design and privacy-by-design across every Ally Care workflow, API, schema, log, export, and operational procedure — protecting sensitive Nigerian student health data against cross-tenant leaks, privilege escalation, payment replay, phishing/account takeover, and unlawful disclosure.

## When to Use (Trigger Conditions)

- Designing or reviewing authentication, sessions, MFA, password hashing, step-up re-auth, or role/permission changes (`ROLE_PERMISSION_MATRIX.md`).
- Conducting STRIDE threat modelling (`THREAT_MODEL.md`) on new endpoints, file uploads, exports, webhooks, or integrations.
- Reviewing data privacy, NDPA 2023 / NDPC GAID lawful basis, DPIA triggers, cross-border transfers (`DEC-017`), consent/notice, or retention policies (`DATA_RETENTION_POLICY.md`).
- Defining break-glass clinical access (`FR-055`), immutable audit logs (`AUDIT_AND_LOGGING_POLICY.md`), incident response (`INCIDENT_RESPONSE_PLAN.md`), or `TC-SEC-*` test plans.

## Required Reading (Doc References)

- [`SECURITY_ARCHITECTURE.md`](../../../docs/09-security-and-compliance/SECURITY_ARCHITECTURE.md) & [`THREAT_MODEL.md`](../../../docs/09-security-and-compliance/THREAT_MODEL.md).
- [`ROLE_PERMISSION_MATRIX.md`](../../../docs/09-security-and-compliance/ROLE_PERMISSION_MATRIX.md) & [`AUTHENTICATION_AND_AUTHORIZATION.md`](../../../docs/07-system-architecture/AUTHENTICATION_AND_AUTHORIZATION.md).
- [`DATA_PRIVACY_FRAMEWORK.md`](../../../docs/09-security-and-compliance/DATA_PRIVACY_FRAMEWORK.md), [`DATA_RETENTION_POLICY.md`](../../../docs/09-security-and-compliance/DATA_RETENTION_POLICY.md), & [`REGULATORY_RESEARCH.md`](../../../docs/09-security-and-compliance/REGULATORY_RESEARCH.md).
- [`AUDIT_AND_LOGGING_POLICY.md`](../../../docs/09-security-and-compliance/AUDIT_AND_LOGGING_POLICY.md) & [`INCIDENT_RESPONSE_PLAN.md`](../../../docs/09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md).
- [`SECURITY_TEST_PLAN.md`](../../../docs/09-security-and-compliance/SECURITY_TEST_PLAN.md) & [`SECURITY_TEST_CASES.md`](../../../docs/10-quality-assurance/SECURITY_TEST_CASES.md).

## Step-by-Step Procedure

1. **Apply deny-by-default RBAC + contextual ABAC (`ADR-007`):** Check actor identity, active session, verified `tenant_id` / `provider_id` assignment, record ownership, workflow state, documented purpose (for University student-level reads), and credential validity (for Lab authorisation).
2. **Protect internal ops boundary (`FR-055`):** Confirm Ally Care Ops roles receive **zero blanket clinical access**. Verify break-glass requires: structured justification, specific `order_id`, **distinct approver** (no self-approval), short expiring TTL, immediate QA/Security alert, and mandatory post-event review in `SCR-QA-06`.
3. **Audit authentication & session controls:** Argon2id password hashing; HTTP-only, `Secure`, `SameSite` session cookies (or short JWT + rotating opaque refresh); **mandatory TOTP MFA** for Lab, University, Ops, and QA privileged roles; step-up re-auth for high-risk actions (result release, amendment, payout approval, role grant, break-glass); rate-limiting & lockout; instant revocation on role/tenant change.
4. **Scrub PHI from all non-clinical surfaces:**
   - Zero PHI/PII/analytes/outcomes in URL paths/queries, `Referer`, logs (Pino redaction allowlist), Sentry errors, metrics labels, analytics, cache keys without scope, or SMS/email/push alerts (`FR-045`).
   - Private S3 buckets only (`ListBucket` blocked); quarantine uploads until **ClamAV** passes (`ADR-010`); short-lived signed URLs (`60–300s`); **re-check active permissions at async export download time**.
5. **Run STRIDE threat analysis** on the change (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege) — explicitly testing IDOR, tampered `tenant_id`, CSRF, webhook replay, SSRF, CSV injection, and stale cache bleed.
6. **Verify immutable audit trail (`FR-052`):** Capture `actor_id`, `role`, `tenant_id`/`provider_id`, `action`, `resource_type`, `resource_id`, `purpose_code`, `correlation_id`, UTC timestamp, outcome (`allow`/`deny`), and non-PHI metadata diff. Append-only storage (no `UPDATE`/`DELETE` grants).
7. **Flag Nigerian legal/NDPA gates (`Gate B`):** Mark lawful basis, sensitive health-data processing, minor (<18) guardian rules, controller/processor DPAs, DPIA, cross-border transfers (`DEC-017`), and breach-notification clocks (NDPC reporting window!) as **requiring qualified Nigerian legal/DPO confirmation**.

## Hard Guardrails / Prohibitions

- **Never** process, paste, or transmit real student PII/PHI in dev, staging, demos, screenshots, tickets, or AI tools — **synthetic data only**.
- **Never** commit secrets, API keys, webhook signing secrets, or sample `.env` values containing real credentials.
- **Never** claim NDPA 2023 compliance certification, ISO 27001 certification, penetration-test pass, or legal sign-off without verified external evidence.
- **Never** allow self-approved break-glass, unauthenticated signed URLs, public S3 ACLs, or client-only authorisation checks.
- **Never** present privacy/regulatory analysis as formal legal advice.

## Expected Outputs

- Threat & Control Review Matrix (Threat → Affected Surface → Control → Residual Risk → Verification `TC-SEC-xx`).
- Updated `ROLE_PERMISSION_MATRIX.md` / `AUDIT_AND_LOGGING_POLICY.md` deltas where roles or actions change.
- Privacy Impact Checklist flagging NDPA 2023 / GAID / DPO review items for Gate B.

## Quality Checks / Exit Criteria

- Every new endpoint/action specifies AuthN, AuthZ (role + tenant + assignment + purpose), rate limit, audit event, and `403`/`404` failure behaviour.
- Zero PHI exposure across URLs, logs, caches, queues, exports, and notifications.
- Ops zero-blanket-clinical-access and export download-time authZ re-check explicitly preserved.
- Small-group suppression (`k`) checked on every aggregate reporting/export path.
- Mandatory legal/DPO disclaimer attached to all compliance guidance.
