import MealCard from "@/components/MealCard";
import type { MealListItem } from "@/lib/meals";
import type { FilterUrlOptions } from "@/lib/utils";

// Roughly the first row at desktop width; these load straight away to help
// Largest Contentful Paint, the rest are lazy loaded.
const EAGER_IMAGES = 3;

interface MealGridProps {
  meals: MealListItem[];
  listState?: FilterUrlOptions;
}

export default function MealGrid({ meals, listState }: MealGridProps) {
  return (
    <ul aria-label="Meals" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {meals.map((meal, index) => (
        <li key={meal.id}>
          <MealCard
            id={meal.id}
            name={meal.name}
            thumbnail={meal.thumbnail}
            category={meal.category ?? undefined}
            area={meal.area ?? undefined}
            listState={listState}
            eager={index < EAGER_IMAGES}
          />
        </li>
      ))}
    </ul>
  );
}

/** Placeholder cards shown while a client-side navigation loads new results. */
export function MealGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="bg-white rounded-lg shadow-md overflow-hidden animate-pulse motion-reduce:animate-none"
        >
          <div className="h-48 bg-gray-200" />
          <div className="p-4 space-y-3">
            <div className="h-5 w-3/4 rounded bg-gray-200" />
            <div className="h-5 w-1/3 rounded bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
