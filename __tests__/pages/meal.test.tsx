import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import type { GetServerSidePropsContext } from "next";
import MealPage, { getServerSideProps } from "@/pages/meals/[id]";
import { MealDbError, getMealById } from "@/lib/mealdb";
import type { MealDetail } from "@/lib/recipe";
import type { Meal } from "@/types/meal";

jest.mock("next/router", () => ({
  __esModule: true,
  default: { back: jest.fn(), asPath: "/", events: { on: jest.fn(), off: jest.fn() } },
}));

jest.mock("next/head", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock("@/lib/mealdb", () => ({
  ...jest.requireActual("@/lib/mealdb"),
  getMealById: jest.fn(),
}));

const apiMeal = {
  idMeal: "52805",
  strMeal: "Lamb Biryani",
  strMealThumb: "https://example.com/biryani.jpg",
  strCategory: "Lamb",
  strArea: "Indian",
  strTags: "Curry,Meat",
  strInstructions: "Grind the nuts.\r\nFry the onions.",
  strIngredient1: "Cashew nuts",
  strMeasure1: "12",
  strIngredient2: "Bay leaf",
  strMeasure2: "",
  strYoutube: "https://www.youtube.com/watch?v=0PXbbL1QdaA",
} as Meal;

function context(id: string, query: Record<string, string | string[]> = {}) {
  const res = { statusCode: 200, setHeader: jest.fn() };
  const ctx = {
    params: { id },
    query: { id, ...query },
    res,
    resolvedUrl: `/meals/${id}`,
  } as unknown as GetServerSidePropsContext<{ id: string }>;
  return { ctx, res };
}

describe("getServerSideProps", () => {
  beforeEach(() => {
    jest.mocked(getMealById).mockReset();
  });

  it("returns 404 for a non-numeric id without calling the API", async () => {
    const result = await getServerSideProps(context("abc").ctx);

    expect(result).toEqual({ notFound: true });
    expect(getMealById).not.toHaveBeenCalled();
  });

  it("returns 404 when the meal does not exist", async () => {
    jest.mocked(getMealById).mockResolvedValue(null);

    await expect(getServerSideProps(context("1").ctx)).resolves.toEqual({
      notFound: true,
    });
  });

  it("returns the meal and a back link to the same results", async () => {
    jest.mocked(getMealById).mockResolvedValue(apiMeal);
    const { ctx, res } = context("52805", {
      search: "lamb",
      area: "Indian",
      page: "2",
    });

    const result = await getServerSideProps(ctx);

    expect(result).toMatchObject({
      props: {
        meal: { id: "52805", name: "Lamb Biryani", steps: ["Grind the nuts.", "Fry the onions."] },
        backHref: "/?search=lamb&area=Indian&page=2",
      },
    });
    expect(res.setHeader).toHaveBeenCalledWith(
      "Cache-Control",
      "public, s-maxage=3600, stale-while-revalidate=86400",
    );
  });

  it("links back to the homepage when there is no list state", async () => {
    jest.mocked(getMealById).mockResolvedValue(apiMeal);

    const result = await getServerSideProps(context("52805").ctx);

    expect(result).toMatchObject({ props: { backHref: "/" } });
  });

  it("returns an error state with a 503 when the API fails", async () => {
    jest.mocked(getMealById).mockRejectedValue(new MealDbError("down"));
    const { ctx, res } = context("52805");

    const result = await getServerSideProps(ctx);

    expect(result).toMatchObject({ props: { meal: null, currentUrl: "/meals/52805" } });
    expect(res.statusCode).toBe(503);
    expect(res.setHeader).toHaveBeenCalledWith("Cache-Control", "no-store");
  });

  it("rethrows unexpected errors", async () => {
    jest.mocked(getMealById).mockRejectedValue(new TypeError("bug"));

    await expect(getServerSideProps(context("52805").ctx)).rejects.toThrow("bug");
  });
});

describe("MealPage", () => {
  const meal: MealDetail = {
    id: "52805",
    name: "Lamb Biryani",
    image: "https://example.com/biryani.jpg",
    category: "Lamb",
    area: "Indian",
    tags: ["Curry", "Meat"],
    ingredients: [
      { ingredient: "Cashew nuts", measure: "12" },
      { ingredient: "Bay leaf", measure: "" },
    ],
    steps: ["Grind the nuts.", "Fry the onions."],
    videoEmbedUrl: "https://www.youtube-nocookie.com/embed/0PXbbL1QdaA",
    videoUrl: "https://www.youtube.com/watch?v=0PXbbL1QdaA",
  };

  function renderPage(overrides: Partial<MealDetail> = {}) {
    return render(
      <MealPage
        meal={{ ...meal, ...overrides }}
        backHref="/?search=lamb&page=2"
        currentUrl="/meals/52805"
      />,
    );
  }

  it("shows the meal name, image, category, area and tags", () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "Lamb Biryani" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Lamb Biryani" })).toBeInTheDocument();
    expect(screen.getByText("Lamb").parentElement).toHaveTextContent("Category: Lamb");
    expect(screen.getByText("Indian").parentElement).toHaveTextContent("Area: Indian");

    const tags = screen.getByRole("list", { name: "Tags" });
    expect(within(tags).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "#Curry",
      "#Meat",
    ]);
  });

  it("lists ingredients with their measures", () => {
    renderPage();

    const section = screen.getByRole("heading", { name: "Ingredients" }).parentElement!;
    const items = within(section).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual(["12 Cashew nuts", " Bay leaf"]);
  });

  it("numbers the instructions as an ordered list", () => {
    renderPage();

    const section = screen.getByRole("heading", { name: "Instructions" }).parentElement!;
    const list = within(section).getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });

  it("embeds a YouTube video with a titled iframe and a link", () => {
    renderPage();

    expect(screen.getByTitle("Lamb Biryani video tutorial")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/0PXbbL1QdaA",
    );
    const link = screen.getByRole("link", { name: "Watch on YouTube (opens in a new tab)" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("links to a non-YouTube video without embedding it", () => {
    renderPage({ videoEmbedUrl: null, videoUrl: "https://www.tiktok.com/@chef/video/1" });

    expect(screen.queryByTitle("Lamb Biryani video tutorial")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Watch the video (opens in a new tab)" }),
    ).toHaveAttribute("href", "https://www.tiktok.com/@chef/video/1");
  });

  it("omits the video section when there is no video", () => {
    renderPage({ videoEmbedUrl: null, videoUrl: null });

    expect(screen.queryByRole("heading", { name: "Video Tutorial" })).not.toBeInTheDocument();
  });

  it("links back to the results the user came from", () => {
    renderPage();

    expect(screen.getByRole("link", { name: "Back to search" })).toHaveAttribute(
      "href",
      "/?search=lamb&page=2",
    );
  });

  it("sets a canonical URL without the list state", () => {
    renderPage();

    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "/meals/52805",
    );
  });

  it("shows an error with a retry link when the recipe could not be loaded", () => {
    render(<MealPage meal={null} backHref="/" currentUrl="/meals/52805" />);

    expect(screen.getByRole("alert")).toHaveTextContent("Recipe unavailable");
    expect(screen.getByRole("link", { name: "Try again" })).toHaveAttribute(
      "href",
      "/meals/52805",
    );
    expect(screen.getByRole("link", { name: "Back to search" })).toBeInTheDocument();
  });
});
