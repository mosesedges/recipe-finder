import {
  getIngredients,
  getInstructionSteps,
  getTags,
  getSafeUrl,
  getYoutubeVideo,
  toMealDetail,
} from "./recipe";
import type { Meal } from "@/types/meal";

function meal(fields: Partial<Meal>): Meal {
  return fields as Meal;
}

describe("getIngredients", () => {
  it("pairs ingredients with their measures", () => {
    const result = getIngredients(
      meal({
        strIngredient1: "Cashew nuts",
        strMeasure1: "12",
        strIngredient2: " Ghee ",
        strMeasure2: " 2 tbsp ",
      }),
    );

    expect(result).toEqual([
      { ingredient: "Cashew nuts", measure: "12" },
      { ingredient: "Ghee", measure: "2 tbsp" },
    ]);
  });

  it("skips empty and null slots, including gaps in the middle", () => {
    const result = getIngredients(
      meal({
        strIngredient1: "Lamb",
        strMeasure1: "1 lb",
        strIngredient2: "",
        strMeasure2: "",
        strIngredient3: null,
        strIngredient20: "Salt",
        strMeasure20: "pinch",
      }),
    );

    expect(result.map((i) => i.ingredient)).toEqual(["Lamb", "Salt"]);
  });

  it("keeps an ingredient that has no measure", () => {
    const result = getIngredients(
      meal({ strIngredient1: "Bay leaf", strMeasure1: null }),
    );

    expect(result).toEqual([{ ingredient: "Bay leaf", measure: "" }]);
  });
});

describe("getInstructionSteps", () => {
  it("splits on line breaks and drops blank lines", () => {
    const steps = getInstructionSteps(
      meal({ strInstructions: "Wash the rice.\r\n\r\nSoak for 20 minutes.\n" }),
    );

    expect(steps).toEqual(["Wash the rice.", "Soak for 20 minutes."]);
  });

  it("removes lines that are only a step label", () => {
    const steps = getInstructionSteps(
      meal({
        strInstructions: "STEP 1\r\nHeat the oil.\r\nstep 2:\r\nAdd onions.\r\n3\r\nServe.",
      }),
    );

    expect(steps).toEqual(["Heat the oil.", "Add onions.", "Serve."]);
  });

  it("strips numbering at the start of a line", () => {
    const steps = getInstructionSteps(
      meal({
        strInstructions: "1. Heat the oil.\n2) Add onions.\nStep 3: Simmer.",
      }),
    );

    expect(steps).toEqual(["Heat the oil.", "Add onions.", "Simmer."]);
  });

  it("strips numbering that has no space after it", () => {
    const steps = getInstructionSteps(
      meal({ strInstructions: "01.Put the potatoes in a pan.\n02.Mash them." }),
    );

    expect(steps).toEqual(["Put the potatoes in a pan.", "Mash them."]);
  });

  it("does not strip numbers that are part of the sentence", () => {
    const steps = getInstructionSteps(
      meal({
        strInstructions: "2 eggs go in next.\n1.5 cups of flour.\n350°F for 30 minutes.",
      }),
    );

    expect(steps).toEqual([
      "2 eggs go in next.",
      "1.5 cups of flour.",
      "350°F for 30 minutes.",
    ]);
  });

  it("returns a single step for a one-paragraph recipe", () => {
    const steps = getInstructionSteps(
      meal({ strInstructions: "Boil the bananas. Bake for 10 minutes." }),
    );

    expect(steps).toEqual(["Boil the bananas. Bake for 10 minutes."]);
  });
});

describe("getTags", () => {
  it("splits and trims comma separated tags", () => {
    expect(getTags(meal({ strTags: "Curry, Meat,,Spicy," }))).toEqual([
      "Curry",
      "Meat",
      "Spicy",
    ]);
  });

  it("returns an empty list when there are no tags", () => {
    expect(getTags(meal({ strTags: null }))).toEqual([]);
  });
});

describe("getYoutubeVideo", () => {
  const expected = {
    embedUrl: "https://www.youtube-nocookie.com/embed/0PXbbL1QdaA",
    watchUrl: "https://www.youtube.com/watch?v=0PXbbL1QdaA",
  };

  it.each([
    "https://www.youtube.com/watch?v=0PXbbL1QdaA",
    "https://www.youtube.com/watch?v=0PXbbL1QdaA&ab_channel=D%C3%ADadeCocina",
    "https://youtube.com/watch?v=0PXbbL1QdaA",
    "https://m.youtube.com/watch?v=0PXbbL1QdaA",
    "https://youtu.be/0PXbbL1QdaA",
    "https://www.youtube.com/shorts/0PXbbL1QdaA",
  ])("recognises %s", (url) => {
    expect(getYoutubeVideo(url)).toEqual(expected);
  });

  it.each([
    "",
    null,
    undefined,
    "not a url",
    "https://example.com/watch?v=0PXbbL1QdaA",
    "https://www.youtube.com/watch?v=short",
    "https://www.bbcgoodfood.com/recipes/squid-chickpea-chorizo-salad",
    "https://www.youtube.com/watch?v=0PXbbL1QdaA%22%3E%3Cscript%3E",
    "javascript:alert(1)",
  ])("rejects %p", (url) => {
    expect(getYoutubeVideo(url)).toBeNull();
  });
});

describe("getSafeUrl", () => {
  it("keeps http and https links", () => {
    expect(getSafeUrl("https://www.bbcgoodfood.com/recipes/squid")).toBe(
      "https://www.bbcgoodfood.com/recipes/squid",
    );
    expect(getSafeUrl("http://example.com/")).toBe("http://example.com/");
  });

  it.each(["", null, "not a url", "javascript:alert(1)", "data:text/html,hi"])(
    "rejects %p",
    (url) => {
      expect(getSafeUrl(url)).toBeNull();
    },
  );
});

describe("toMealDetail", () => {
  const base = meal({
    idMeal: "52805",
    strMeal: "Lamb Biryani",
    strMealThumb: "https://example.com/biryani.jpg",
    strCategory: "Lamb",
    strArea: "Indian",
    strTags: "Curry,Meat",
    strInstructions: "STEP 1\r\nGrind the nuts.\r\nFry the onions.",
    strIngredient1: "Cashew nuts",
    strMeasure1: "12",
    strYoutube: "https://www.youtube.com/watch?v=0PXbbL1QdaA",
  });

  it("shapes a meal for the detail page", () => {
    expect(toMealDetail(base)).toEqual({
      id: "52805",
      name: "Lamb Biryani",
      image: "https://example.com/biryani.jpg",
      category: "Lamb",
      area: "Indian",
      tags: ["Curry", "Meat"],
      ingredients: [{ ingredient: "Cashew nuts", measure: "12" }],
      steps: ["Grind the nuts.", "Fry the onions."],
      videoEmbedUrl: "https://www.youtube-nocookie.com/embed/0PXbbL1QdaA",
      videoUrl: "https://www.youtube.com/watch?v=0PXbbL1QdaA",
    });
  });

  it("links to a non-YouTube video without embedding it", () => {
    const detail = toMealDetail({
      ...base,
      strYoutube: "https://www.tiktok.com/@chef/video/7280471655959383297",
    });

    expect(detail.videoEmbedUrl).toBeNull();
    expect(detail.videoUrl).toBe(
      "https://www.tiktok.com/@chef/video/7280471655959383297",
    );
  });

  it("has no video when the link is missing", () => {
    const detail = toMealDetail({ ...base, strYoutube: "" });

    expect(detail.videoEmbedUrl).toBeNull();
    expect(detail.videoUrl).toBeNull();
  });
});
