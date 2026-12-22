import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isNonProductionEnvironment } from "@ap-care/shared";
import { describe, expect, it } from "vitest";

const srcDir = join(process.cwd(), "src");

describe("@ap-care/web Phase 1 design & compliance guards", () => {
  it("renders synthetic banner for all non-production environments", () => {
    expect(isNonProductionEnvironment("development")).toBe(true);
    expect(isNonProductionEnvironment("staging")).toBe(true);
    expect(isNonProductionEnvironment("demo")).toBe(true);
    expect(isNonProductionEnvironment("production")).toBe(false);
  });

  it("never uses raw #54C1C9 as light-surface text class and preserves DEC-008 tokens", () => {
    const css = readFileSync(join(srcDir, "app", "globals.css"), "utf8");
    expect(css).toContain("--ui-teal-text: #1D6F77");
    expect(css).toContain("--ui-lavender-text: #5E5399");
    expect(css).toContain("--status-presumptive-text: #6B3FA0");

    const filesToCheck = [
      join(srcDir, "app", "(student)", "student", "home", "page.tsx"),
      join(srcDir, "app", "(lab)", "lab", "dashboard", "page.tsx"),
      join(srcDir, "app", "(institution)", "institution", "dashboard", "page.tsx"),
      join(srcDir, "app", "(ops)", "ops", "dashboard", "page.tsx"),
      join(srcDir, "app", "(qa)", "qa", "dashboard", "page.tsx"),
      join(srcDir, "app", "(public)", "page.tsx"),
      join(srcDir, "components", "workspace-shell.tsx"),
      join(srcDir, "components", "status-chip.tsx"),
      join(srcDir, "components", "presumptive-positive-card.tsx"),
      join(srcDir, "components", "workspace-bootstrap-view.tsx")
    ];

    for (const file of filesToCheck) {
      const content = readFileSync(file, "utf8");
      expect(content, file).not.toContain("text-[#54C1C9]");
      expect(content, file).not.toContain("/university/");
      expect(content, file).not.toContain("/auth/login");
      expect(content, file).not.toMatch(/\bAPC\b/);
    }
  });

  it("uses canonical DEC-025 workspace routes", () => {
    const landing = readFileSync(join(srcDir, "app", "(public)", "page.tsx"), "utf8");
    expect(landing).toContain("/auth/sign-in");
    expect(landing).toContain("/student/home");
    expect(landing).toContain("/lab/dashboard");
    expect(landing).toContain("/institution/dashboard");
    expect(landing).toContain("/ops/dashboard");
    expect(landing).toContain("/qa/dashboard");
  });
});
