/**
 * @jest-environment node
 */
import {
  MealDbError,
  filterByArea,
  filterByCategory,
  getAreas,
  getCategories,
  getMealById,
  mealDbCache,
  searchMeals,
} from "./mealdb";
import type { Meal } from "@/types/meal";

const API = "https://www.themealdb.com/api/json/v1/1";

const lambTagine = { idMeal: "52805", strMeal: "Lamb Tagine" } as Meal;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

let fetchMock: jest.SpiedFunction<typeof fetch>;

function respondWith(body: unknown, status = 200) {
  fetchMock.mockImplementation(async () => jsonResponse(body, status));
}

function requestedUrl(call = 0) {
  return fetchMock.mock.calls[call][0];
}

beforeEach(() => {
  mealDbCache.clear();
  delete process.env.MEALDB_API_URL;
  fetchMock = jest.spyOn(globalThis, "fetch");
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("searchMeals", () => {
  it("searches by name and returns the meals", async () => {
    respondWith({ meals: [lambTagine] });

    await expect(searchMeals("Lamb")).resolves.toEqual([lambTagine]);
    expect(requestedUrl()).toBe(`${API}/search.php?s=lamb`);
    expect(fetchMock.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("returns an empty list when nothing matches", async () => {
    respondWith({ meals: null });

    await expect(searchMeals("zzz")).resolves.toEqual([]);
  });

  it("reuses the cached response for equivalent queries", async () => {
    respondWith({ meals: [lambTagine] });

    await searchMeals("Lamb");
    await searchMeals("  lamb ");

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("getMealById", () => {
  it("returns the meal when it exists", async () => {
    respondWith({ meals: [lambTagine] });

    await expect(getMealById("52805")).resolves.toEqual(lambTagine);
    expect(requestedUrl()).toBe(`${API}/lookup.php?i=52805`);
  });

  it("returns null for an unknown id", async () => {
    respondWith({ meals: null });

    await expect(getMealById("1")).resolves.toBeNull();
  });

  it("returns null when the API rejects the id", async () => {
    respondWith({ meals: "Invalid ID" });

    await expect(getMealById("abc")).resolves.toBeNull();
  });
});

describe("filter endpoints", () => {
  it.each([
    [filterByCategory, "Side", "c=Side"],
    [filterByArea, "New Zealand", "a=New+Zealand"],
  ])("%p requests filter.php with %s", async (filter, value, query) => {
    respondWith({ meals: [lambTagine] });

    await expect(filter(value)).resolves.toEqual([lambTagine]);
    expect(requestedUrl()).toBe(`${API}/filter.php?${query}`);
  });

});

describe("option lists", () => {
  it("returns categories sorted by name", async () => {
    respondWith({
      categories: [{ strCategory: "Pork" }, { strCategory: "Beef" }],
    });

    const categories = await getCategories();

    expect(categories.map((c) => c.strCategory)).toEqual(["Beef", "Pork"]);
    expect(requestedUrl()).toBe(`${API}/categories.php`);
  });

  it("returns areas sorted by name", async () => {
    respondWith({ meals: [{ strArea: "Mexican" }, { strArea: "Italian" }] });

    const areas = await getAreas();

    expect(areas.map((a) => a.strArea)).toEqual(["Italian", "Mexican"]);
    expect(requestedUrl()).toBe(`${API}/list.php?a=list`);
  });
});

describe("configuration and errors", () => {
  it("uses MEALDB_API_URL when it is set", async () => {
    process.env.MEALDB_API_URL = "http://localhost:4010/api/";
    respondWith({ meals: null });

    await searchMeals("lamb");

    expect(requestedUrl()).toBe("http://localhost:4010/api/search.php?s=lamb");
  });

  it("throws a MealDbError with the status for HTTP failures", async () => {
    respondWith({}, 503);

    const error = await searchMeals("lamb").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(MealDbError);
    expect(error).toMatchObject({ status: 503 });
  });

  it("does not cache failed requests", async () => {
    respondWith({}, 500);
    await expect(searchMeals("lamb")).rejects.toThrow(MealDbError);

    respondWith({ meals: [lambTagine] });
    await expect(searchMeals("lamb")).resolves.toEqual([lambTagine]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("wraps network failures in a MealDbError", async () => {
    const networkError = new TypeError("fetch failed");
    fetchMock.mockRejectedValue(networkError);

    await expect(searchMeals("lamb")).rejects.toMatchObject({
      name: "MealDbError",
      message: "Could not reach TheMealDB",
      cause: networkError,
    });
  });

  it("rejects responses that are not valid JSON", async () => {
    fetchMock.mockImplementation(async () => new Response("<html>"));

    await expect(searchMeals("lamb")).rejects.toThrow(
      "TheMealDB returned an invalid response",
    );
  });
});
