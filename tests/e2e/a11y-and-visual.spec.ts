import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PUBLIC_ROUTES = ["/", "/auth/sign-in", "/auth/mfa"] as const;

const WORKSPACE_ROUTES = [
  "/student/home",
  "/student/programmes",
  "/student/onboarding",
  "/student/appointments",
  "/student/updates",
  "/lab/dashboard",
  "/lab/check-in",
  "/lab/specimens",
  "/lab/results",
  "/lab/referrals",
  "/institution/dashboard",
  "/institution/programmes",
  "/institution/cohort",
  "/institution/reports",
  "/ops/dashboard",
  "/ops/institutions",
  "/ops/partners",
  "/ops/finance",
  "/ops/support",
  "/qa/dashboard",
  "/qa/audit",
  "/qa/credentials",
  "/qa/incidents",
  "/qa/break-glass"
] as const;

const CLINICAL_PREVIEW_ROUTES = new Set<string>([
  "/lab/dashboard",
  "/lab/check-in",
  "/lab/specimens",
  "/lab/results",
  "/lab/referrals",
  "/qa/break-glass"
]);

const PRESUMPTIVE_COPY_ROUTES = new Set<string>(["/student/updates", "/lab/results"]);

async function seedSyntheticPreviewCookie(page: Page, baseURL: string) {
  await page.context().addCookies([
    {
      name: "ap_care_session",
      value: "synthetic_e2e_preview_only",
      url: baseURL,
      httpOnly: true,
      sameSite: "Lax"
    }
  ]);
}

async function assertWcagAndLayout(page: Page, route: string, isMobile: boolean) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();

  const seriousOrCritical = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical"
  );

  expect(
    seriousOrCritical,
    `WCAG serious/critical violations on ${route}: ${JSON.stringify(
      seriousOrCritical.map((v) => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        nodes: v.nodes.map((n) => n.target.join(" "))
      })),
      null,
      2
    )}`
  ).toEqual([]);

  // Mandatory non-production synthetic banner
  await expect(page.getByText(/SYNTHETIC DEMO DATA/i).first()).toBeVisible();

  if (CLINICAL_PREVIEW_ROUTES.has(route)) {
    await expect(page.getByText(/SYNTHETIC PREVIEW ONLY/i).first()).toBeVisible();
  }

  if (PRESUMPTIVE_COPY_ROUTES.has(route)) {
    await expect(page.getByText(/not a definitive diagnosis/i).first()).toBeVisible();
    await expect(page.getByText(/GC-MS \/ LC-MS\/MS/i).first()).toBeVisible();
  }

  if (isMobile) {
    // 360px reflow guard: zero page-level horizontal overflow (scrollable tables handle overflow inside wrappers)
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    }));
    expect(
      overflow.scrollWidth,
      `Horizontal overflow on ${route} at 360px (${overflow.scrollWidth} > ${overflow.innerWidth})`
    ).toBeLessThanOrEqual(overflow.innerWidth + 1);

    // Primary mobile bottom nav links on Student Portal must meet >= 44px height
    if (route.startsWith("/student/")) {
      const bottomLinks = page.locator('nav[aria-label="Mobile student navigation"] a');
      const count = await bottomLinks.count();
      expect(count).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < count; i++) {
        const box = await bottomLinks.nth(i).boundingBox();
        expect(box?.height ?? 0, `Bottom nav link ${i} height on ${route}`).toBeGreaterThanOrEqual(44);
      }
    }
  }
}

test.describe("Phase 10 WCAG 2.2 AA & Visual QA across public and all 24 workspace routes", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`public route ${route} passes axe-core WCAG 2.2 AA`, async ({ page }, testInfo) => {
      const isMobile = testInfo.project.name === "mobile-360";
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await assertWcagAndLayout(page, route, isMobile);
    });
  }

  for (const route of WORKSPACE_ROUTES) {
    test(`workspace route ${route} passes axe-core WCAG 2.2 AA`, async ({
      page,
      baseURL
    }, testInfo) => {
      const isMobile = testInfo.project.name === "mobile-360";
      await seedSyntheticPreviewCookie(page, baseURL ?? "http://127.0.0.1:3000");
      await page.goto(route, { waitUntil: "domcontentloaded" });
      // Wait briefly for client hydration & graceful offline API fallback
      await page.waitForLoadState("networkidle").catch(() => {});
      await assertWcagAndLayout(page, route, isMobile);
    });
  }
});
