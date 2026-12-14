import { expect, type Page } from "@playwright/test";

export function mealCards(page: Page) {
  return page.getByRole("list", { name: "Meals" }).getByRole("listitem");
}

/** Our error message; Next's route announcer is also role="alert", outside <main>. */
export function errorAlert(page: Page) {
  return page.getByRole("main").getByRole("alert");
}

export function summary(page: Page) {
  return page.getByRole("status");
}

export async function search(page: Page, term: string) {
  await page.getByRole("searchbox", { name: "Search meals by name" }).fill(term);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(new RegExp(`search=${encodeURIComponent(term)}`));
}

/**
 * Ticks filter checkboxes the way each kind of user would: with JavaScript
 * every tick applies immediately; without it the form is submitted with
 * the Apply button.
 */
export async function applyFilters(
  page: Page,
  javaScriptEnabled: boolean,
  labels: string[],
) {
  for (const label of labels) {
    await page.getByRole("checkbox", { name: label, exact: true }).check();
    if (javaScriptEnabled) {
      await expect(page).toHaveURL(new RegExp(`=${encodeURIComponent(label)}(&|$)`));
    }
  }

  if (!javaScriptEnabled) {
    await page.getByRole("button", { name: "Apply filters" }).click();
  }
}
