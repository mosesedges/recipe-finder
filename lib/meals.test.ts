/**
 * @jest-environment node
 */
import { PAGE_SIZE, findMeals } from "./meals";
import {
  filterByArea,
  filterByCategory,
  getMealById,
  searchMeals,
} from "./mealdb";
import type { MealQuery } from "./search-params";
import type { Meal, MealSummary } from "@/types/meal";

jest.mock("./mealdb");

const mockSearch = jest.mocked(searchMeals);
const mockByCategory = jest.mocked(filterByCategory);
const mockByArea = jest.mocked(filterByArea);
const mockLookup = jest.mocked(getMealById);

function summary(id: string): MealSummary {
  return { idMeal: id, strMeal: `Meal ${id}`, strMealThumb: `${id}.jpg` };
}

function meal(id: string, category: string, area: string): Meal {
  return { ...summary(id), strCategory: category, strArea: area } as Meal;
}

function query(overrides: Partial<MealQuery>): MealQuery {
  return { search: "", categories: [], areas: [], page: 1, ...overrides };
}

const ids = (result: { meals: { id: string }[] }) =>
  result.meals.map((m) => m.id);

// Category and area lists keyed by value, mirroring filter.php responses.
const byCategory: Record<string, MealSummary[]> = {
  Beef: [summary("1"), summary("2")],
  Chicken: [summary("3"), summary("4")],
};
const byArea: Record<string, MealSummary[]> = {
  Italian: [summary("2"), summary("3"), summary("9")],
  Mexican: [summary("4")],
};

beforeEach(() => {
  jest.resetAllMocks();
  mockByCategory.mockImplementation(async (c) => byCategory[c] ?? []);
  mockByArea.mockImplementation(async (a) => byArea[a] ?? []);
  mockLookup.mockResolvedValue(null);
});

describe("findMeals without a search term", () => {
  it("returns nothing and makes no requests when no filters are set", async () => {
    const result = await findMeals(query({}));

    expect(result).toEqual({ meals: [], total: 0, page: 1, totalPages: 1 });
    expect(mockByCategory).not.toHaveBeenCalled();
    expect(mockByArea).not.toHaveBeenCalled();
  });

  it("ORs values within a single filter type", async () => {
    const result = await findMeals(query({ categories: ["Beef", "Chicken"] }));

    expect(ids(result)).toEqual(["1", "2", "3", "4"]);
    expect(mockByArea).not.toHaveBeenCalled();
  });

  it("ANDs across filter types", async () => {
    // (Beef OR Chicken) AND Italian
    const result = await findMeals(
      query({ categories: ["Beef", "Chicken"], areas: ["Italian"] }),
    );

    expect(ids(result)).toEqual(["2", "3"]);
  });

  it("combines OR and AND across multiple values of both types", async () => {
    // (Chicken) AND (Italian OR Mexican)
    const result = await findMeals(
      query({ categories: ["Chicken"], areas: ["Italian", "Mexican"] }),
    );

    expect(ids(result)).toEqual(["3", "4"]);
  });

  it("tags each meal with the filter value it matched", async () => {
    const result = await findMeals(
      query({ categories: ["Chicken"], areas: ["Mexican"] }),
    );

    expect(result.meals).toEqual([
      {
        id: "4",
        name: "Meal 4",
        thumbnail: "4.jpg",
        category: "Chicken",
        area: "Mexican",
      },
    ]);
  });

  it("looks up the missing tag when only one filter type is used", async () => {
    mockLookup.mockResolvedValue(meal("3", "Chicken", "Italian"));

    const result = await findMeals(query({ categories: ["Chicken"] }));

    expect(result.meals[0]).toMatchObject({ category: "Chicken", area: "Italian" });
    expect(mockLookup).toHaveBeenCalledTimes(2);
  });

  it("does not look up meals whose tags are both known", async () => {
    await findMeals(query({ categories: ["Chicken"], areas: ["Mexican"] }));

    expect(mockLookup).not.toHaveBeenCalled();
  });

  it("leaves the unknown tag empty when the lookup fails", async () => {
    mockLookup.mockRejectedValue(new Error("network down"));

    const result = await findMeals(query({ areas: ["Mexican"] }));

    expect(result.meals[0]).toMatchObject({ category: null, area: "Mexican" });
  });
});

describe("findMeals with a search term", () => {
  beforeEach(() => {
    mockSearch.mockResolvedValue([
      meal("1", "Lamb", "Moroccan"),
      meal("2", "Lamb", "Indian"),
      meal("3", "Beef", "Indian"),
      meal("4", "Side", "Greek"),
    ]);
  });

  it("returns search results tagged with their category and area", async () => {
    const result = await findMeals(query({ search: "lamb" }));

    expect(ids(result)).toEqual(["1", "2", "3", "4"]);
    expect(result.meals[0]).toMatchObject({
      category: "Lamb",
      area: "Moroccan",
    });
  });

  it("applies filters to search results without extra requests", async () => {
    const result = await findMeals(
      query({ search: "lamb", categories: ["Lamb", "Beef"], areas: ["Indian"] }),
    );

    expect(ids(result)).toEqual(["2", "3"]);
    expect(mockByCategory).not.toHaveBeenCalled();
    expect(mockByArea).not.toHaveBeenCalled();
  });
});

describe("findMeals pagination", () => {
  const manyMeals = Array.from({ length: 30 }, (_, i) =>
    meal(String(i + 1), "Beef", "British"),
  );

  beforeEach(() => {
    mockSearch.mockResolvedValue(manyMeals);
  });

  it(`returns ${PAGE_SIZE} meals per page with page counts`, async () => {
    const result = await findMeals(query({ search: "beef", page: 2 }));

    expect(result.meals).toHaveLength(PAGE_SIZE);
    expect(result.meals[0].id).toBe("13");
    expect(result).toMatchObject({ total: 30, page: 2, totalPages: 3 });
  });

  it("returns the remainder on the last page", async () => {
    const result = await findMeals(query({ search: "beef", page: 3 }));

    expect(ids(result)).toEqual(["25", "26", "27", "28", "29", "30"]);
  });

  it("clamps a page past the end to the last page", async () => {
    const result = await findMeals(query({ search: "beef", page: 99 }));

    expect(result.page).toBe(3);
  });

  it("clamps a page below 1 to the first page", async () => {
    const result = await findMeals(query({ search: "beef", page: 0 }));

    expect(result.page).toBe(1);
  });
});

it("propagates API failures to the caller", async () => {
  mockByArea.mockRejectedValue(new Error("network down"));

  await expect(
    findMeals(query({ categories: ["Beef"], areas: ["Italian"] })),
  ).rejects.toThrow("network down");
});
