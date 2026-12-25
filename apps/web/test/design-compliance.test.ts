import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { isNonProductionEnvironment } from "@ap-care/shared";
import { describe, expect, it } from "vitest";

const srcDir = join(process.cwd(), "src");

function collectTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry)) {
      results.push(full);
    }
  }
  return results;
}

const ALL_24_WORKSPACE_ROUTES = [
  // Student Portal (5)
  join("(student)", "student", "home", "page.tsx"),
  join("(student)", "student", "programmes", "page.tsx"),
  join("(student)", "student", "onboarding", "page.tsx"),
  join("(student)", "student", "appointments", "page.tsx"),
  join("(student)", "student", "updates", "page.tsx"),
  // Laboratory Portal (5)
  join("(lab)", "lab", "dashboard", "page.tsx"),
  join("(lab)", "lab", "check-in", "page.tsx"),
  join("(lab)", "lab", "specimens", "page.tsx"),
  join("(lab)", "lab", "results", "page.tsx"),
  join("(lab)", "lab", "referrals", "page.tsx"),
  // University Dashboard (4)
  join("(institution)", "institution", "dashboard", "page.tsx"),
  join("(institution)", "institution", "programmes", "page.tsx"),
  join("(institution)", "institution", "cohort", "page.tsx"),
  join("(institution)", "institution", "reports", "page.tsx"),
  // AP Care Operations Console (5)
  join("(ops)", "ops", "dashboard", "page.tsx"),
  join("(ops)", "ops", "institutions", "page.tsx"),
  join("(ops)", "ops", "partners", "page.tsx"),
  join("(ops)", "ops", "finance", "page.tsx"),
  join("(ops)", "ops", "support", "page.tsx"),
  // Quality & Audit Workspace (5)
  join("(qa)", "qa", "dashboard", "page.tsx"),
  join("(qa)", "qa", "audit", "page.tsx"),
  join("(qa)", "qa", "credentials", "page.tsx"),
  join("(qa)", "qa", "incidents", "page.tsx"),
  join("(qa)", "qa", "break-glass", "page.tsx")
];

describe("@ap-care/web Phase 8 design, route & synthetic-preview compliance guards", () => {
  it("renders synthetic banner for all non-production environments", () => {
    expect(isNonProductionEnvironment("development")).toBe(true);
    expect(isNonProductionEnvironment("staging")).toBe(true);
    expect(isNonProductionEnvironment("demo")).toBe(true);
    expect(isNonProductionEnvironment("production")).toBe(false);
  });

  it("enforces DEC-008 tokens, DEC-025 routes, zero standalone APC, and zero GET auth forms across ALL src files", () => {
    const css = readFileSync(join(srcDir, "app", "globals.css"), "utf8");
    expect(css).toContain("--ui-teal-text: #1D6F77");
    expect(css).toContain("--ui-lavender-text: #5E5399");
    expect(css).toContain("--status-presumptive-text: #6B3FA0");

    const files = collectTsFiles(srcDir);
    expect(files.length).toBeGreaterThanOrEqual(30);

    for (const file of files) {
      const content = readFileSync(file, "utf8");
      expect(content, file).not.toContain("text-[#54C1C9]");
      expect(content, file).not.toContain("/university/");
      expect(content, file).not.toMatch(/(?<!\/api\/v1)\/auth\/login/);
      expect(content, file).not.toMatch(/\bAPC\b/);
      expect(content, file).not.toMatch(/method=["']GET["']/i);
    }
  });

  it("ships all 24 canonical workspace routes across the 5 distinct workspaces", () => {
    for (const rel of ALL_24_WORKSPACE_ROUTES) {
      const full = join(srcDir, "app", rel);
      expect(existsSync(full), `Missing workspace route: ${rel}`).toBe(true);
    }
  });

  it("renders SyntheticClinicalNotice on every /lab/* route (Gate B preview guard)", () => {
    const labDir = join(srcDir, "app", "(lab)", "lab");
    const labSubdirs = readdirSync(labDir).filter((entry) =>
      statSync(join(labDir, entry)).isDirectory()
    );
    expect(labSubdirs.sort()).toEqual([
      "check-in",
      "dashboard",
      "referrals",
      "results",
      "specimens"
    ]);
    for (const sub of labSubdirs) {
      const pagePath = join(labDir, sub, "page.tsx");
      const content = readFileSync(pagePath, "utf8");
      expect(content, pagePath).toContain("SyntheticClinicalNotice");
    }
  });

  it("uses canonical DEC-025 workspace routes on the landing page", () => {
    const landing = readFileSync(join(srcDir, "app", "(public)", "page.tsx"), "utf8");
    expect(landing).toContain("/auth/sign-in");
    expect(landing).toContain("/student/home");
    expect(landing).toContain("/lab/dashboard");
    expect(landing).toContain("/institution/dashboard");
    expect(landing).toContain("/ops/dashboard");
    expect(landing).toContain("/qa/dashboard");
  });
});
