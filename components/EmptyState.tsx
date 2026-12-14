import Link from "next/link";

/**
 * Props for the EmptyState component
 */
interface EmptyStateProps {
  /** Current search query text */
  searchQuery?: string;
  /** Array of selected category names */
  selectedCategories?: string[];
  /** Array of selected area names */
  selectedAreas?: string[];
}

/**
 * EmptyState Component
 *
 * Displays an appropriate message when no meals are found. The message
 * changes based on whether filters/search are active.
 *
 * - With active filters: "No meals found" plus a link to start over
 * - Without filters: a prompt to search or filter
 *
 * No results is not an error, so both states use neutral styling.
 *
 * @example
 * ```tsx
 * // No filters active
 * <EmptyState />
 *
 * // With active search/filters
 * <EmptyState
 *   searchQuery="pasta"
 *   selectedCategories={["Dessert"]}
 *   selectedAreas={["Italian"]}
 * />
 * ```
 */
export default function EmptyState({
  searchQuery = "",
  selectedCategories = [],
  selectedAreas = [],
}: EmptyStateProps) {
  const hasActiveFilters =
    searchQuery || selectedCategories.length > 0 || selectedAreas.length > 0;

  return (
    <div className="rounded-lg p-12 text-center bg-gray-100">
      <p className="text-gray-600 text-lg">
        {hasActiveFilters
          ? "No meals found. Try adjusting your search or filters."
          : "Search for a meal or use filters to discover recipes!"}
      </p>
      {hasActiveFilters && (
        <Link
          href="/"
          className="mt-4 inline-block text-blue-700 underline underline-offset-2 hover:text-blue-900 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Clear search and filters
        </Link>
      )}
    </div>
  );
}
