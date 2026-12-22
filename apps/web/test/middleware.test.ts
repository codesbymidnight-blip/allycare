import { describe, expect, it } from "vitest";
import { evaluateRouteProtection, sanitizeNextPath } from "../src/middleware";

describe("R-04 Next.js workspace route protection middleware", () => {
  it("redirects unauthenticated requests across all 5 protected workspaces to /auth/sign-in", () => {
    const protectedPaths = [
      "/student/home",
      "/lab/dashboard",
      "/institution/dashboard",
      "/ops/dashboard",
      "/qa/dashboard"
    ];
    for (const path of protectedPaths) {
      const decision = evaluateRouteProtection(path, false);
      expect(decision.action).toBe("redirect");
      expect(decision.destination).toBe(`/auth/sign-in?next=${encodeURIComponent(path)}`);
    }
  });

  it("allows authenticated requests to protected workspaces and leaves public routes open", () => {
    expect(evaluateRouteProtection("/student/home", true)).toEqual({ action: "allow" });
    expect(evaluateRouteProtection("/ops/dashboard", true)).toEqual({ action: "allow" });
    expect(evaluateRouteProtection("/", false)).toEqual({ action: "allow" });
    expect(evaluateRouteProtection("/auth/sign-in", false)).toEqual({ action: "allow" });
    expect(evaluateRouteProtection("/auth/mfa", false)).toEqual({ action: "allow" });
  });

  it("sanitizes next path against open-redirect payloads", () => {
    expect(sanitizeNextPath("//evil.invalid/phish")).toBe("/");
    expect(sanitizeNextPath("https://evil.invalid")).toBe("/");
    expect(sanitizeNextPath("/\\evil")).toBe("/");
    expect(sanitizeNextPath("/institution/dashboard")).toBe("/institution/dashboard");
  });
});
