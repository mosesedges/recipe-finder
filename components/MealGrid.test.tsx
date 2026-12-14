import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import MealGrid, { MealGridSkeleton } from "@/components/MealGrid";
import type { MealListItem } from "@/lib/meals";

function meal(id: string, overrides: Partial<MealListItem> = {}): MealListItem {
  return {
    id,
    name: `Meal ${id}`,
    thumbnail: `https://example.com/${id}.jpg`,
    category: null,
    area: null,
    ...overrides,
  };
}

describe("MealGrid", () => {
  it("renders the meals as a list of cards", () => {
    render(<MealGrid meals={[meal("1"), meal("2")]} />);

    const items = within(screen.getByRole("list", { name: "Meals" })).getAllByRole(
      "listitem",
    );
    expect(items).toHaveLength(2);
    expect(screen.getByRole("link", { name: /Meal 2/ })).toHaveAttribute(
      "href",
      "/meals/2",
    );
  });

  it("passes the list state to every card", () => {
    render(
      <MealGrid
        meals={[meal("1"), meal("2")]}
        listState={{ categories: ["Beef"], page: 3 }}
      />,
    );

    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(/\?category=Beef&page=3$/);
    }
  });

  it("only shows tags the meal has", () => {
    render(<MealGrid meals={[meal("1", { category: "Beef" })]} />);

    expect(screen.getByText("Beef")).toBeInTheDocument();
    expect(screen.getByRole("link").textContent).toBe("Meal 1Beef");
  });

  it("loads the first row of images eagerly and the rest lazily", () => {
    const meals = ["1", "2", "3", "4", "5"].map((id) => meal(id));
    const { container } = render(<MealGrid meals={meals} />);

    const loading = [...container.querySelectorAll("img")].map((img) =>
      img.getAttribute("loading"),
    );
    expect(loading).toEqual(["eager", "eager", "eager", "lazy", "lazy"]);
  });
});

describe("MealGridSkeleton", () => {
  it("renders placeholder cards hidden from assistive technology", () => {
    const { container } = render(<MealGridSkeleton count={4} />);

    const skeleton = container.firstElementChild;
    expect(skeleton).toHaveAttribute("aria-hidden", "true");
    expect(skeleton?.children).toHaveLength(4);
  });
});
