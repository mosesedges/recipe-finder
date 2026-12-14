import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useHydrated } from "@/hooks/useHydrated";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { navigateWithForm } from "@/lib/form-navigation";
import { buildFilterUrl, removeFromArray } from "@/lib/utils";
import type { Category, Area } from "@/types/meal";

/**
 * Props for the FilterPanel component
 */
interface FilterPanelProps {
  /** Array of available category options */
  categories: Pick<Category, "strCategory">[];
  /** Array of available area/cuisine options */
  areas: Area[];
  /** Currently selected category names */
  selectedCategories?: string[];
  /** Currently selected area names */
  selectedAreas?: string[];
  /** Current search query, kept when filters change */
  searchQuery?: string;
}

/**
 * FilterPanel Component
 *
 * Category and area checkboxes in a GET form. Without JavaScript the user
 * ticks options and presses "Apply filters". With JavaScript each change is
 * applied immediately via client-side navigation; the page does not scroll
 * and focus stays on the checkbox, so results update in place.
 *
 * @example
 * ```tsx
 * <FilterPanel
 *   categories={[{ strCategory: "Beef" }]}
 *   areas={[{ strArea: "Italian" }]}
 *   selectedAreas={["Italian"]}
 * />
 * ```
 */
export default function FilterPanel({
  categories,
  areas,
  selectedCategories = [],
  selectedAreas = [],
  searchQuery = "",
}: FilterPanelProps) {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isHydrated = useHydrated();
  const [checkedCategories, toggleCategory] = useSelection(selectedCategories);
  const [checkedAreas, toggleArea] = useSelection(selectedAreas);
  // Matches the page layout: below lg the filters sit above the results.
  const isDesktop = useMediaQuery("(min-width: 64rem)");

  return (
    <form
      method="GET"
      action="/"
      aria-labelledby={headingId}
      onChange={(event) =>
        navigateWithForm(event.currentTarget, { scroll: false })
      }
      className="bg-white rounded-lg shadow-md p-6"
    >
      <h2 id={headingId} ref={headingRef} tabIndex={-1} className="sr-only">
        Filters
      </h2>

      {searchQuery && <input type="hidden" name="search" value={searchQuery} />}

      <FilterGroup
        legend="Category"
        name="category"
        options={categories.map((c) => c.strCategory)}
        checked={checkedCategories}
        onToggle={toggleCategory}
        isHydrated={isHydrated}
        isDesktop={isDesktop}
      />
      <FilterGroup
        legend="Cuisine / Area"
        name="area"
        options={areas.map((a) => a.strArea)}
        checked={checkedAreas}
        onToggle={toggleArea}
        isHydrated={isHydrated}
        isDesktop={isDesktop}
      />

      {!isHydrated && (
        <button
          type="submit"
          className="mt-6 w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Apply filters
        </button>
      )}

      {(checkedCategories.length > 0 || checkedAreas.length > 0) && (
        <Link
          href={buildFilterUrl({ searchQuery })}
          scroll={false}
          // The link disappears once filters clear, so move focus to the
          // form instead of letting it fall back to the top of the page.
          onClick={() => headingRef.current?.focus()}
          className="mt-6 block w-full px-4 py-2 text-center bg-gray-200 hover:bg-gray-300 text-gray-900 font-medium rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Clear All
        </Link>
      )}
    </form>
  );
}

/**
 * Checkbox state that reflects a click straight away and resets when the
 * URL-driven selection changes (e.g. back/forward), without remounting the
 * inputs and losing keyboard focus.
 */
function useSelection(selected: string[]) {
  const [values, setValues] = useState(selected);
  const [synced, setSynced] = useState(selected);

  if (synced.join("\n") !== selected.join("\n")) {
    setSynced(selected);
    setValues(selected);
  }

  const toggle = (value: string) =>
    setValues((current) =>
      current.includes(value)
        ? removeFromArray(current, value)
        : [...current, value],
    );

  return [values, toggle] as const;
}

// Filter sub-components

interface FilterGroupProps {
  legend: string;
  name: string;
  options: string[];
  checked: string[];
  onToggle: (value: string) => void;
  isHydrated: boolean;
  isDesktop: boolean;
}

/**
 * A collapsible group of checkboxes. On small screens, where the filters sit
 * above the results, groups start collapsed so the results are not pushed far
 * down the page; on desktop they start open.
 *
 * It is a native <details>, so it opens and closes without JavaScript too.
 * The server cannot know the screen size, so it renders the group closed and
 * CSS keeps the list visible on desktop until React takes over and opens it.
 * That avoids a flash of expanded lists on phones.
 */
function FilterGroup({
  legend,
  name,
  options,
  checked,
  onToggle,
  isHydrated,
  isDesktop,
}: FilterGroupProps) {
  // null until the user opens or closes the group themselves.
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const open = isHydrated ? (userOpen ?? isDesktop) : false;

  return (
    <details
      open={open}
      onToggle={(event) => {
        const nowOpen = event.currentTarget.open;
        if (nowOpen !== open) setUserOpen(nowOpen);
      }}
      className={`group mb-6 last-of-type:mb-0 ${
        isHydrated ? "" : "lg:[&::details-content]:[content-visibility:visible]"
      }`}
    >
      <summary className="flex items-center justify-between gap-2 py-1 mb-2 font-semibold text-gray-900 cursor-pointer list-none rounded [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
        <span>
          {legend}
          {checked.length > 0 && (
            <span className="ml-2 text-sm font-normal text-gray-600">
              ({checked.length} selected)
            </span>
          )}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`size-5 shrink-0 text-gray-500 transition-transform group-open:rotate-180 motion-reduce:transition-none ${
            isHydrated ? "" : "lg:hidden"
          }`}
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </summary>
      <fieldset>
        <legend className="sr-only">{legend}</legend>
        {/* Padding keeps the checkbox edges and focus ring inside the scroll box,
            which would otherwise clip them. */}
        <div className="max-h-60 overflow-y-auto py-1 pl-1 pr-2">
          {options.map((option) => (
            <label
              key={option}
              className="flex items-center gap-2 py-1 text-gray-700 cursor-pointer"
            >
              <input
                type="checkbox"
                name={name}
                value={option}
                checked={checked.includes(option)}
                onChange={() => onToggle(option)}
                className="size-4 shrink-0 accent-blue-600"
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
    </details>
  );
}
