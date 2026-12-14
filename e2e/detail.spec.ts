import { expect, test } from "@playwright/test";
import { errorAlert, mealCards, summary } from "./helpers";

test.describe("meal detail page", () => {
  test("shows the full recipe", async ({ page }) => {
    await page.goto("/meals/1001");

    await expect(page).toHaveTitle("Lamb Biryani | Recipe Finder");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lamb Biryani");
    await expect(page.getByText("Category: Lamb")).toBeAttached();
    await expect(page.getByText("Area: Indian")).toBeAttached();
    await expect(page.getByRole("list", { name: "Tags" })).toHaveText(/#Curry.*#Meat/);

    const ingredients = page.locator("section").filter({
      has: page.getByRole("heading", { name: "Ingredients" }),
    });
    await expect(ingredients.getByRole("listitem")).toHaveText(["1 large Onion", "Pinch Salt"]);

    const instructions = page.locator("section").filter({
      has: page.getByRole("heading", { name: "Instructions" }),
    });
    await expect(instructions.locator("ol > li")).toHaveText([
      "Prepare the ingredients for Lamb Biryani.",
      "Cook until done and serve.",
    ]);

    await expect(page.getByTitle("Lamb Biryani video tutorial")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/r7SYVSG5nxo",
    );
    await expect(
      page.getByRole("link", { name: "Watch on YouTube (opens in a new tab)" }),
    ).toHaveAttribute("href", "https://www.youtube.com/watch?v=r7SYVSG5nxo");
  });

  test("links to non-YouTube videos without embedding them", async ({ page }) => {
    await page.goto("/meals/1003");

    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Watch the video (opens in a new tab)" }),
    ).toHaveAttribute("href", "https://www.bbcgoodfood.com/videos/lamb-tagine");
  });

  test("returns to the same page of results", async ({ page }) => {
    await page.goto("/?search=lamb&category=Lamb&page=2");
    await mealCards(page).first().getByRole("link").click();

    await expect(page).toHaveURL(/\/meals\/\d+\?search=lamb&category=Lamb&page=2$/);
    await page.getByRole("link", { name: "Back to search" }).click();

    await expect(page).toHaveURL("/?search=lamb&category=Lamb&page=2");
    await expect(summary(page)).toHaveText("Found 14 meals (Page 2 of 2)");
  });

  test("returns to the homepage when opened directly", async ({ page }) => {
    await page.goto("/meals/1001");
    await page.getByRole("link", { name: "Back to search" }).click();

    await expect(page).toHaveURL("/");
  });

  for (const id of ["999999", "not-a-number"]) {
    test(`shows a 404 page for meal id "${id}"`, async ({ page }) => {
      const response = await page.goto(`/meals/${id}`);

      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
      await page.getByRole("link", { name: "Back to search" }).click();
      await expect(page).toHaveURL("/");
    });
  }

  test("shows a friendly error when the recipe API fails", async ({ page }) => {
    const response = await page.goto("/meals/500500");

    expect(response?.status()).toBe(503);
    await expect(errorAlert(page)).toContainText("Recipe unavailable");
    await expect(page.getByRole("link", { name: "Try again" })).toHaveAttribute(
      "href",
      "/meals/500500",
    );
  });
});
