import { expect, test } from "@playwright/test";
import { errorAlert, mealCards, search, summary } from "./helpers";

test.describe("search and pagination", () => {
  test("prompts for a search on first visit", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByText("Search for a meal or use filters to discover recipes!"),
    ).toBeVisible();
    await expect(mealCards(page)).toHaveCount(0);
  });

  test("searches by name and shows the first page of results", async ({ page }) => {
    await page.goto("/");
    await search(page, "lamb");

    await expect(summary(page)).toHaveText("Found 14 meals (Page 1 of 2)");
    await expect(mealCards(page)).toHaveCount(12);
    await expect(page.getByRole("link", { name: "Previous" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  test("pages through results while keeping the search", async ({ page }) => {
    await page.goto("/?search=lamb");

    await page.getByRole("link", { name: "Next page" }).click();
    await expect(page).toHaveURL("/?search=lamb&page=2");
    await expect(summary(page)).toHaveText("Found 14 meals (Page 2 of 2)");
    await expect(mealCards(page)).toHaveCount(2);
    await expect(page.getByRole("link", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("searchbox")).toHaveValue("lamb");

    await page.getByRole("link", { name: "Page 1" }).click();
    await expect(page).toHaveURL("/?search=lamb&page=1");
    await expect(mealCards(page)).toHaveCount(12);
  });

  test("redirects an out-of-range page to the last page", async ({ page }) => {
    await page.goto("/?search=lamb&page=99");

    await expect(page).toHaveURL("/?search=lamb&page=2");
    await expect(summary(page)).toHaveText("Found 14 meals (Page 2 of 2)");
  });

  test("redirects an invalid page to the first page", async ({ page }) => {
    await page.goto("/?search=lamb&page=abc");

    await expect(page).toHaveURL("/?search=lamb");
  });

  test("explains when nothing matches and offers a reset", async ({ page }) => {
    await page.goto("/");
    await search(page, "zzzz");

    await expect(summary(page)).toHaveText("No meals found");
    await page.getByRole("link", { name: "Clear search and filters" }).click();
    await expect(page).toHaveURL("/");
  });

  test("shows a friendly error when the recipe API fails", async ({ page }) => {
    const response = await page.goto("/?search=servererror");

    expect(response?.status()).toBe(503);
    await expect(errorAlert(page)).toContainText(
      "We couldn't load recipes right now.",
    );
    await expect(page.getByRole("link", { name: "Try again" })).toHaveAttribute(
      "href",
      "/?search=servererror",
    );
  });
});
