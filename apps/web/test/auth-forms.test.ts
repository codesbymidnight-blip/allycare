import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const srcDir = join(process.cwd(), "src");

describe("@ap-care/web authentication form security (P0 / F-01)", () => {
  it("never submits credentials or OTP codes over HTTP GET", () => {
    const signInPage = readFileSync(join(srcDir, "app", "(public)", "auth", "sign-in", "page.tsx"), "utf8");
    const mfaPage = readFileSync(join(srcDir, "app", "(public)", "auth", "mfa", "page.tsx"), "utf8");
    const signInForm = readFileSync(join(srcDir, "components", "sign-in-form.tsx"), "utf8");
    const mfaForm = readFileSync(join(srcDir, "components", "mfa-form.tsx"), "utf8");

    expect(signInPage).toContain("SignInForm");
    expect(mfaPage).toContain("MfaForm");

    for (const form of [signInForm, mfaForm]) {
      expect(form.toLowerCase()).not.toContain('method="get"');
      expect(form).toContain('method="post"');
      expect(form).toContain('method: "POST"');
      expect(form).toContain('credentials: "include"');
    }

    expect(signInForm).toContain("/api/v1/auth/login");
    expect(signInForm).toContain("maxLength={128}");
    expect(mfaForm).toContain("/api/v1/auth/mfa/verify");
    expect(mfaForm).toContain("X-CSRF-Token");
    expect(mfaForm).toContain("ap_care_csrf");
  });
});
