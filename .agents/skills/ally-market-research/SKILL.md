---
name: ally-market-research
description: "Conducts verifiable Nigerian healthcare, tertiary-education, competitor, regulatory-context, payment-rail, and trademark/naming research for Ally Care with strict source hygiene and zero fabricated metrics."
---

# Ally Care — Market Research Skill

## Purpose

Maintain accurate, auditable, decision-grade market intelligence covering Nigerian tertiary institutions (NUC, NBTE, NCCE), laboratory/TPA screening competitors, regulatory announcements (NDLEA, FME, MLSCN, NDPC), payment rails (Paystack, Monnify, Flutterwave, Remita), and brand/trademark collisions (`DEC-001`).

## When to Use (Trigger Conditions)

- Updating competitor profiles, feature comparisons, or positioning against Nigerian/global screening, diagnostic, or campus-health platforms.
- Refreshing Nigerian tertiary-education enrolment/policy context or checking updates to NDLEA / Ministry drug-testing statements.
- Re-evaluating Nigerian PSP pricing, fees, VAT treatment, or TSA/Remita institutional requirements.
- Researching alternative product names/domains or refreshing evidence on the `ALLYCare` / BAS Group conflict (`DEC-001`).

## Required Reading (Doc References)

- [`RESEARCH_SOURCE_REGISTER.md`](../../../docs/01-market-research/RESEARCH_SOURCE_REGISTER.md) — canonical `EXT-xxx` registry.
- [`COMPETITIVE_LANDSCAPE.md`](../../../docs/01-market-research/COMPETITIVE_LANDSCAPE.md) & [`COMPETITOR_FEATURE_MATRIX.md`](../../../docs/01-market-research/COMPETITOR_FEATURE_MATRIX.md).
- [`MARKET_OPPORTUNITY.md`](../../../docs/01-market-research/MARKET_OPPORTUNITY.md) & [`PRODUCT_DIFFERENTIATION.md`](../../../docs/01-market-research/PRODUCT_DIFFERENTIATION.md).
- [`NAME_AND_TRADEMARK_RISK.md`](../../../docs/01-market-research/NAME_AND_TRADEMARK_RISK.md) — critical `RSK-001` / `DEC-001` evidence.
- [`REGULATORY_RESEARCH.md`](../../../docs/09-security-and-compliance/REGULATORY_RESEARCH.md) — NDPA 2023, GAID, MLSCN, NUC/NBTE/NCCE context.

## Step-by-Step Procedure

1. **Audit existing `EXT-xxx` entries first:** Check whether the question is already answered in [`RESEARCH_SOURCE_REGISTER.md`](../../../docs/01-market-research/RESEARCH_SOURCE_REGISTER.md) and note the publication/verification date.
2. **Prioritise primary authoritative sources:** Prefer official Nigerian statutory bodies (NUC, NBTE, NCCE, MLSCN, NDPC, CAC, Remita/CBN), peer-reviewed literature, official vendor pricing pages, and verified press statements over blogs or secondary aggregators.
3. **Register every new external source:** Assign the next sequential **`EXT-xxx`** ID recording: Title, Publisher, URL (verified live only!), Date Published/Accessed, Source Type, Key Verified Finding, and Limitations/Caveats.
4. **Mark unknowns explicitly:** Where competitor pricing, revenue, active campus count, lab count, or SLA is unavailable, write **`"Not publicly disclosed"`** — never estimate or invent proxy numbers silently.
5. **Cross-check policy volatility:** For NDLEA / Ministry statements, always record stakeholder reactions (e.g., CVC, ASUU, NANS, civil society) and distinguish **policy announcement / circular** from **enacted enforceable law**.
6. **Check naming & trademark exposure (`DEC-001`):** For any proposed alternative name, screen web presence, Google Play/App Store, `.ng`/`.com` patterns, and Nigerian healthcare entities — **flag clearly as preliminary desk research, NOT CAC/Trademarks Registry legal clearance**.
7. **Synthesise implications:** Translate findings into concrete Ally Care impacts (pricing flexibility, adapter integrations, differentiation, risk severity `RSK-xxx`).

## Hard Guardrails / Prohibitions

- **Never** fabricate URLs, citations, statistics, market-size TAM/SAM/SOM figures, competitor reviews, pricing, or government endorsements.
- **Never** present vendor marketing claims as independently verified facts without qualification.
- **Never** claim NDLEA, Federal Ministry of Education, NUC, or MLSCN endorsement, partnership, accreditation, or portal integration.
- **Never** declare `Ally Care` (or any candidate name) legally cleared without formal CAC + Nigerian Trademarks Registry search by qualified Nigerian IP counsel (`DEC-001`).
- **Never** present regulatory research as legal advice.

## Expected Outputs

- Updated `EXT-xxx` citation rows ready for [`RESEARCH_SOURCE_REGISTER.md`](../../../docs/01-market-research/RESEARCH_SOURCE_REGISTER.md).
- Fact-separated research brief (`VERIFIED FACT` / `NOT PUBLICLY DISCLOSED` / `LIMITATION` / `STRATEGIC IMPLICATION`).
- Updated risk/positioning deltas referencing exact doc paths and `RSK-xxx`/`DEC-xxx` IDs.

## Quality Checks / Exit Criteria

- Every external claim maps to an exact `EXT-xxx` entry with publisher, access date, and verified source URL.
- Unknown metrics explicitly say `"Not publicly disclosed"`.
- Conflicting or volatile policy claims capture multiple stakeholder perspectives neutrally.
- Legal/IP clearance disclaimer is present on all regulatory and naming analyses.
