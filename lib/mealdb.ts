import { createCache } from "@/lib/cache";
import type {
  Area,
  AreaResponse,
  Category,
  CategoryResponse,
  Meal,
  MealResponse,
  MealSummary,
  MealSummaryResponse,
} from "@/types/meal";

const DEFAULT_BASE_URL = "https://www.themealdb.com/api/json/v1/1";
const REQUEST_TIMEOUT_MS = 8000;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

// Category and area lists almost never change; search results are the most
// likely to pick up newly added meals, so they expire soonest.
const TTL = {
  lists: 24 * HOUR,
  filter: HOUR,
  lookup: HOUR,
  search: 10 * MINUTE,
};

export const mealDbCache = createCache({ ttlMs: HOUR, maxEntries: 500 });

export class MealDbError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "MealDbError";
  }
}

function buildUrl(endpoint: string, params: Record<string, string>): string {
  // Read on every call so tests and the e2e mock server can point elsewhere.
  const baseUrl = (process.env.MEALDB_API_URL ?? DEFAULT_BASE_URL).replace(
    /\/+$/,
    "",
  );
  const url = new URL(`${baseUrl}/${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

async function fetchJson<T>(url: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new MealDbError("Could not reach TheMealDB", undefined, {
      cause: error,
    });
  }

  if (!response.ok) {
    throw new MealDbError(
      `TheMealDB responded with ${response.status}`,
      response.status,
    );
  }

  try {
    return (await response.json()) as T;
  } catch (error) {
    throw new MealDbError("TheMealDB returned an invalid response", undefined, {
      cause: error,
    });
  }
}

function cachedRequest<T>(
  endpoint: string,
  params: Record<string, string>,
  ttlMs: number,
): Promise<T> {
  const url = buildUrl(endpoint, params);
  return mealDbCache.get(url, () => fetchJson<T>(url), ttlMs);
}

// The API uses `null` for "no results" and a string such as "Invalid ID" for
// malformed lookups, so anything that is not an array is treated as empty.
function asList<T>(value: unknown): T[] {
  return Array.isArray(value) ? value : [];
}

export async function searchMeals(query: string): Promise<Meal[]> {
  const data = await cachedRequest<MealResponse>(
    "search.php",
    { s: query.trim().toLowerCase() },
    TTL.search,
  );
  return asList<Meal>(data.meals);
}

export async function getMealById(id: string): Promise<Meal | null> {
  const data = await cachedRequest<MealResponse>(
    "lookup.php",
    { i: id },
    TTL.lookup,
  );
  return asList<Meal>(data.meals)[0] ?? null;
}

export async function filterByCategory(
  category: string,
): Promise<MealSummary[]> {
  const data = await cachedRequest<MealSummaryResponse>(
    "filter.php",
    { c: category },
    TTL.filter,
  );
  return asList<MealSummary>(data.meals);
}

export async function filterByArea(area: string): Promise<MealSummary[]> {
  const data = await cachedRequest<MealSummaryResponse>(
    "filter.php",
    { a: area },
    TTL.filter,
  );
  return asList<MealSummary>(data.meals);
}

export async function getCategories(): Promise<Category[]> {
  const data = await cachedRequest<CategoryResponse>(
    "categories.php",
    {},
    TTL.lists,
  );
  return asList<Category>(data.categories).toSorted((a, b) =>
    a.strCategory.localeCompare(b.strCategory),
  );
}

export async function getAreas(): Promise<Area[]> {
  const data = await cachedRequest<AreaResponse>(
    "list.php",
    { a: "list" },
    TTL.lists,
  );
  return asList<Area>(data.meals).toSorted((a, b) =>
    a.strArea.localeCompare(b.strArea),
  );
}
