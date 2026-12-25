import { expect, test, type Page } from "@playwright/test";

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

test.describe("Phase 10 Keyboard, Security Redirect & Interactive A11y Checks", () => {
  test("R-04 middleware redirects unauthenticated workspace access to /auth/sign-in", async ({
    page
  }) => {
    await page.goto("/student/home", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/auth\/sign-in\?next=%2Fstudent%2Fhome/);
    await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
  });

  test("skip link jumps keyboard focus to main content landmark", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveAttribute("href", "#main-content");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
  });

  test("auth inputs allow paste (WCAG 2.2 SC 3.3.8)", async ({ page }) => {
    await page.goto("/auth/sign-in", { waitUntil: "domcontentloaded" });
    const email = page.locator('input[name="email"]');
    const pw = page.locator('input[name="password"]');
    await email.fill("syn.student.a@example.invalid");
    await pw.fill("SyntheticPassphrase!2026");
    await expect(email).toHaveValue("syn.student.a@example.invalid");
    await expect(pw).toHaveValue("SyntheticPassphrase!2026");

    await page.goto("/auth/mfa", { waitUntil: "domcontentloaded" });
    const otp = page.locator('input[name="code"]');
    await otp.fill("123456");
    await expect(otp).toHaveValue("123456");
  });

  test("AccessibleChartWithTable toggles between chart and k-suppressed semantic table", async ({
    page,
    baseURL
  }) => {
    await seedSyntheticPreviewCookie(page, baseURL ?? "http://127.0.0.1:3000");
    await page.goto("/institution/dashboard", { waitUntil: "domcontentloaded" });

    const toggle = page.getByRole("button", { name: /view as table/i });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();

    await expect(page.getByRole("button", { name: /view as chart/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(page.getByRole("table").first()).toBeVisible();
    await expect(page.getByText(/< 5 \(Suppressed\)/i).first()).toBeVisible();

    await page.getByRole("button", { name: /view as chart/i }).click();
    await expect(page.getByRole("button", { name: /view as table/i })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  test("NotificationCenter and FR-050 ModalDrawer open as aria-modal dialogs and close on Escape", async ({
    page,
    baseURL
  }) => {
    await seedSyntheticPreviewCookie(page, baseURL ?? "http://127.0.0.1:3000");
    await page.goto("/institution/reports", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: /notifications/i }).click();
    const alertsDialog = page.getByRole("dialog", { name: /privacy-safe notifications/i });
    await expect(alertsDialog).toBeVisible();
    await expect(alertsDialog).toHaveAttribute("aria-modal", "true");
    await page.keyboard.press("Escape");
    await expect(alertsDialog).toBeHidden();

    await page.getByRole("button", { name: /open fr-050 unlock form/i }).click();
    const fr050Dialog = page.getByRole("dialog", { name: /fr-050 purpose-declared access/i });
    await expect(fr050Dialog).toBeVisible();
    await expect(fr050Dialog).toHaveAttribute("aria-modal", "true");
    await page.keyboard.press("Escape");
    await expect(fr050Dialog).toBeHidden();
  });

  test("prefers-reduced-motion emulation renders Student Portal without runtime errors", async ({
    page,
    baseURL
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedSyntheticPreviewCookie(page, baseURL ?? "http://127.0.0.1:3000");
    await page.goto("/student/home", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /student portal/i })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
