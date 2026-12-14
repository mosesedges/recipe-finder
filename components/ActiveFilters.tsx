import Link from "next/link";
import { buildFilterUrl, removeFromArray } from "@/lib/utils";

/**
 * Props for the ActiveFilters component
 */
interface ActiveFiltersProps {
  /** Array of currently selected category filter names */
  selectedCategories: string[];
  /** Array of currently selected area/cuisine filter names */
  selectedAreas: string[];
  /** Current search query, kept when a filter is removed */
  searchQuery?: string;
}
/**
 * ActiveFilters Component
 *
 * Displays currently active filters as dismissible badges.
 * Each badge shows the filter type (Category/Area) and value,
 * and clicking a badge removes that filter by navigating to a new URL.
 * Returns null if no filters are active.
 *
 * Features:
 * - Color-coded badges (blue for categories, green for areas)
 * - Click to remove individual filters, or clear them all
 * - The search query is preserved; the page resets to 1
 * - Plain links, so it works without JavaScript
 *
 * @example
 * ```tsx
 * <ActiveFilters
 *   selectedCategories={["Beef", "Dessert"]}
 *   selectedAreas={["Italian", "Chinese"]}
 *   searchQuery="pie"
 * />
 * ```
 */
export default function ActiveFilters({
  selectedCategories,
  selectedAreas,
  searchQuery = "",
}: ActiveFiltersProps) {
  if (selectedCategories.length === 0 && selectedAreas.length === 0) {
    return null;
  }

  return (
    <FilterBadgeGroup>
      {selectedCategories.map((category) => (
        <FilterBadge
          key={`category-${category}`}
          variant="blue"
          label="Category"
          value={category}
          removeUrl={buildFilterUrl({
            categories: removeFromArray(selectedCategories, category),
            areas: selectedAreas,
            searchQuery,
          })}
        />
      ))}
      {selectedAreas.map((area) => (
        <FilterBadge
          key={`area-${area}`}
          variant="green"
          label="Area"
          value={area}
          removeUrl={buildFilterUrl({
            categories: selectedCategories,
            areas: removeFromArray(selectedAreas, area),
            searchQuery,
          })}
        />
      ))}
      <li>
        <Link
          href={buildFilterUrl({ searchQuery })}
          scroll={false}
          className="inline-flex items-center min-h-7 px-2 text-sm text-gray-700 underline underline-offset-2 hover:text-gray-900 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Clear all filters
        </Link>
      </li>
    </FilterBadgeGroup>
  );
}

// Active filter sub-components

interface FilterBadgeGroupProps {
  children: React.ReactNode;
}

function FilterBadgeGroup({ children }: FilterBadgeGroupProps) {
  return (
    <ul aria-label="Active filters" className="mb-4 flex flex-wrap items-center gap-2">
      {children}
    </ul>
  );
}

interface FilterBadgeProps {
  variant: "blue" | "green";
  label: string;
  value: string;
  removeUrl: string;
}

function FilterBadge({ variant, label, value, removeUrl }: FilterBadgeProps) {
  const variants = {
    blue: {
      badge: "bg-blue-100 text-blue-800",
      hover: "hover:bg-blue-200",
    },
    green: {
      badge: "bg-green-100 text-green-800",
      hover: "hover:bg-green-200",
    },
  };

  // The accessible name ("Remove Category: Beef") contains the visible text,
  // so voice control users can activate it by what they see (WCAG 2.5.3).
  return (
    <li>
      <Link
        href={removeUrl}
        scroll={false}
        className={`inline-flex items-center gap-1 min-h-7 px-3 py-1 rounded-full text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${variants[variant].badge} ${variants[variant].hover}`}
      >
        <span className="sr-only">Remove </span>
        <span>
          {label}: {value}
        </span>
        <span aria-hidden="true">×</span>
      </Link>
    </li>
  );
}
