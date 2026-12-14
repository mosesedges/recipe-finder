import { useId, useState } from "react";
import { useHydrated } from "@/hooks/useHydrated";
import { navigateWithForm } from "@/lib/form-navigation";
import { removeFromArray } from "@/lib/utils";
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
  const isHydrated = useHydrated();
  const [checkedCategories, toggleCategory] = useSelection(selectedCategories);
  const [checkedAreas, toggleArea] = useSelection(selectedAreas);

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
      <h2 id={headingId} className="sr-only">
        Filters
      </h2>

      {searchQuery && <input type="hidden" name="search" value={searchQuery} />}

      <FilterGroup
        legend="Category"
        name="category"
        options={categories.map((c) => c.strCategory)}
        checked={checkedCategories}
        onToggle={toggleCategory}
      />
      <FilterGroup
        legend="Cuisine / Area"
        name="area"
        options={areas.map((a) => a.strArea)}
        checked={checkedAreas}
        onToggle={toggleArea}
      />

      {!isHydrated && (
        <button
          type="submit"
          className="mt-6 w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Apply filters
        </button>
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
}

function FilterGroup({ legend, name, options, checked, onToggle }: FilterGroupProps) {
  return (
    <fieldset className="mb-6 last-of-type:mb-0">
      <legend className="mb-2 font-semibold text-gray-900">{legend}</legend>
      <div className="max-h-60 overflow-y-auto pr-2">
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
              className="size-4 accent-blue-600"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
