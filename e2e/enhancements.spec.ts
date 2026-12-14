import { expect, test } from "@playwright/test";
import { mealCards, search, summary } from "./helpers";

// Behaviour that only exists when JavaScript runs. The no-javascript
// project skips this file; the other specs cover the baseline.
test.describe("JavaScript enhancements", () => {
  test("navigates without full page reloads", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => ((window as { marker?: boolean }).marker = true));

    await search(page, "lamb");
    await page.getByRole("checkbox", { name: "Indian" }).check();
    await expect(summary(page)).toHaveText("Found 4 meals (Page 1 of 1)");

    expect(await page.evaluate(() => (window as { marker?: boolean }).marker)).toBe(true);
  });

  test("applies filters immediately, without an Apply button", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("button", { name: "Apply filters" })).toHaveCount(0);
    await page.getByRole("checkbox", { name: "Dessert" }).check();

    await expect(page).toHaveURL("/?category=Dessert");
    await expect(summary(page)).toHaveText("Found 3 meals (Page 1 of 1)");
  });

  test("keeps focus on a filter checkbox after it applies", async ({ page }) => {
    await page.goto("/");
    const checkbox = page.getByRole("checkbox", { name: "Mexican" });

    await checkbox.focus();
    await page.keyboard.press("Space");

    await expect(page).toHaveURL("/?area=Mexican");
    await expect(summary(page)).toHaveText("Found 4 meals (Page 1 of 1)");
    await expect(checkbox).toBeFocused();
    await expect(checkbox).toBeChecked();
  });

  test("moves focus to the results after changing page", async ({ page }) => {
    await page.goto("/?search=lamb");

    await page.getByRole("link", { name: "Next page" }).focus();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL("/?search=lamb&page=2");
    await expect(page.getByRole("heading", { name: "Results" })).toBeFocused();
  });

  test("moves focus to the results after removing a filter", async ({ page }) => {
    await page.goto("/?category=Lamb&area=Indian");

    await page.getByRole("link", { name: "Remove Area: Indian" }).click();

    await expect(page).toHaveURL("/?category=Lamb");
    await expect(page.getByRole("heading", { name: "Results" })).toBeFocused();
  });

  test("goes back to the list in history, keeping the scroll position", async ({ page }) => {
    await page.goto("/?search=lamb");
    const card = mealCards(page).nth(10);
    await card.scrollIntoViewIfNeeded();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    expect(scrollBefore).toBeGreaterThan(0);

    await card.getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lamb Meatballs");
    await page.getByRole("link", { name: "Back to search" }).click();

    await expect(page).toHaveURL("/?search=lamb");
    await expect(mealCards(page)).toHaveCount(12);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(scrollBefore - 50);

    // history.back() rather than a new entry: going back again leaves the app.
    expect(await page.evaluate(() => history.length)).toBe(3);
  });
});
