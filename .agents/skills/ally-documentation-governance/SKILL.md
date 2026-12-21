---
name: ally-documentation-governance
description: "Maintains AP Care's source-of-truth hierarchy, metadata headers, canonical ID namespaces, relative Markdown links, Mermaid syntax hygiene, discrepancy tracking, and DEC/ADR lifecycle integrity."
---

# AP Care — Documentation Governance Skill

## Purpose

Keep the entire AP Care pre-development documentation suite **internally consistent, fully traceable, honestly labelled, properly linked, and ready for founder, legal, clinical, design, and engineering handoff** — with zero silent contradictions, orphan IDs, broken links, or fabricated authority.

## When to Use (Trigger Conditions)

- Creating, revising, auditing, or cross-linking documents anywhere under `docs/`, `references/`, `AGENTS.md`, `GEMINI.md`, or `.agents/`.
- Registering new supplied materials (`SRC-xxx`) or external citations (`EXT-xxx`).
- Tracking changes to `DEC-xxx`, `ADR-xxx`, `RSK-xxx`, `FR-xxx`, `NFR-xxx`, `US-*`, `SCR-*`, or `TC-*` identifiers.
- Checking link integrity, header completeness, status accuracy (`PROPOSED` vs. `APPROVED` vs. `BLOCKED`), or diagram syntax before milestone sign-off.

## Required Reading (Doc References)

- [`source-register.md`](../../../docs/00-foundation/source-register.md) — source authority hierarchy & discrepancy log.
- [`PROJECT_CHARTER.md`](../../../docs/00-foundation/PROJECT_CHARTER.md) — governance & approval gates.
- [`RESEARCH_SOURCE_REGISTER.md`](../../../docs/01-market-research/RESEARCH_SOURCE_REGISTER.md) — external `EXT-xxx` register.
- [`ARCHITECTURE_DECISION_RECORDS.md`](../../../docs/07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md) — `ADR-001`–`ADR-012`.
- [`AGENTS.md`](../../../AGENTS.md) — workspace rules and canonical conventions.

## Step-by-Step Procedure

1. **Enforce standard metadata header** on every major document:
   - `Document ID` (prefix by folder, e.g., `FND-`, `MKT-`, `BUS-`, `PRD-`, `UX-`, `BRD-`, `DSN-`, `ARC-`, `DAT-`, `SEC-`, `QA-`, `OPS-`, `FIN-`)
   - `Status` (`PROPOSED`, `DRAFT — PENDING REVIEW`, `APPROVED`, `REJECTED`, `DEFERRED`, or `BLOCKED`)
   - `Version` (`1.0.0` baseline; bump per material change)
   - `Last Updated` (`YYYY-MM-DD`)
   - `Owner`, `Source References` (`SRC-001`, `SRC-002`, `EXT-xxx`), and `Dependencies`.
2. **Preserve canonical ID namespaces (never recycle or silently renumber):**
   - `DEC-xxx` (governance decisions) · `ADR-xxx` (architecture decisions) · `FR-xxx` / `NFR-xxx` (requirements)
   - `US-STU/LAB/UNI/OPS/QA-xx` (user stories) · `SCR-PUB/STU/LAB/UNI/OPS/QA-xx` (screens)
   - `TC-DOM/SEC/FIN/ACC/PERF-xx` (tests) · `RSK-xxx` (risks) · `EXT-xxx` (external research) · `SRC-xxx` (supplied baseline sources).
3. **Preserve exact naming:** Always use the **5 exact workspaces** and **12 exact domain modules** verbatim; never invent aliases that confuse downstream engineers.
4. **Apply epistemic & status labels consistently:**
   - Distinguish **`VERIFIED FACT`**, **`PROPOSED`**, and **`OPEN DECISION`** explicitly.
   - Keep `DEC-001` (`AP Care` name/CAC/trademark) visibly **`PROPOSED`** until cleared by Nigerian IP counsel (never abbreviate to standalone `APC`).
   - Update downstream docs when a `DEC-xxx` or `ADR-xxx` changes state — log superseded ADRs with a new numbered entry rather than rewriting history.
5. **Verify relative Markdown links & Mermaid hygiene:**
   - Use relative links only — double-check directory depth (from `.agents/skills/<name>/` to `docs/` is `../../../docs/`; from root is `docs/`).
   - Confirm every linked file exists on disk (or clearly flag planned future docs not yet authored rather than creating dead deceptive links).
   - Restrict Mermaid diagrams strictly to `flowchart TD/LR`, `sequenceDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`, and `xychart-beta`; quote node labels containing parentheses or brackets; avoid HTML tags inside labels.
6. **Protect original source immutability:** Never edit, overwrite, rename, or delete anything inside `source-materials/`. Record findings/discrepancies in [`source-register.md`](../../../docs/00-foundation/source-register.md).
7. **Eliminate stubs & placeholders:** Ban `TODO`, `TBD` (unless mapped to a tracked `DEC-xxx` / `Gate B` owner!), `lorem ipsum`, or empty skeleton sections.

## Hard Guardrails / Prohibitions

- **Never** silently upgrade a document or decision from `PROPOSED` / `DRAFT` / `BLOCKED` to `APPROVED` without explicit recorded sign-off.
- **Never** modify files under `source-materials/`.
- **Never** introduce conflicting pricing, hex values, workspace counts, or module names across documents.
- **Never** leave fabricated URLs, unverified citations, or broken relative links.
- **Never** commit application source code or dependency manifests during documentation governance tasks.

## Expected Outputs

- Documentation Audit Report (missing headers, broken links, ID collisions, status mismatches, terminology drift, `source-materials/` integrity check).
- Clean cross-linked Markdown updates adhering to metadata header, epistemic labelling, and Mermaid syntax standards.
- Sync delta listing any affected `DEC-xxx`, `ADR-xxx`, `RSK-xxx`, or downstream docs needing follow-up.

## Quality Checks / Exit Criteria

- 100% of audited docs carry complete metadata headers and valid status values.
- Zero broken internal relative links (verified against workspace file tree).
- Zero unsupported Mermaid types or unquoted special-character labels.
- Zero unflagged contradictions against `SRC-001`, `SRC-002`, or `AGENTS.md`.
- Zero files modified inside `source-materials/`.
