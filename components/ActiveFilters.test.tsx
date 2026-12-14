import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import ActiveFilters from "./ActiveFilters";

describe("ActiveFilters", () => {
  it("should render without crashing", () => {
    const { container } = render(
      <ActiveFilters selectedCategories={[]} selectedAreas={[]} />
    );

    expect(container).toBeInTheDocument();
  });

  it("renders nothing when no filters are active", () => {
    const { container } = render(
      <ActiveFilters selectedCategories={[]} selectedAreas={[]} searchQuery="pie" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("lists each active filter in a labelled list", () => {
    render(
      <ActiveFilters selectedCategories={["Beef"]} selectedAreas={["Italian"]} />,
    );

    const list = screen.getByRole("list", { name: "Active filters" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
  });

  it("names each remove link after its visible text", () => {
    render(
      <ActiveFilters selectedCategories={["Beef"]} selectedAreas={["Italian"]} />,
    );

    expect(
      screen.getByRole("link", { name: "Remove Category: Beef" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Remove Area: Italian" }),
    ).toBeInTheDocument();
  });

  it("removes only the clicked filter and keeps the search", () => {
    render(
      <ActiveFilters
        selectedCategories={["Beef", "Chicken"]}
        selectedAreas={["Italian"]}
        searchQuery="pie"
      />,
    );

    expect(
      screen.getByRole("link", { name: "Remove Category: Beef" }),
    ).toHaveAttribute("href", "/?search=pie&category=Chicken&area=Italian");
    expect(
      screen.getByRole("link", { name: "Remove Area: Italian" }),
    ).toHaveAttribute("href", "/?search=pie&category=Beef&category=Chicken");
  });

  it("clears all filters but keeps the search", () => {
    render(
      <ActiveFilters
        selectedCategories={["Beef"]}
        selectedAreas={["Italian"]}
        searchQuery="pie"
      />,
    );

    expect(
      screen.getByRole("link", { name: "Clear all filters" }),
    ).toHaveAttribute("href", "/?search=pie");
  });

  it("clears to the homepage when there is no search", () => {
    render(<ActiveFilters selectedCategories={["Beef"]} selectedAreas={[]} />);

    expect(
      screen.getByRole("link", { name: "Clear all filters" }),
    ).toHaveAttribute("href", "/");
  });
});
