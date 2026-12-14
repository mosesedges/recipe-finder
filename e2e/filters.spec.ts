import { expect, test } from "@playwright/test";
import { applyFilters, mealCards, search, summary } from "./helpers";

test.describe("filters", () => {
  test("ORs values within one filter type", async ({ page, javaScriptEnabled }) => {
    await page.goto("/");
    await applyFilters(page, javaScriptEnabled, ["Beef", "Chicken"]);

    await expect(page).toHaveURL("/?category=Beef&category=Chicken");
    await expect(summary(page)).toHaveText("Found 10 meals (Page 1 of 1)");
  });

  test("ANDs across filter types", async ({ page, javaScriptEnabled }) => {
    await page.goto("/");
    await applyFilters(page, javaScriptEnabled, ["Beef", "Chicken", "Italian"]);

    // (Beef OR Chicken) AND Italian
    await expect(summary(page)).toHaveText("Found 4 meals (Page 1 of 1)");
    await expect(mealCards(page)).toHaveText([
      /Beef Lasagne/,
      /Beef Bolognese/,
      /Chicken Parmigiana/,
      /Chicken Cacciatore/,
    ]);
  });

  test("filters search results and keeps the search", async ({ page, javaScriptEnabled }) => {
    await page.goto("/?search=lamb");
    await applyFilters(page, javaScriptEnabled, ["Indian"]);

    await expect(page).toHaveURL("/?search=lamb&area=Indian");
    await expect(summary(page)).toHaveText("Found 4 meals (Page 1 of 1)");
  });

  test("keeps filters when a new search is submitted", async ({ page }) => {
    await page.goto("/?area=Italian");
    await search(page, "beef");

    await expect(page).toHaveURL("/?search=beef&area=Italian");
    await expect(summary(page)).toHaveText("Found 2 meals (Page 1 of 1)");
    await expect(page.getByRole("checkbox", { name: "Italian" })).toBeChecked();
  });

  test("keeps filters across pages", async ({ page }) => {
    await page.goto("/?category=Lamb");
    await page.getByRole("link", { name: "Next page" }).click();

    await expect(page).toHaveURL("/?category=Lamb&page=2");
    await expect(summary(page)).toHaveText("Found 14 meals (Page 2 of 2)");
    await expect(page.getByRole("checkbox", { name: "Lamb", exact: true })).toBeChecked();
  });

  test("removes a single filter from its badge", async ({ page }) => {
    await page.goto("/?search=lamb&category=Lamb&area=Indian");

    await page.getByRole("link", { name: "Remove Area: Indian" }).click();

    await expect(page).toHaveURL("/?search=lamb&category=Lamb");
    await expect(page.getByRole("checkbox", { name: "Indian" })).not.toBeChecked();
    await expect(summary(page)).toHaveText("Found 14 meals (Page 1 of 2)");
  });

  test("clears all filters but keeps the search", async ({ page }) => {
    await page.goto("/?search=lamb&category=Lamb&area=Indian");

    await page.getByRole("link", { name: "Clear all filters" }).click();

    await expect(page).toHaveURL("/?search=lamb");
  });

  test("clears all filters from the filter panel", async ({ page }) => {
    await page.goto("/?search=lamb&category=Lamb&area=Indian");

    await page.getByRole("link", { name: "Clear All", exact: true }).click();

    await expect(page).toHaveURL("/?search=lamb");
    await expect(page.getByRole("checkbox", { name: "Indian" })).not.toBeChecked();
    await expect(page.getByRole("link", { name: "Clear All", exact: true })).toHaveCount(0);
  });
});
