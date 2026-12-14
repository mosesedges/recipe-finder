import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const pages = [
  ["home prompt", "/"],
  ["results with filters", "/?search=lamb&category=Lamb&area=Indian"],
  ["paginated results", "/?search=lamb&page=2"],
  ["no results", "/?search=zzzz"],
  ["API error", "/?search=servererror"],
  ["meal detail", "/meals/1001"],
  ["not found", "/meals/999999"],
];

test.describe("WCAG 2.2 AA scans", () => {
  // axe runs as a script, which a page with JavaScript disabled cannot do.
  // Instead, the javascript project scans each page twice: hydrated, and with
  // the app's scripts blocked, which is the exact markup no-JS users get.
  test.skip(({ javaScriptEnabled }) => !javaScriptEnabled, "axe needs JavaScript");

  for (const [name, path] of pages) {
    for (const mode of ["hydrated", "server-rendered"] as const) {
      test(`${name} (${mode}) has no violations`, async ({ page }) => {
        if (mode === "server-rendered") {
          await page.route("**/_next/static/**/*.js", (route) => route.abort());
        }
        await page.goto(path);

        const { violations } = await new AxeBuilder({ page })
          .withTags(WCAG_22_AA)
          // The YouTube player is third-party content we cannot change.
          .exclude("iframe")
          .analyze();

        expect(
          violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target).join(", ")}`),
        ).toEqual([]);
      });
    }
  }
});

test.describe("keyboard access", () => {
  test("the first Tab stop is a visible skip link to the main content", async ({ page }) => {
    await page.goto("/?search=lamb");

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });

    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();
  });

  test("offers a way to skip past the filters", async ({ page }) => {
    await page.goto("/?search=lamb");

    await page.getByRole("link", { name: "Skip to results" }).focus();
    await page.keyboard.press("Enter");

    await expect(page.getByRole("heading", { name: "Results" })).toBeFocused();
  });
});
