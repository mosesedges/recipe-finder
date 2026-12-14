import { expect, test } from "@playwright/test";
import { mealCards } from "./helpers";

test.describe("small screens", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("filter groups start collapsed and open on demand", async ({ page, javaScriptEnabled }) => {
    await page.goto("/");

    const indian = page.getByRole("checkbox", { name: "Indian" });
    await expect(indian).toBeHidden();
    await expect(page.getByRole("checkbox", { name: "Beef" })).toBeHidden();

    await page.locator("summary", { hasText: "Cuisine / Area" }).click();
    await expect(indian).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Beef" })).toBeHidden();

    await indian.check();
    if (!javaScriptEnabled) {
      await page.getByRole("button", { name: "Apply filters" }).click();
    }
    await expect(page).toHaveURL("/?area=Indian");
    await expect(page.getByText("(1 selected)")).toBeVisible();
  });

  test("returns to the top from the end of the results", async ({ page }) => {
    await page.goto("/?category=Beef");
    await expect(mealCards(page).first()).toBeVisible();

    const backToTop = page.getByRole("link", { name: "Back to top" });
    await backToTop.scrollIntoViewIfNeeded();
    await backToTop.click();

    await expect(page.getByRole("heading", { name: "Recipe Finder" })).toBeInViewport();
  });
});

test.describe("desktop", () => {
  test("shows the filter lists open and no back-to-top link", async ({ page }) => {
    await page.goto("/?category=Beef");

    await expect(page.getByRole("checkbox", { name: "Beef" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Indian" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to top" })).toBeHidden();
  });
});
