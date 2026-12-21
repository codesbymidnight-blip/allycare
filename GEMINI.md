# AP Care — Antigravity Workspace Instructions (`GEMINI.md`)

> **Status:** `DRAFT — PENDING REVIEW` | **Version:** `1.1.0` | **Last Updated:** `2026-12-21`
> **Canonical Policy Companion:** [`AGENTS.md`](AGENTS.md) · [`ally-care-core-constraints.md`](.agents/rules/ally-care-core-constraints.md)

This file configures Antigravity agents working inside the **AP Care** workspace (parent: Ally Partners; working product name: `AP Care`, superseding legacy `Ally Care` — **never abbreviate to standalone `APC`**; proposed entity: AP Care Health Technologies Limited — pending `DEC-001` CAC/trademark clearance; market: Nigerian tertiary institutions).

---

## 1. Mandatory Startup Checklist for Every Task

1. Read [`AGENTS.md`](AGENTS.md) and [`.agents/rules/ally-care-core-constraints.md`](.agents/rules/ally-care-core-constraints.md) before modifying or authoring files.
2. Confirm repository stage: **Pre-Development Documentation Only**. Do **not** generate application code, `package.json`, `tsconfig.json`, `.sql` migrations, Dockerfiles, or install dependencies until explicit founder approval unlocks implementation.
3. Activate the relevant project skill under [`.agents/skills/`](.agents/skills/) matching the task domain (see table below).
4. Verify source authority against [`source-register.md`](docs/00-foundation/source-register.md) and [`PROJECT_CHARTER.md`](docs/00-foundation/PROJECT_CHARTER.md).

---

## 2. Core Non-Negotiable Rules (Quick Enforcement)

- **Clinical boundary (`SRC-001` §3):** Coordination platform only — never lab, collector, diagnostician, or result authoriser. Preliminary immunoassay positives are **`presumptive_positive`** only; confirmatory **GC-MS / LC-MS/MS** pathway required. **Zero** automated expulsion, admission denial, or disciplinary actions.
- **Privacy & tenancy (`ADR-006`):** `tenant_id` isolated server-side across session, policy, composite FKs, PostgreSQL RLS (`FORCE`, `SET LOCAL`), Redis, BullMQ, S3, and exports. Never trust browser-supplied `tenant_id`. Ops has **no blanket clinical access** (`FR-055`). University dashboards default to aggregate + small-group suppression. **Synthetic data only** in dev/demo/AI prompts; zero PHI in URLs, logs, or notifications.
- **Financial integrity (`ADR-008`):** Integer `amount_kobo` only; balanced immutable double-entry ledger; reversal journals for corrections; outcome-independent fees. Never default historic AE-FUNAI `₦30,000` or `30/70` split (`DEC-004`).
- **Brand & UX (`SRC-002`):** Preserve 5 exact workspaces and 12 exact modules. Untouched hexes: `#3B3E95`, `#54C1C9`, `#7A6FB8`, `#272968`, `#333333`, `#F4F7FB`. Never use raw `#54C1C9` for light-surface text (`2.13:1` fails WCAG 2.2 AA) — use `#1D6F77` (`DEC-008`). No fake government/NDLEA/MLSCN seals.
- **Epistemic honesty:** Distinguish **VERIFIED FACT**, **`PROPOSED`**, and **`OPEN DECISION`**. Never fabricate citations, prices, endorsements, or clear `DEC-001` (`AP Care`) without Nigerian IP counsel. Never claim NDLEA/Ministry mandate, partnership, or integration. Never abbreviate `AP Care` to standalone `APC`.
- **Architecture discipline (`ADR-001`, `ADR-012`):** Modular monolith, PG16, Redis/BullMQ, private S3 + ClamAV, adapter-based integrations (`ADR-009`). No premature K8s, microservices, Kafka, or data warehouse.

---

## 3. Project-Specific Agent Skills (`.agents/skills/`)

| Task Domain | Skill Directory (`SKILL.md`) |
|---|---|
| Discovery, scoping, assumptions, problem framing | [`.agents/skills/ally-product-discovery/SKILL.md`](.agents/skills/ally-product-discovery/SKILL.md) |
| Market, competitor, NDLEA policy, naming/trademark research | [`.agents/skills/ally-market-research/SKILL.md`](.agents/skills/ally-market-research/SKILL.md) |
| PRD, MVP scoping, roadmap, stories, KPIs | [`.agents/skills/ally-product-management/SKILL.md`](.agents/skills/ally-product-management/SKILL.md) |
| Personas, journeys, IA, workflows, screen states | [`.agents/skills/ally-ux-design/SKILL.md`](.agents/skills/ally-ux-design/SKILL.md) |
| Brand tokens, components, responsive & WCAG 2.2 AA | [`.agents/skills/ally-design-system/SKILL.md`](.agents/skills/ally-design-system/SKILL.md) |
| Clinical governance, CoC, confirmatory/MRO, wording | [`.agents/skills/ally-healthcare-domain/SKILL.md`](.agents/skills/ally-healthcare-domain/SKILL.md) |
| Modular monolith, ADRs, API, DB, tenancy, queues | [`.agents/skills/ally-system-architecture/SKILL.md`](.agents/skills/ally-system-architecture/SKILL.md) |
| NDPA 2023, threat model, RBAC/ABAC, audit, break-glass | [`.agents/skills/ally-security-and-privacy/SKILL.md`](.agents/skills/ally-security-and-privacy/SKILL.md) |
| Double-entry ledger, kobo math, PSP webhooks, reconciliation | [`.agents/skills/ally-financial-integrity/SKILL.md`](.agents/skills/ally-financial-integrity/SKILL.md) |
| Test strategy, `TC-*` suites, a11y, load, release gates | [`.agents/skills/ally-quality-assurance/SKILL.md`](.agents/skills/ally-quality-assurance/SKILL.md) |
| Source register, IDs, links, metadata headers, `DEC`/`ADR` | [`.agents/skills/ally-documentation-governance/SKILL.md`](.agents/skills/ally-documentation-governance/SKILL.md) |
| Pre-code readiness audit, Gate A/B checks, handoff | [`.agents/skills/ally-development-readiness/SKILL.md`](.agents/skills/ally-development-readiness/SKILL.md) |

---

## 4. Workspace Hygiene & Linking

- Use relative Markdown links only, verified against real paths on disk (from root: `docs/...`; from `.agents/skills/<name>/`: `../../../docs/...`).
- Keep diagrams strictly within supported Mermaid syntax (`flowchart TD/LR`, `sequenceDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`, `xychart-beta`), quoting labels containing parentheses or brackets.
- When documenting code-level patterns before implementation approval, mark code fences explicitly as `Documentation Only — NOT an executable migration/file`.
