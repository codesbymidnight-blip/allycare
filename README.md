# AP Care — Pre-Development Product & Technical Foundation

> **Status:** Pre-Development Establishment Complete — **NO application code has been created.**  
> **Parent Organisation:** Ally Partners  
> **Product (Working Name):** **AP Care** *(formerly working name `Ally Care` in `SRC-001`/`SRC-002`; adopted 2026-12-21 after comparative naming research — never abbreviate to standalone `APC`)*  
> **Proposed Operating Entity:** AP Care Health Technologies Limited *(subject to CAC registration & trademark clearance — see [`DEC-001`](docs/14-governance/DECISION_REGISTER.md) and [`NAME_AND_TRADEMARK_RISK.md`](docs/01-market-research/NAME_AND_TRADEMARK_RISK.md))*  
> **Target Market:** Recognised tertiary educational institutions in Nigeria  
> **Last Updated:** `2026-12-21`

---

## 1. What Is AP Care?

**AP Care** *(an Ally Partners platform)* is a secure, scalable, multi-tenant digital **healthcare coordination platform** connecting Nigerian tertiary institutions, students, and independently operated, verified laboratories and healthcare partners.

- **Initial use case:** Institution-approved drug-screening coordination (conditional on institutional, legal, clinical, and regulatory approvals).
- **Future expansion:** General wellness, infectious disease screening, occupational screening, and pre-employment screening — delivered via configurable programme types rather than hardcoded assumptions.
- **What AP Care is NOT:** AP Care does **not** own or operate laboratories at launch, collect/process specimens, perform tests, interpret/authorise clinical results, diagnose substance-use disorder, trigger automated disciplinary actions, or claim unverified NDLEA / Federal Ministry of Education endorsements or integrations.

---

## 2. Five Role-Specific Workspaces

1. **Student Portal** — Programme info, eligibility, registration, consent/authorisation, payment, booking, guidance, status timeline, permitted results, support (own records only).
2. **Laboratory Portal** — Assigned queues, scheduling, identity/specimen checks, result entry/authorisation (credential-gated MLS roles), confirmatory referrals, QC & turnaround metrics.
3. **University Dashboard** — Cohort onboarding, completion, appointment distribution, aggregate-default analytics (with small-group suppression), SLAs, approved finance summaries.
4. **AP Care Operations Console** — Institution/provider onboarding, programme setup, exception management, payment reconciliation, support, queues, audit & service monitoring (no blanket clinical-record access).
5. **Quality & Audit Workspace** — Provider credentials, QC/EQA, turnaround, rejected specimens, amended results, incidents, CAPA, and audit evidence.

---

## 3. Repository Structure

```text
ally-care/
├── AGENTS.md                        # Concise root instructions for coding agents (Codex / compatible)
├── GEMINI.md                        # Antigravity workspace companion instructions
├── README.md                        # This overview
├── .gitignore
├── source-materials/
│   ├── original-documents/          # Preserved SRC-001 (.docx) & SRC-002 (.zip) originals
│   └── brand-assets/                # Extracted SRC-002 brand guidelines & 8 visual assets
├── docs/
│   ├── FINAL_PROJECT_READINESS_REPORT.md
│   ├── 00-foundation/               # Source register, Project Charter, central Documentation Index
│   ├── 01-market-research/          # 12-competitor analysis, NDLEA policy context, naming risk
│   ├── 02-business-strategy/        # Lean BMC, operating model, GTM, pricing framework, risks
│   ├── 03-product/                  # Vision, strategy, FR-001–055, NFR-001–022, MVP cutline
│   ├── 04-user-experience/          # Personas, 15 journeys, 45 user stories, IA, Mermaid workflows
│   ├── 05-brand-and-design/         # Brand book, WCAG 2.2 contrast audit, tokens, 50-screen inventory
│   ├── 06-technology-strategy/      # Weighted mobile-vs-web-vs-PWA decision matrix
│   ├── 07-system-architecture/      # C4 diagrams, ADR-001–012, modular monolith, tenancy, AuthN/Z
│   ├── 08-data-and-integrations/    # 44-table PG16 design, ERDs, API spec, ledger & reconciliation
│   ├── 09-security-and-compliance/  # Threat model, NDPA 2023/GAID, MLSCN, clinical & RBAC matrix
│   ├── 10-quality-assurance/        # QA/test strategy, TC-DOM/FIN/SEC/ACC/PERF, release checklist
│   ├── 11-operations/               # Onboarding, MLSCN verification, support, incident & surge playbooks
│   ├── 12-business-and-finance/     # Financial controls, unit economics worksheet, contract checklists
│   ├── 13-delivery-roadmap/         # Phases 0–8 roadmap, epics, task backlog, milestones, rollout
│   ├── 14-governance/               # Decision register (DEC-001–025), open decisions, risks, traceability
│   └── 15-development-handoff/      # 20-section handoff + copy-ready Codex & Antigravity prompts
├── .agents/
│   ├── rules/                       # Persistent core constraint rules
│   └── skills/                      # 12 reusable project-specific Agent Skills (SKILL.md)
└── references/                      # Curated research, technical & design reference indices
```

---

## 4. Quick-Start Reading Order

| Role | Start Here |
|---|---|
| **Founder / Executive Sponsor** | [`FINAL_PROJECT_READINESS_REPORT.md`](docs/FINAL_PROJECT_READINESS_REPORT.md) → [`NAME_AND_TRADEMARK_RISK.md`](docs/01-market-research/NAME_AND_TRADEMARK_RISK.md) → [`OPEN_DECISIONS.md`](docs/14-governance/OPEN_DECISIONS.md) → [`PROJECT_CHARTER.md`](docs/00-foundation/PROJECT_CHARTER.md) |
| **Product / UX / Design** | [`PRODUCT_REQUIREMENTS.md`](docs/03-product/PRODUCT_REQUIREMENTS.md) → [`MVP_DEFINITION.md`](docs/03-product/MVP_DEFINITION.md) → [`DESIGN_SYSTEM.md`](docs/05-brand-and-design/DESIGN_SYSTEM.md) → [`SCREEN_INVENTORY.md`](docs/05-brand-and-design/SCREEN_INVENTORY.md) |
| **Software Architects / Engineers** | [`AGENTS.md`](AGENTS.md) → [`DEVELOPMENT_HANDOFF.md`](docs/15-development-handoff/DEVELOPMENT_HANDOFF.md) → [`SYSTEM_ARCHITECTURE.md`](docs/07-system-architecture/SYSTEM_ARCHITECTURE.md) → [`DATABASE_DESIGN.md`](docs/08-data-and-integrations/DATABASE_DESIGN.md) → [`API_SPECIFICATION.md`](docs/08-data-and-integrations/API_SPECIFICATION.md) |
| **Legal / Privacy / Clinical Reviewers** | [`REGULATORY_RESEARCH.md`](docs/09-security-and-compliance/REGULATORY_RESEARCH.md) → [`DATA_PRIVACY_FRAMEWORK.md`](docs/09-security-and-compliance/DATA_PRIVACY_FRAMEWORK.md) → [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md) → [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](docs/12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md) |
| **Codex / Antigravity Agents** | [`AGENTS.md`](AGENTS.md) / [`GEMINI.md`](GEMINI.md) → [`INITIAL_CODEX_PROMPT.md`](docs/15-development-handoff/INITIAL_CODEX_PROMPT.md) / [`INITIAL_ANTIGRAVITY_PROMPT.md`](docs/15-development-handoff/INITIAL_ANTIGRAVITY_PROMPT.md) → `.agents/skills/` |

Browse the complete file index in [`docs/00-foundation/DOCUMENTATION_INDEX.md`](docs/00-foundation/DOCUMENTATION_INDEX.md).

---

## 5. Critical Notices Before Development Begins

- **Naming & Trademark Clearance (`DEC-001` — `PROPOSED`):** Comparative research superseded legacy `Ally Care` (active Nigerian conflict with BAS Group's `ALLYCare` / `ALLY Healthcare Limited`) and rejected `ap Care - App` and `Ally Partner Care`. **`AP Care`** is the recommended working name (`4.60/5.00`; fits 11-char SMS Sender ID). Do **not** abbreviate to standalone **`APC`**, and do not file final trademarks, domains, or print collateral until Nigerian IP counsel completes CAC and Trademarks Registry clearance.
- **No Application Code Yet:** This workspace intentionally contains **zero** `package.json`, source code, migrations, Dockerfiles, or installed dependencies. Explicit founder approval is required to unlock Phase 1 implementation.
- **No Live Student Data Before Gate B:** Qualified Nigerian legal/NDPA 2023/DPIA review, clinical/laboratory governance sign-off, MLSCN partner verification, security testing, and pilot institution written approval must precede live data processing.
- **Important Limitation:** These documents are engineering and product specifications — **not** legal advice, regulatory approval, clinical protocol, penetration-test certification, or proof of production capacity.
