import type { ParsedUrlQuery } from "querystring";
import type { FilterUrlOptions } from "@/lib/utils";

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
    search: parseSearch(query.search),
    categories: matchKnown(query.category, known.categories),
    areas: matchKnown(query.area, known.areas),
    page: parsePage(query.page),
  };
}

/**
 * Reads the list state carried on a detail page URL, used only to link back
 * to the same results. The home page validates it again when it loads, so
 * values are cleaned up here but not checked against the option lists.
 */
export function parseListState(query: ParsedUrlQuery): FilterUrlOptions {
  const page = parsePage(query.page);
  return {
    searchQuery: parseSearch(query.search),
    categories: listValues(query.category),
    areas: listValues(query.area),
    page: page > 1 ? page : undefined,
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

function parseSearch(value: QueryValue): string {
  return firstValue(value).trim().slice(0, MAX_SEARCH_LENGTH);
}

/** Trimmed, de-duplicated, non-empty values of a repeatable param. */
function listValues(value: QueryValue): string[] {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  return [...new Set(values.map((v) => v.trim()).filter(Boolean))];
}

/**
 * Maps values from the URL onto the real option names (so "beef" becomes
 * "Beef"), dropping duplicates and anything that is not a known option.
 * Unknown values would otherwise each cost an API call and a cache entry.
 */
function matchKnown(value: QueryValue, known: string[]): string[] {
  const byLowerCase = new Map(known.map((name) => [name.toLowerCase(), name]));

  const matched = listValues(value)
    .map((v) => byLowerCase.get(v.toLowerCase()))
    .filter((v): v is string => v !== undefined);

  return [...new Set(matched)];
}
