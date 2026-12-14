import type { ParsedUrlQuery } from "querystring";

export const MAX_SEARCH_LENGTH = 100;

export interface MealQuery {
  search: string;
  categories: string[];
  areas: string[];
  page: number;
}

interface KnownOptions {
  categories: string[];
  areas: string[];
}

type QueryValue = string | string[] | undefined;

export function parseMealQuery(
  query: ParsedUrlQuery,
  known: KnownOptions,
): MealQuery {
  return {
    search: firstValue(query.search).trim().slice(0, MAX_SEARCH_LENGTH),
    categories: matchKnown(query.category, known.categories),
    areas: matchKnown(query.area, known.areas),
    page: parsePage(query.page),
  };
}

/** Returns a positive integer page number, falling back to 1. */
export function parsePage(value: QueryValue): number {
  const raw = firstValue(value);
  const page = Number(raw);
  return /^\d+$/.test(raw) && page >= 1 ? page : 1;
}

function firstValue(value: QueryValue): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/**
 * Maps values from the URL onto the real option names (so "beef" becomes
 * "Beef"), dropping duplicates and anything that is not a known option.
 * Unknown values would otherwise each cost an API call and a cache entry.
 */
function matchKnown(value: QueryValue, known: string[]): string[] {
  const byLowerCase = new Map(known.map((name) => [name.toLowerCase(), name]));
  const values = Array.isArray(value) ? value : value ? [value] : [];

  const matched = values
    .map((v) => byLowerCase.get(v.trim().toLowerCase()))
    .filter((v): v is string => v !== undefined);

  return [...new Set(matched)];
}
