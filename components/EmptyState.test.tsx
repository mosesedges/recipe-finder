import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import EmptyState from "./EmptyState";

describe("EmptyState", () => {
  it("should render without crashing", () => {
    const { container } = render(<EmptyState />);

    expect(container).toBeInTheDocument();
  });

  it("prompts the user to search when nothing is active", () => {
    render(<EmptyState />);

    expect(
      screen.getByText("Search for a meal or use filters to discover recipes!"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it.each([
    ["a search", { searchQuery: "zzz" }],
    ["a category", { selectedCategories: ["Beef"] }],
    ["an area", { selectedAreas: ["Italian"] }],
  ])("reports no results and offers a reset with %s", (_, props) => {
    render(<EmptyState {...props} />);

    expect(
      screen.getByText("No meals found. Try adjusting your search or filters."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Clear search and filters" }),
    ).toHaveAttribute("href", "/");
  });
});
