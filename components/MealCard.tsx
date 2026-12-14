import Link from "next/link";
import Image from "next/image";
import { buildMealUrl, type FilterUrlOptions } from "@/lib/utils";

/**
 * Props for the MealCard component
 */
interface MealCardProps {
  /** Unique meal identifier for routing to detail page */
  id: string;
  /** Display name of the meal */
  name: string;
  /** URL of the meal's thumbnail image */
  thumbnail: string;
  /** Optional category name (e.g., "Beef", "Dessert") */
  category?: string;
  /** Optional area/cuisine name (e.g., "Italian", "Chinese") */
  area?: string;
  /** Current search/filter/page state, passed on so the detail page can link back to it */
  listState?: FilterUrlOptions;
  /** Load the image immediately; use for cards visible on first paint */
  eager?: boolean;
}

/**
 * MealCard Component
 *
 * Displays a clickable card with meal information including thumbnail, name, and tags.
 * Links to the meal detail page at `/meals/[id]`.
 *
 * Features:
 * - Responsive image, lazy loaded unless `eager` is set
 * - Color-coded tags (blue for category, green for area)
 * - Hover effect with elevated shadow and a visible keyboard focus ring
 * - Truncated meal name (single line with ellipsis)
 *
 * @example
 * ```tsx
 * <MealCard
 *   id="52772"
 *   name="Teriyaki Chicken Casserole"
 *   thumbnail="https://www.themealdb.com/images/media/meals/wvpsxx1468256321.jpg"
 *   category="Chicken"
 *   area="Japanese"
 * />
 * ```
 */
export default function MealCard({
  id,
  name,
  thumbnail,
  category,
  area,
  listState,
  eager = false,
}: MealCardProps) {
  return (
    <Card href={buildMealUrl(id, listState)}>
      <CardImage src={thumbnail} eager={eager} />
      <CardContent>
        <CardTitle>{name}</CardTitle>
        <CardTags>
          {category && <Tag variant="blue">{category}</Tag>}
          {area && <Tag variant="green">{area}</Tag>}
        </CardTags>
      </CardContent>
    </Card>
  );
}

// Card sub-components

interface CardProps {
  href: string;
  children: React.ReactNode;
}

function Card({ href, children }: CardProps) {
  return (
    <Link
      href={href}
      className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 block h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      {children}
    </Link>
  );
}

interface CardImageProps {
  src: string;
  eager: boolean;
}

// The meal name is already the link text, so the image is decorative here;
// repeating the name as alt text would make screen readers read it twice.
function CardImage({ src, eager }: CardImageProps) {
  return (
    <div className="relative h-48 w-full bg-gray-200">
      <Image
        src={src}
        alt=""
        fill
        loading={eager ? "eager" : "lazy"}
        className="object-cover"
        sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw"
      />
    </div>
  );
}

interface CardContentProps {
  children: React.ReactNode;
}

function CardContent({ children }: CardContentProps) {
  return <div className="p-4">{children}</div>;
}

interface CardTitleProps {
  children: React.ReactNode;
}

function CardTitle({ children }: CardTitleProps) {
  return (
    <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-1">
      {children}
    </h3>
  );
}

interface CardTagsProps {
  children: React.ReactNode;
}

function CardTags({ children }: CardTagsProps) {
  return (
    <div className="flex flex-wrap gap-2 text-sm text-gray-600">{children}</div>
  );
}

interface TagProps {
  variant: "blue" | "green";
  children: React.ReactNode;
}

function Tag({ variant, children }: TagProps) {
  const variants = {
    blue: "bg-blue-100 text-blue-800",
    green: "bg-green-100 text-green-800",
  };

  return (
    <span className={`${variants[variant]} px-2 py-1 rounded`}>{children}</span>
  );
}
