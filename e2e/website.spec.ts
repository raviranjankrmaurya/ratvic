import { expect, test } from "@playwright/test";

/**
 * Public site journeys. These assert the things a broken deploy actually breaks:
 * navigation, page identity, images loading, and the mobile menu opening.
 */
test.describe("public website", () => {
  test("home page renders the hero and the primary calls to action", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Intelligence that moves business forward");
    await expect(page.getByRole("link", { name: /explore solutions/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /book a consultation/i }).first()).toBeVisible();
  });

  test("primary navigation reaches each top-level section", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop navigation is behind the hamburger on mobile — see the mobile test");
    await page.goto("/");
    const targets = [
      { link: "Work", heading: /engineering work we can show/i, url: "/case-studies" },
      { link: "Insights", heading: /notes from building governed systems/i, url: "/insights" },
      { link: "About", heading: /engineering company that happens to work in ai/i, url: "/about" },
    ];
    for (const target of targets) {
      await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: target.link, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${target.url}$`));
      await expect(page.getByRole("heading", { level: 1 })).toContainText(target.heading);
      await page.goto("/");
    }
  });

  test("service detail pages resolve from the services index", async ({ page }) => {
    await page.goto("/services");
    await page.getByRole("link", { name: /document intelligence/i }).first().click();
    await expect(page).toHaveURL(/\/services\/document-intelligence$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/structured, verifiable records/i);
  });

  test("every image on the home page loads", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(async () => {
      document.documentElement.style.scrollBehavior = "auto";
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 80));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForFunction(() => Array.from(document.images).every((image) => image.complete), null, {
      timeout: 20_000,
    });
    const broken = await page.evaluate(() =>
      Array.from(document.images)
        .filter((image) => !image.complete || image.naturalWidth === 0)
        .map((image) => image.currentSrc),
    );
    expect(broken).toEqual([]);
  });

  test("contact form blocks submission until it is valid", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("button", { name: /send enquiry/i }).click();
    await expect(page.getByText(/work email is required|enter a valid work email/i)).toBeVisible();
    await expect(page.getByRole("alert").first()).toBeVisible();
  });

  test("mobile navigation opens and lists the sections", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile project only");
    await page.goto("/");
    await page.getByRole("button", { name: /menu/i }).click();
    const nav = page.getByRole("navigation", { name: "Mobile" });
    await expect(nav).toBeVisible();
    await nav.getByRole("button", { name: "Services" }).click();
    await expect(nav.getByRole("link", { name: /ai agent development/i })).toBeVisible();
  });

  test("reduced motion is respected", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible();
    const opacity = await heading.evaluate((element) => getComputedStyle(element).opacity);
    expect(Number(opacity)).toBeGreaterThan(0.9);
  });

  test("a 404 route offers a way back", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/does not exist/i);
    await expect(page.getByRole("link", { name: /back to home/i })).toBeVisible();
  });
});
