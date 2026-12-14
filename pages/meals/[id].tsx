import type { GetServerSideProps } from "next";
import Head from "next/head";
import Image from "next/image";
import BackLink from "@/components/BackLink";
import ErrorMessage from "@/components/ErrorMessage";
import Layout from "@/components/Layout";
import Tag from "@/components/Tag";
import { MealDbError, getMealById } from "@/lib/mealdb";
import { toMealDetail, type MealDetail } from "@/lib/recipe";
import { parseListState } from "@/lib/search-params";
import { buildFilterUrl } from "@/lib/utils";

interface MealPageProps {
  /** null when TheMealDB could not be reached */
  meal: MealDetail | null;
  backHref: string;
  currentUrl: string;
}

export default function MealPage({ meal, backHref, currentUrl }: MealPageProps) {
  if (!meal) {
    return (
      <Layout title="Recipe unavailable">
        <div className="max-w-3xl mx-auto">
          <BackLink href={backHref} />
          <h1 className="sr-only">Recipe unavailable</h1>
          <div className="mt-4">
            <ErrorMessage
              title="Recipe unavailable"
              message="We couldn't load this recipe right now. Please check your connection and try again."
              retryHref={currentUrl}
            />
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title={meal.name}
      description={`How to make ${meal.name}: ingredients and step-by-step instructions.`}
    >
      <Head>
        {/* Detail URLs carry list state for the back link; this is the one canonical URL. */}
        <link rel="canonical" href={`/meals/${meal.id}`} />
      </Head>

      <article className="max-w-3xl mx-auto space-y-6">
        <BackLink href={backHref} />

        <Card>
          <div className="relative aspect-video bg-gray-200">
            <Image
              src={meal.image}
              alt={meal.name}
              fill
              loading="eager"
              fetchPriority="high"
              className="object-cover"
              sizes="(min-width: 768px) 768px, 100vw"
            />
          </div>
          <div className="p-6">
            <h1 className="text-3xl font-bold text-gray-900">{meal.name}</h1>
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              <Tag variant="blue">
                <span className="sr-only">Category: </span>
                {meal.category}
              </Tag>
              <Tag variant="green">
                <span className="sr-only">Area: </span>
                {meal.area}
              </Tag>
            </div>
            {meal.tags.length > 0 && (
              <ul aria-label="Tags" className="mt-3 flex flex-wrap gap-2 text-xs">
                {meal.tags.map((tag) => (
                  <li key={tag}>
                    <Tag variant="gray">#{tag}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card as="section" title="Ingredients">
          <ul className="list-disc pl-5 space-y-1 text-gray-700 marker:text-blue-600">
            {meal.ingredients.map(({ ingredient, measure }, index) => (
              <li key={index}>
                {measure && <strong className="font-semibold">{measure}</strong>}{" "}
                {ingredient}
              </li>
            ))}
          </ul>
        </Card>

        <Card as="section" title="Instructions">
          <ol className="list-decimal pl-5 space-y-3 text-gray-700 marker:font-semibold marker:text-blue-700">
            {meal.steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </Card>

        {meal.videoUrl && (
          <Card as="section" title="Video Tutorial">
            {meal.videoEmbedUrl && (
              <div className="aspect-video mb-4">
                <iframe
                  src={meal.videoEmbedUrl}
                  title={`${meal.name} video tutorial`}
                  className="w-full h-full rounded"
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            )}
            <a
              href={meal.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-700 underline underline-offset-2 hover:text-blue-900 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {meal.videoEmbedUrl ? "Watch on YouTube" : "Watch the video"}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Card>
        )}
      </article>
    </Layout>
  );
}

interface CardProps {
  as?: "div" | "section";
  title?: string;
  children: React.ReactNode;
}

function Card({ as: Element = "div", title, children }: CardProps) {
  return (
    <Element className="bg-white rounded-lg shadow-md overflow-hidden">
      {title ? (
        <div className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">{title}</h2>
          {children}
        </div>
      ) : (
        children
      )}
    </Element>
  );
}

export const getServerSideProps: GetServerSideProps<MealPageProps> = async ({
  params,
  query,
  res,
  resolvedUrl,
}) => {
  const id = String(params?.id ?? "");
  // TheMealDB ids are numeric; anything else cannot exist, so skip the request.
  if (!/^\d+$/.test(id)) return { notFound: true };

  const backHref = buildFilterUrl(parseListState(query));

  try {
    const meal = await getMealById(id);
    if (!meal) return { notFound: true };

    res.setHeader(
      "Cache-Control",
      "public, s-maxage=3600, stale-while-revalidate=86400",
    );

    return { props: { meal: toMealDetail(meal), backHref, currentUrl: resolvedUrl } };
  } catch (error) {
    if (!(error instanceof MealDbError)) throw error;

    res.statusCode = 503;
    res.setHeader("Cache-Control", "no-store");

    return { props: { meal: null, backHref, currentUrl: resolvedUrl } };
  }
};
