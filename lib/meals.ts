import { filterByArea, filterByCategory, searchMeals } from "@/lib/mealdb";
import type { MealQuery } from "@/lib/search-params";
import type { MealSummary } from "@/types/meal";

export const PAGE_SIZE = 12;

export interface MealListItem {
  id: string;
  name: string;
  thumbnail: string;
  // null rather than optional: getServerSideProps cannot serialise undefined.
  category: string | null;
  area: string | null;
}

export interface MealResults {
  meals: MealListItem[];
  total: number;
  page: number;
  totalPages: number;
}

/**
 * Finds meals for a search and/or filter combination and returns one page.
 *
 * Values within a filter type are OR'd and filter types are AND'd:
 * category=[Beef, Chicken] + area=[Italian] -> (Beef OR Chicken) AND Italian.
 */
export async function findMeals(query: MealQuery): Promise<MealResults> {
  const matches = query.search
    ? await searchWithFilters(query)
    : await filterOnly(query);

  const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page), totalPages);
  const start = (page - 1) * PAGE_SIZE;

  return {
    meals: matches.slice(start, start + PAGE_SIZE),
    total: matches.length,
    page,
    totalPages,
  };
}

// Search results are full meals that already carry their category and area,
// so filters are applied in memory without any extra requests.
async function searchWithFilters({
  search,
  categories,
  areas,
}: MealQuery): Promise<MealListItem[]> {
  const meals = await searchMeals(search);

  return meals
    .filter(
      (meal) =>
        (categories.length === 0 || categories.includes(meal.strCategory)) &&
        (areas.length === 0 || areas.includes(meal.strArea)),
    )
    .map((meal) => toListItem(meal, meal.strCategory, meal.strArea));
}

// The free API only filters by one value per request and returns summaries
// without category or area. Each selected value is fetched separately, the
// results are unioned per filter type, then intersected across types. The
// request a meal came from tells us its category/area for the card tags.
async function filterOnly({
  categories,
  areas,
}: MealQuery): Promise<MealListItem[]> {
  const [byCategory, byArea] = await Promise.all([
    collectMatches(categories, filterByCategory),
    collectMatches(areas, filterByArea),
  ]);

  const base = byCategory ?? byArea;
  if (!base) return [];

  return [...base.values()]
    .filter(({ meal }) => !byCategory || !byArea || byArea.has(meal.idMeal))
    .map(({ meal }) =>
      toListItem(
        meal,
        byCategory?.get(meal.idMeal)?.value ?? null,
        byArea?.get(meal.idMeal)?.value ?? null,
      ),
    );
}

interface TaggedMeal {
  meal: MealSummary;
  value: string;
}

/** Union of meals matching any of the values, keyed by id; null when no values are selected. */
async function collectMatches(
  values: string[],
  fetchMeals: (value: string) => Promise<MealSummary[]>,
): Promise<Map<string, TaggedMeal> | null> {
  if (values.length === 0) return null;

  const lists = await Promise.all(
    values.map(async (value) =>
      (await fetchMeals(value)).map((meal) => ({ meal, value })),
    ),
  );

  return new Map(lists.flat().map((tagged) => [tagged.meal.idMeal, tagged]));
}

function toListItem(
  meal: MealSummary,
  category: string | null,
  area: string | null,
): MealListItem {
  return {
    id: meal.idMeal,
    name: meal.strMeal,
    thumbnail: meal.strMealThumb,
    category,
    area,
  };
}
