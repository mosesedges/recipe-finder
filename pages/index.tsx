import type { GetServerSideProps } from "next";
import Router from "next/router";
import { useEffect, useRef } from "react";
import ActiveFilters from "@/components/ActiveFilters";
import BackToTop from "@/components/BackToTop";
import EmptyState from "@/components/EmptyState";
import ErrorMessage from "@/components/ErrorMessage";
import FilterPanel from "@/components/FilterPanel";
import Layout from "@/components/Layout";
import MealGrid, { MealGridSkeleton } from "@/components/MealGrid";
import Pagination from "@/components/Pagination";
import SearchBar from "@/components/SearchBar";
import { useRouteLoading } from "@/hooks/useRouteLoading";
import { MealDbError, getAreas, getCategories } from "@/lib/mealdb";
import { findMeals, type MealResults } from "@/lib/meals";
import { parseMealQuery, type MealQuery } from "@/lib/search-params";
import { buildFilterUrl } from "@/lib/utils";
import type { Area, Category } from "@/types/meal";

interface HomeProps {
  query: MealQuery;
  categories: Pick<Category, "strCategory">[];
  areas: Area[];
  /** null when TheMealDB could not be reached */
  results: MealResults | null;
  currentUrl: string;
}

export default function Home({
  query,
  categories,
  areas,
  results,
  currentUrl,
}: HomeProps) {
  const { search, categories: selectedCategories, areas: selectedAreas } = query;
  const isLoading = useRouteLoading();
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);

  // After a client-side update, leave focus in the search box or on a filter
  // checkbox so the user can carry on. Anything else (pagination, removing a
  // filter badge, back/forward) moves focus to the results so keyboard and
  // screen reader users are not left at the top of the page or on <body>.
  useEffect(() => {
    const handleComplete = () => {
      if (!document.activeElement?.closest("form")) {
        resultsHeadingRef.current?.focus();
      }
    };

    Router.events.on("routeChangeComplete", handleComplete);
    return () => Router.events.off("routeChangeComplete", handleComplete);
  }, []);

  const hasQuery =
    search !== "" || selectedCategories.length > 0 || selectedAreas.length > 0;
  const listState = {
    searchQuery: search,
    categories: selectedCategories,
    areas: selectedAreas,
    page: results && results.page > 1 ? results.page : undefined,
  };

  return (
    <Layout
      title={search ? `Results for "${search}"` : undefined}
      description="Search and discover delicious meals from around the world"
    >
      <header className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
          Recipe Finder
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Search and discover delicious meals from around the world
        </p>
      </header>

      <div className="mb-6">
        <SearchBar
          defaultValue={search}
          selectedCategories={selectedCategories}
          selectedAreas={selectedAreas}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[18rem_1fr] gap-8 items-start">
        <div>
          <a
            href="#results-heading"
            className="sr-only focus:not-sr-only focus:block focus:mb-4 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-white focus:text-blue-700 focus:shadow focus:outline-2 focus:outline-blue-600"
          >
            Skip to results
          </a>
          <FilterPanel
            categories={categories}
            areas={areas}
            selectedCategories={selectedCategories}
            selectedAreas={selectedAreas}
            searchQuery={search}
          />
        </div>

        <section aria-labelledby="results-heading" aria-busy={isLoading}>
          <h2
            id="results-heading"
            ref={resultsHeadingRef}
            tabIndex={-1}
            className="sr-only"
          >
            Results
          </h2>

          <p role="status" className="mb-4 text-sm text-gray-600 dark:text-gray-400">
            {isLoading ? "Loading meals…" : summarise(results, hasQuery)}
          </p>

          <ActiveFilters
            selectedCategories={selectedCategories}
            selectedAreas={selectedAreas}
            searchQuery={search}
          />

          {!results ? (
            <ErrorMessage
              message="We couldn't load recipes right now. Please check your connection and try again."
              retryHref={currentUrl}
            />
          ) : isLoading ? (
            <MealGridSkeleton />
          ) : results.total > 0 ? (
            <MealGrid meals={results.meals} listState={listState} />
          ) : (
            <EmptyState
              searchQuery={search}
              selectedCategories={selectedCategories}
              selectedAreas={selectedAreas}
            />
          )}

          {results && !isLoading && (
            <Pagination
              currentPage={results.page}
              totalPages={results.totalPages}
              searchQuery={search}
              selectedCategories={selectedCategories}
              selectedAreas={selectedAreas}
            />
          )}

          {/* On small screens the filters and a long grid stack up; desktop
              keeps the filters beside the results, so it is not needed there. */}
          {results && !isLoading && results.total > 0 && (
            <BackToTop className="lg:hidden" />
          )}
        </section>
      </div>
    </Layout>
  );
}

function summarise(results: MealResults | null, hasQuery: boolean): string {
  if (!results || !hasQuery) return "";
  if (results.total === 0) return "No meals found";

  const meals = results.total === 1 ? "meal" : "meals";
  return `Found ${results.total} ${meals} (Page ${results.page} of ${results.totalPages})`;
}

export const getServerSideProps: GetServerSideProps<HomeProps> = async ({
  query,
  res,
  resolvedUrl,
}) => {
  try {
    const [categoryList, areaList] = await Promise.all([
      getCategories(),
      getAreas(),
    ]);
    // Only the names are needed; category descriptions would bloat the page data.
    const categories = categoryList.map(({ strCategory }) => ({ strCategory }));
    const areas = areaList.map(({ strArea }) => ({ strArea }));

    const mealQuery = parseMealQuery(query, {
      categories: categories.map((c) => c.strCategory),
      areas: areas.map((a) => a.strArea),
    });
    const results = await findMeals(mealQuery);

    // Send invalid or out-of-range page numbers to the page actually shown,
    // so every page of results has a single URL.
    if (query.page !== undefined && String(query.page) !== String(results.page)) {
      return {
        redirect: {
          destination: buildFilterUrl({
            searchQuery: mealQuery.search,
            categories: mealQuery.categories,
            areas: mealQuery.areas,
            page: results.page > 1 ? results.page : undefined,
          }),
          permanent: false,
        },
      };
    }

    // Lets a CDN serve repeat searches; the API cache covers the origin.
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=600",
    );

    return {
      props: {
        query: { ...mealQuery, page: results.page },
        categories,
        areas,
        results,
        currentUrl: resolvedUrl,
      },
    };
  } catch (error) {
    if (!(error instanceof MealDbError)) throw error;

    res.statusCode = 503;
    res.setHeader("Cache-Control", "no-store");

    return {
      props: {
        query: parseMealQuery(query, { categories: [], areas: [] }),
        categories: [],
        areas: [],
        results: null,
        currentUrl: resolvedUrl,
      },
    };
  }
};
