export interface FilterUrlOptions {
  categories?: string[];
  areas?: string[];
  searchQuery?: string;
  page?: number;
}

export function buildFilterUrl(options: FilterUrlOptions): string {
  const { categories = [], areas = [], searchQuery, page } = options;
  const params = new URLSearchParams();

  if (searchQuery) params.set("search", searchQuery);
  categories.forEach((cat) => params.append("category", cat));
  areas.forEach((area) => params.append("area", area));
  if (page !== undefined) params.set("page", page.toString());

  const query = params.toString();
  return query ? `/?${query}` : "/";
}

/**
 * Link to a meal's detail page that carries the current list state, so the
 * detail page can link back to the same results without relying on history.
 *
 * @example
 * buildMealUrl("52805", { searchQuery: "lamb", page: 2 })
 * // Returns: "/meals/52805?search=lamb&page=2"
 */
export function buildMealUrl(id: string, listState: FilterUrlOptions = {}): string {
  const listQuery = buildFilterUrl(listState).slice(1);
  return `/meals/${encodeURIComponent(id)}${listQuery}`;
}

/**
 * Remove an item from an array (immutable)
 *
 * @param array - Source array
 * @param item - Item to remove
 * @returns New array without the specified item
 *
 * @example
 * removeFromArray(['a', 'b', 'c'], 'b')
 * // Returns: ['a', 'c']
 */
export function removeFromArray<T>(array: T[], item: T): T[] {
  return array.filter((i) => i !== item);
}
