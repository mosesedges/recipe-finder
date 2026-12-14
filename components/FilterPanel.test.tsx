import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { renderToString } from "react-dom/server";
import Router from "next/router";
import FilterPanel from "@/components/FilterPanel";

jest.mock("next/router", () => ({
  __esModule: true,
  default: { push: jest.fn() },
}));

const push = jest.mocked(Router.push);

const categories = [{ strCategory: "Beef" }, { strCategory: "Chicken" }];
const areas = [{ strArea: "Italian" }, { strArea: "Mexican" }];

beforeEach(() => {
  push.mockReset();
});

describe("FilterPanel", () => {
  it("should render without crashing", () => {
    const { container } = render(
      <FilterPanel categories={[]} areas={[]} />
    );

    expect(container).toBeInTheDocument();
  });

  it("renders a labelled filter form with a group per filter type", () => {
    render(<FilterPanel categories={categories} areas={areas} />);

    expect(screen.getByRole("form", { name: "Filters" })).toBeInTheDocument();

    const categoryGroup = screen.getByRole("group", { name: "Category" });
    expect(within(categoryGroup).getAllByRole("checkbox")).toHaveLength(2);

    const areaGroup = screen.getByRole("group", { name: "Cuisine / Area" });
    expect(
      within(areaGroup).getByRole("checkbox", { name: "Mexican" }),
    ).toHaveAttribute("name", "area");
  });

  it("checks the selected options", () => {
    render(
      <FilterPanel
        categories={categories}
        areas={areas}
        selectedCategories={["Chicken"]}
        selectedAreas={["Italian"]}
      />,
    );

    expect(screen.getByRole("checkbox", { name: "Chicken" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Italian" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Beef" })).not.toBeChecked();
  });

  it("is a GET form that keeps the search and resets the page", () => {
    render(
      <FilterPanel categories={categories} areas={areas} searchQuery="pie" />,
    );

    const form = screen.getByRole("form") as HTMLFormElement;
    const data = new FormData(form);

    expect(form).toHaveAttribute("method", "GET");
    expect(form).toHaveAttribute("action", "/");
    expect(data.get("search")).toBe("pie");
    expect(data.has("page")).toBe(false);
  });

  it("shows an apply button in the server render for no-JS users", () => {
    const html = renderToString(
      <FilterPanel categories={categories} areas={areas} />,
    );

    expect(html).toContain("Apply filters");
  });

  it("hides the apply button once JavaScript has taken over", () => {
    render(<FilterPanel categories={categories} areas={areas} />);

    expect(
      screen.queryByRole("button", { name: "Apply filters" }),
    ).not.toBeInTheDocument();
  });

  it("applies a change immediately without scrolling", async () => {
    const user = userEvent.setup();
    render(
      <FilterPanel
        categories={categories}
        areas={areas}
        selectedCategories={["Beef"]}
        searchQuery="pie"
      />,
    );

    const chicken = screen.getByRole("checkbox", { name: "Chicken" });
    await user.click(chicken);

    expect(chicken).toBeChecked();
    expect(chicken).toHaveFocus();
    expect(push).toHaveBeenCalledWith(
      "/?search=pie&category=Beef&category=Chicken",
      undefined,
      { scroll: false },
    );
  });

  it("removes an option when it is unticked", async () => {
    const user = userEvent.setup();
    render(
      <FilterPanel
        categories={categories}
        areas={areas}
        selectedCategories={["Beef"]}
        selectedAreas={["Italian"]}
      />,
    );

    await user.click(screen.getByRole("checkbox", { name: "Beef" }));

    expect(push).toHaveBeenCalledWith("/?area=Italian", undefined, {
      scroll: false,
    });
  });

  it("follows the URL when the selection changes from outside", () => {
    const { rerender } = render(
      <FilterPanel categories={categories} areas={areas} selectedAreas={["Italian"]} />,
    );

    rerender(
      <FilterPanel categories={categories} areas={areas} selectedAreas={["Mexican"]} />,
    );

    expect(screen.getByRole("checkbox", { name: "Italian" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Mexican" })).toBeChecked();
  });
});
