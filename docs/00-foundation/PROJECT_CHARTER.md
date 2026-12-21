# AP Care — Project Charter

| Field | Value |
|---|---|
| **Document ID** | `FND-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.1.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners (Sponsor) / Founder |
| **Source References** | `SRC-001` (Sections 1–3, 18, Important limitation), `SRC-002` |
| **Dependencies** | [`source-register.md`](source-register.md) |

---

## 1. Purpose

This charter establishes the mandate, boundaries, stakeholders, governance rules, and success criteria for the **AP Care** pre-development project establishment phase and sets the guardrails for subsequent software implementation.

## 2. Mandate & Organisational Context

- **Parent Organisation:** Ally Partners.
- **Product:** **AP Care** *(recommended working product name adopted 2026-12-21, superseding legacy `SRC-001` name `Ally Care`; subject to formal CAC & trademark clearance — see [`NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md)).* **Never abbreviate to standalone `APC`.**
- **Proposed Operating Entity:** AP Care Health Technologies Limited *(formerly proposed as Ally Care Health Technologies Limited in `SRC-001`; subject to CAC registration and name clearance).*
- **Target Market:** Recognised tertiary educational institutions in Nigeria — universities (NUC), polytechnics/technical institutions (NBTE), and colleges of education (NCCE) — starting with a single approved pilot institution before scaling.
- **Financing Posture:** Bootstrapped. Engineering and infrastructure decisions must optimise for security, correctness, maintainability, and low operational overhead rather than premature enterprise complexity.

## 3. Product Mission & Positioning

AP Care is a secure, scalable, multi-tenant **digital healthcare coordination platform** connecting tertiary institutions, students, and independently operated, verified laboratories/healthcare partners.

**What AP Care IS:**
- A workflow, scheduling, eligibility, authorisation, payment coordination, result-routing, aggregate-reporting, and quality-oversight platform.
- A configurable multi-programme coordination system launching with institution-approved drug-screening coordination and architected to expand into general wellness, infectious disease, occupational, and pre-employment screening programmes.

**What AP Care IS NOT:**
- Not a laboratory or testing provider.
- Not a specimen collection or processing operator.
- Not a diagnostic authority, clinician, or substance-use disorder diagnostician.
- Not a government agency portal, law-enforcement tool, or substitute for institutional/legal/clinical governance.

## 4. Non-Negotiable Clinical and Business Boundaries

Preserved verbatim in spirit from `SRC-001` Section 3 and mandatory across every specification, interface, API, and workflow:

1. AP Care does not own or operate laboratories at launch.
2. AP Care does not collect or process specimens.
3. AP Care does not perform laboratory tests.
4. AP Care does not independently interpret, validate, or authorise laboratory results.
5. Partner laboratories and authorised practitioners retain specimen integrity, testing, professional validation, correction, and release responsibility.
6. A preliminary immunoassay positive is **presumptive**, not a definitive diagnosis.
7. The platform must support confirmatory testing (e.g., GC-MS / LC-MS/MS pathway via verified lab partner) and must never label a presumptive positive as definitive.
8. No automatic expulsion, denial of admission, disciplinary action, or other adverse decision may be triggered by a screening result.
9. University dashboards default strictly to aggregate reporting (with small-group suppression).
10. Student-level access requires a specifically authorised role, documented purpose, and immutable audit trail.
11. No revenue, fee, incentive, or staff performance measure may depend on positive or negative test outcomes.
12. Every sensitive record access must be appropriately authorised and audited.
13. Result corrections must preserve the original version, correction reason, timestamp, and authorising professional.
14. All critical business rules and workflow transitions must be enforced server-side.
15. Consent/other lawful authorisation, disclosure, retention, confirmatory pathway, and result-release policies require qualified Nigerian legal, clinical, and privacy review before live processing.

## 5. Five Core Workspaces

| # | Workspace | Primary Audience | Access Boundary |
|---|---|---|---|
| 1 | **Student Portal** | Enrolled/admitted students | Own records only. |
| 2 | **Laboratory Portal** | Credentialed partner lab staff & authorised MLS professionals | Assigned institution/programme/service work only; clinical actions gated by credentialed role. |
| 3 | **University Dashboard** | Institution administrators, programme leads, authorised medical/counselling staff | Tenant-scoped; aggregate by default; student-level requires explicit role & documented purpose. |
| 4 | **AP Care Operations Console** | Internal AP Care ops, onboarding, finance & support staff | No blanket clinical-record access; privileged clinical access separately authorised & audited. |
| 5 | **Quality & Audit Workspace** | Authorised QA, compliance & audit personnel | Read/oversight access constrained strictly to quality/audit remit. |

## 6. Stage Scope: Pre-Development Establishment

**In Scope (This Assignment):**
- Preserve and register source materials (`SRC-001`, `SRC-002`).
- External market, regulatory, naming/trademark, and payment-gateway research.
- Complete product, UX, brand, design system, architecture, data/API, security/privacy, finance, QA, operations, roadmap, and governance documentation.
- Agent foundation (`AGENTS.md`, `GEMINI.md`, `.agents/rules/`, 12 `.agents/skills/`).
- Development handoff package and copy-ready Codex/Antigravity prompts.

**Explicitly Out of Scope (Prohibited Until Explicit Approval):**
- Writing application code, scaffolding frontend/backend frameworks, creating `package.json`, installing dependencies, provisioning infrastructure, initialising databases, or processing live student data.

## 7. Governance & Approval Gates

All recommendations are categorised as `PROPOSED`, `APPROVED`, `REJECTED`, `DEFERRED`, or `BLOCKED` in [`DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md).

**Mandatory Gates Before Application Development Starts:**
1. Formal CAC & Nigerian Trademarks Registry clearance for **`AP Care`** (`DEC-001` — adopted after superseding legacy `Ally Care` due to `ALLYCare` / BAS Group conflict).
2. Founder approval of MVP scope, architecture, tech stack, and design-system accessibility token adjustments.
3. Identification of initial pilot institution requirements (before live deployment, written approval required).

**Mandatory Gates Before Live Student Data Processing:**
1. Qualified Nigerian legal & NDPA 2023 / NDPC GAID review including controller/processor contracts and DPIA.
2. Qualified clinical/laboratory governance sign-off (screening SOPs, confirmatory testing pathway, consent/notice wording, result release, appeals/dispute policy).
3. MLSCN verification of launch partner laboratories.
4. Security testing (including cross-tenant IDOR & payment webhook replay), backup/restore drill, and load-test evidence against provisional targets.

## 8. Key Risks at Project Initiation

- **Naming & Trademark Clearance (`RSK-001`):** Legacy `Ally Care` conflicted directly with BAS Group's `ALLYCare` / `ALLY Healthcare`. Transition to **`AP Care`** mitigates direct collision; residual risk remains low–medium pending formal CAC/Trademarks Registry clearance and avoiding standalone `APC` abbreviation.
- **Policy Volatility (`RSK-002`):** NDLEA / Federal Ministry of Education July 2025 drug-testing announcement faces stakeholder resistance (NANS, ASUU, CVC) and uneven institutional rollout; AP Care must not depend on an assumed federal mandate.
- **Clinical/Legal Liability (`RSK-003`):** Mishandling presumptive positives, inadequate consent/lawful basis, or unauthorised disclosure carries severe reputational, legal, and student-welfare harm.

Full risk tracking resides in [`RISK_REGISTER.md`](../14-governance/RISK_REGISTER.md).

## 9. Important Limitation

This charter and the accompanying documentation suite are engineering and product specifications — **not** legal advice, regulatory approval, clinical protocol, penetration-test certification, or proof of production capacity. Qualified Nigerian legal, data-protection, laboratory-quality, and clinical-governance sign-off must be obtained before processing live student health or drug-screening data.
