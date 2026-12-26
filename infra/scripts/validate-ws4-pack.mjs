#!/usr/bin/env node
/**
 * Validates the Phase 12 (Option B) External WS-4 Founder Prep Pack.
 * Fails closed (exit 1) if any package is missing, lacks the draft/non-approval disclaimer,
 * contains broken relative markdown links, or embeds hardcoded legacy commercial figures.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = process.cwd();
const pkgDir = "docs/14-governance/ws4-packages";
const files = [
  `${pkgDir}/README.md`,
  `${pkgDir}/01_CAC_AND_TRADEMARK_COUNSEL_BRIEF.md`,
  `${pkgDir}/02_NDPA_2023_DPCO_AND_DPIA_PACKAGE.md`,
  `${pkgDir}/03_CLINICAL_AND_MLSCN_GOVERNANCE_PACK.md`,
  `${pkgDir}/04_PILOT_INSTITUTION_MSA_TERM_SHEET.md`,
  `${pkgDir}/05_EXTERNAL_PENTEST_RFP.md`,
  `${pkgDir}/06_PSP_AND_DND_VENDOR_SCORECARD.md`
];

const errors = [];
const disclaimer = "DRAFT ENGAGEMENT PACKAGE — NOT LEGAL ADVICE, CLINICAL PROTOCOL, OR REGULATORY APPROVAL";
const linkRegex = /\[[^\]]+\]\(([^)#]+)(?:#[^)]*)?\)/g;

for (const rel of files) {
  const full = join(root, rel);
  if (!existsSync(full)) {
    errors.push(`Missing WS-4 package file: ${rel}`);
    continue;
  }
  const content = readFileSync(full, "utf8");
  if (!content.includes(disclaimer)) {
    errors.push(`Missing mandatory draft/non-approval disclaimer in: ${rel}`);
  }
  if (/30,000|30\/70|AE-FUNAI/i.test(content)) {
    errors.push(`Forbidden legacy pricing/institution string found in: ${rel}`);
  }
  // Check relative markdown links resolve cleanly
  let match;
  while ((match = linkRegex.exec(content)) !== null) {
    const target = match[1];
    if (/^(https?:|mailto:)/i.test(target)) continue;
    const resolved = resolve(dirname(full), target);
    if (!existsSync(resolved)) {
      errors.push(`Broken relative link in ${rel}: ${target}`);
    }
  }
}

if (errors.length > 0) {
  console.error("WS-4 Founder Prep Pack validation FAILED:");
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `WS-4 Founder Prep Pack validation PASSED (${files.length} files, disclaimers present, all relative links resolved, zero legacy defaults).`
);
