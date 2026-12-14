import type { Ingredient, Meal } from "@/types/meal";

const INGREDIENT_SLOTS = 20;

/** Collects the numbered strIngredientN / strMeasureN fields, skipping empty slots. */
export function getIngredients(meal: Meal): Ingredient[] {
  const ingredients: Ingredient[] = [];

  for (let i = 1; i <= INGREDIENT_SLOTS; i++) {
    const ingredient = meal[`strIngredient${i}` as keyof Meal]?.trim();
    const measure = meal[`strMeasure${i}` as keyof Meal]?.trim() ?? "";

    if (ingredient) ingredients.push({ ingredient, measure });
  }

  return ingredients;
}

// Lines that are only a step label, e.g. "STEP 1", "Step 2:" or "3".
const STEP_LABEL = /^(step\s*)?\d+\s*[:.)-]?$/i;
// A step label at the start of a line, e.g. "1. Heat", "01.Put" or "Step 2: Add".
// The lookahead stops "1.5 cups of flour" from losing its "1.".
const STEP_PREFIX = /^(step\s*\d+\s*[:.)-]?|\d+[.)])\s*(?=\D)/i;

/**
 * Splits instructions into steps. The data mixes several formats, so step
 * labels are removed and the list element supplies the numbering instead.
 */
export function getInstructionSteps(meal: Meal): string[] {
  return meal.strInstructions
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !STEP_LABEL.test(line))
    .map((line) => line.replace(STEP_PREFIX, ""));
}

export function getTags(meal: Meal): string[] {
  return (meal.strTags ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);
const VIDEO_ID = /^[\w-]{11}$/;

export interface YoutubeVideo {
  embedUrl: string;
  watchUrl: string;
}

/**
 * Accepts watch, shorts and youtu.be links. Returns rebuilt URLs from the
 * validated video id rather than the raw value, so nothing unexpected from
 * the API ends up in an iframe src or href.
 */
export function getYoutubeVideo(url: string | null | undefined): YoutubeVideo | null {
  let parsed: URL;
  try {
    parsed = new URL(url ?? "");
  } catch {
    return null;
  }

  let id: string | null = null;
  if (parsed.hostname === "youtu.be") {
    id = parsed.pathname.slice(1);
  } else if (YOUTUBE_HOSTS.has(parsed.hostname)) {
    id = parsed.pathname.startsWith("/shorts/")
      ? parsed.pathname.slice("/shorts/".length)
      : parsed.searchParams.get("v");
  }

  if (!id || !VIDEO_ID.test(id)) return null;

  return {
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    watchUrl: `https://www.youtube.com/watch?v=${id}`,
  };
}

/** Returns the URL only if it is a well-formed http(s) link. */
export function getSafeUrl(url: string | null | undefined): string | null {
  try {
    const parsed = new URL(url ?? "");
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export interface MealDetail {
  id: string;
  name: string;
  image: string;
  category: string;
  area: string;
  tags: string[];
  ingredients: Ingredient[];
  steps: string[];
  /** Embeddable player, only for recognised YouTube links */
  videoEmbedUrl: string | null;
  /** Link to the video; some meals point to sites other than YouTube */
  videoUrl: string | null;
}

/** Shapes a meal for the detail page, so the page receives only what it renders. */
export function toMealDetail(meal: Meal): MealDetail {
  const youtube = getYoutubeVideo(meal.strYoutube);

  return {
    id: meal.idMeal,
    name: meal.strMeal,
    image: meal.strMealThumb,
    category: meal.strCategory,
    area: meal.strArea,
    tags: getTags(meal),
    ingredients: getIngredients(meal),
    steps: getInstructionSteps(meal),
    videoEmbedUrl: youtube?.embedUrl ?? null,
    videoUrl: youtube?.watchUrl ?? getSafeUrl(meal.strYoutube),
  };
}
