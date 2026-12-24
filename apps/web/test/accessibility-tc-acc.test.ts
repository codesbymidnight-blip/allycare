import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const webRoot = process.cwd();
const srcDir = join(webRoot, "src");

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry)) {
      results.push(full);
    }
  }
  return results;
}

describe("Phase 6 WCAG 2.2 AA & Security Baseline (TC-ACC-01..10, TC-SEC-22, TC-FIN-10)", () => {
  it("TC-ACC-01, 08: root layout has lang attribute, skip link, banner & reduced-motion + focus-visible CSS", () => {
    const layout = readFileSync(join(srcDir, "app", "layout.tsx"), "utf8");
    expect(layout).toContain('lang="en"');
    expect(layout).toContain('href="#main-content"');
    expect(layout).toContain("SyntheticDemoBanner");

    const css = readFileSync(join(srcDir, "app", "globals.css"), "utf8");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("--ui-teal-text: #1D6F77");
    expect(css).toContain("--ui-lavender-text: #5E5399");
  });

  it("TC-ACC-09: auth forms never block paste (WCAG 2.2 SC 3.3.8) and never submit secrets via GET", () => {
    const signIn = readFileSync(join(srcDir, "components", "sign-in-form.tsx"), "utf8");
    const mfa = readFileSync(join(srcDir, "components", "mfa-form.tsx"), "utf8");
    for (const content of [signIn, mfa]) {
      expect(content.toLowerCase()).not.toContain("onpaste");
      expect(content).not.toMatch(/method=["']GET["']/i);
    }
  });

  it("TC-ACC-10: presumptive positive card uses calm Lavender/Plum & plain non-diagnostic, non-punitive wording", () => {
    const card = readFileSync(join(srcDir, "components", "presumptive-positive-card.tsx"), "utf8");
    expect(card).toContain("not a definitive diagnosis");
    expect(card).toContain("GC-MS / LC-MS/MS");
    expect(card).toContain("never triggers automatic admission denial, expulsion, or");
    expect(card).not.toContain("#991B1B");
    expect(card).not.toContain("bg-[#FEF2F2]");
  });

  it("TC-SEC-22: next.config.ts defines mandatory security headers", () => {
    const cfg = readFileSync(join(webRoot, "next.config.ts"), "utf8");
    expect(cfg).toContain("X-Content-Type-Options");
    expect(cfg).toContain("nosniff");
    expect(cfg).toContain("X-Frame-Options");
    expect(cfg).toContain("DENY");
    expect(cfg).toContain("Referrer-Policy");
    expect(cfg).toContain("no-referrer");
    expect(cfg).toContain("Content-Security-Policy");
    expect(cfg).toContain("frame-ancestors 'none'");
  });

  it("TC-FIN-10: zero hardcoded AE-FUNAI 30000 / 30-70 pricing strings in web source", () => {
    for (const file of collectSourceFiles(srcDir)) {
      const content = readFileSync(file, "utf8");
      expect(content, file).not.toMatch(/AE-FUNAI/i);
      expect(content, file).not.toMatch(/30\/70/);
    }
  });
});
