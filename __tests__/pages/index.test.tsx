import { act, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import type { GetServerSidePropsContext } from "next";
import Router from "next/router";
import Home, { getServerSideProps } from "@/pages/index";
import {
  MealDbError,
  filterByCategory,
  getAreas,
  getCategories,
  searchMeals,
} from "@/lib/mealdb";
import type { MealResults } from "@/lib/meals";
import type { Category, Meal } from "@/types/meal";

jest.mock("next/router", () => {
  const handlers: Record<string, ((...args: unknown[]) => void)[]> = {};
  return {
    __esModule: true,
    default: {
      asPath: "/",
      push: jest.fn(),
      events: {
        on: (event: string, fn: () => void) => {
          (handlers[event] ??= []).push(fn);
        },
        off: (event: string, fn: () => void) => {
          handlers[event] = (handlers[event] ?? []).filter((h) => h !== fn);
        },
        emit: (event: string, ...args: unknown[]) => {
          (handlers[event] ?? []).forEach((fn) => fn(...args));
        },
      },
    },
  };
});

jest.mock("next/head", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock("@/lib/mealdb", () => ({
  ...jest.requireActual("@/lib/mealdb"),
  getCategories: jest.fn(),
  getAreas: jest.fn(),
  searchMeals: jest.fn(),
  filterByCategory: jest.fn(),
  filterByArea: jest.fn(),
}));

type TestEmitter = { emit: (event: string, ...args: unknown[]) => void };

const emit = (event: string, ...args: unknown[]) =>
  act(() => (Router.events as unknown as TestEmitter).emit(event, ...args));

function meal(id: number): Meal {
  return {
    idMeal: String(id),
    strMeal: `Lamb dish ${id}`,
    strMealThumb: `https://example.com/${id}.jpg`,
    strCategory: "Lamb",
    strArea: id % 2 ? "Indian" : "Moroccan",
  } as Meal;
}

function context(query: Record<string, string | string[]> = {}) {
  const res = { statusCode: 200, setHeader: jest.fn() };
  const ctx = {
    query,
    res,
    resolvedUrl: `/?${new URLSearchParams(query as Record<string, string>)}`,
  } as unknown as GetServerSidePropsContext;
  return { ctx, res };
}

async function propsFor(query: Record<string, string | string[]> = {}) {
  const result = await getServerSideProps(context(query).ctx);
  if (!("props" in result)) throw new Error("expected props");
  return result.props as Awaited<React.ComponentProps<typeof Home>>;
}

beforeEach(() => {
  jest.mocked(getCategories).mockResolvedValue([
    { strCategory: "Beef", strCategoryDescription: "Long text" },
    { strCategory: "Lamb", strCategoryDescription: "Long text" },
  ] as Category[]);
  jest.mocked(getAreas).mockResolvedValue([
    { strArea: "Indian", strCountry: "India" },
    { strArea: "Moroccan", strCountry: "Morocco" },
  ] as never);
  jest.mocked(searchMeals).mockResolvedValue(
    Array.from({ length: 24 }, (_, i) => meal(i + 1)),
  );
  jest.mocked(filterByCategory).mockResolvedValue([meal(1), meal(2)]);
});

describe("getServerSideProps", () => {
  it("returns option names only, without descriptions", async () => {
    const props = await propsFor();

    expect(props.categories).toEqual([{ strCategory: "Beef" }, { strCategory: "Lamb" }]);
    expect(props.areas).toEqual([{ strArea: "Indian" }, { strArea: "Moroccan" }]);
  });

  it("returns one page of results for a search", async () => {
    const props = await propsFor({ search: "lamb", page: "2" });

    expect(props.results).toMatchObject({ total: 24, page: 2, totalPages: 2 });
    expect(props.results?.meals).toHaveLength(12);
    expect(props.query).toMatchObject({ search: "lamb", page: 2 });
  });

  it("normalises filter values against the known options", async () => {
    const props = await propsFor({ category: ["lamb", "Pizza"] });

    expect(props.query.categories).toEqual(["Lamb"]);
    expect(filterByCategory).toHaveBeenCalledWith("Lamb");
  });

  it("sets a CDN cache header on success", async () => {
    const { ctx, res } = context({ search: "lamb" });
    await getServerSideProps(ctx);

    expect(res.setHeader).toHaveBeenCalledWith(
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=600",
    );
  });

  it.each([
    [{ search: "lamb", page: "abc" }, "/?search=lamb"],
    [{ search: "lamb", page: "0" }, "/?search=lamb"],
    [{ search: "lamb", page: "99" }, "/?search=lamb&page=2"],
  ])("redirects %p to %s", async (query, destination) => {
    const result = await getServerSideProps(context(query).ctx);

    expect(result).toEqual({ redirect: { destination, permanent: false } });
  });

  it("does not redirect a valid page", async () => {
    const result = await getServerSideProps(
      context({ search: "lamb", page: "2" }).ctx,
    );

    expect(result).toHaveProperty("props");
  });

  it("returns an error state with a 503 when the API fails", async () => {
    jest.mocked(searchMeals).mockRejectedValue(new MealDbError("down"));
    const { ctx, res } = context({ search: "lamb" });

    const result = await getServerSideProps(ctx);

    expect(result).toMatchObject({
      props: { results: null, currentUrl: "/?search=lamb" },
    });
    expect(res.statusCode).toBe(503);
    expect(res.setHeader).toHaveBeenCalledWith("Cache-Control", "no-store");
  });

  it("rethrows unexpected errors", async () => {
    jest.mocked(searchMeals).mockRejectedValue(new TypeError("bug"));

    await expect(
      getServerSideProps(context({ search: "lamb" }).ctx),
    ).rejects.toThrow("bug");
  });
});

describe("Home page", () => {
  const results = (overrides: Partial<MealResults> = {}): MealResults => ({
    meals: Array.from({ length: 12 }, (_, i) => ({
      id: String(i + 1),
      name: `Lamb dish ${i + 1}`,
      thumbnail: `https://example.com/${i + 1}.jpg`,
      category: "Lamb",
      area: "Indian",
    })),
    total: 24,
    page: 1,
    totalPages: 2,
    ...overrides,
  });

  const baseProps = {
    query: { search: "", categories: [], areas: [], page: 1 },
    categories: [{ strCategory: "Lamb" }],
    areas: [{ strArea: "Indian" }],
    currentUrl: "/",
  };

  it("prompts for a search when nothing is selected", () => {
    render(
      <Home {...baseProps} results={results({ meals: [], total: 0, totalPages: 1 })} />,
    );

    expect(
      screen.getByText("Search for a meal or use filters to discover recipes!"),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("shows results with a summary and pagination", () => {
    render(
      <Home
        {...baseProps}
        query={{ ...baseProps.query, search: "lamb" }}
        currentUrl="/?search=lamb"
        results={results()}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Found 24 meals (Page 1 of 2)",
    );
    const section = screen.getByRole("region", { name: "Results" });
    expect(within(section).getAllByRole("listitem")).toHaveLength(12);
    expect(
      screen.getByRole("navigation", { name: "Pagination" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("searchbox")).toHaveValue("lamb");
  });

  it("links cards back to the current page of results", () => {
    render(
      <Home
        {...baseProps}
        query={{ ...baseProps.query, search: "lamb", page: 2 }}
        results={results({ page: 2 })}
      />,
    );

    const section = screen.getByRole("region", { name: "Results" });
    const [firstCard] = within(section).getAllByRole("listitem");

    expect(within(firstCard).getByRole("link")).toHaveAttribute(
      "href",
      "/meals/1?search=lamb&page=2",
    );
  });

  it("reports when a search has no matches", () => {
    render(
      <Home
        {...baseProps}
        query={{ ...baseProps.query, search: "zzz" }}
        results={results({ meals: [], total: 0, totalPages: 1 })}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("No meals found");
    expect(
      screen.getByText("No meals found. Try adjusting your search or filters."),
    ).toBeInTheDocument();
  });

  it("shows an error with a retry link when the API failed", () => {
    render(<Home {...baseProps} currentUrl="/?search=lamb" results={null} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "We couldn't load recipes right now.",
    );
    expect(screen.getByRole("link", { name: "Try again" })).toHaveAttribute(
      "href",
      "/?search=lamb",
    );
  });

  it("offers a skip link past the filters", () => {
    render(<Home {...baseProps} results={results()} />);

    expect(screen.getByRole("link", { name: "Skip to results" })).toHaveAttribute(
      "href",
      "#results-heading",
    );
  });

  describe("client-side navigation", () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it("shows a loading state for slow results on the same page", () => {
      render(
        <Home
          {...baseProps}
          query={{ ...baseProps.query, search: "lamb" }}
          results={results()}
        />,
      );
      const section = screen.getByRole("region", { name: "Results" });

      emit("routeChangeStart", "/?search=beef");
      expect(section).toHaveAttribute("aria-busy", "false");

      act(() => jest.advanceTimersByTime(150));
      expect(section).toHaveAttribute("aria-busy", "true");
      expect(screen.getByRole("status")).toHaveTextContent("Loading meals…");

      emit("routeChangeComplete", "/?search=beef");
      expect(section).toHaveAttribute("aria-busy", "false");
    });

    it("ignores navigation to another page", () => {
      render(<Home {...baseProps} results={results()} />);

      emit("routeChangeStart", "/meals/52805");
      act(() => jest.advanceTimersByTime(500));

      expect(screen.getByRole("region", { name: "Results" })).toHaveAttribute(
        "aria-busy",
        "false",
      );
    });

    it("moves focus to the results when focus was not in a form", () => {
      render(<Home {...baseProps} results={results()} />);
      screen.getByRole("link", { name: "Page 2" }).focus();

      emit("routeChangeComplete", "/?page=2");

      expect(screen.getByRole("heading", { name: "Results" })).toHaveFocus();
    });

    it("keeps focus on a filter checkbox", () => {
      render(<Home {...baseProps} results={results()} />);
      const checkbox = screen.getByRole("checkbox", { name: "Lamb" });
      checkbox.focus();

      emit("routeChangeComplete", "/?category=Lamb");

      expect(checkbox).toHaveFocus();
    });
  });
});
