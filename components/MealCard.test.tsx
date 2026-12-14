import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import MealCard from "@/components/MealCard";

describe("MealCard", () => {
  it("should render without crashing", () => {
    const { container } = render(
      <MealCard
        id="1"
        name="Test Meal"
        thumbnail="https://example.com/image.jpg"
      />
    );

    expect(container).toBeInTheDocument();
  });

  it("links to the meal detail page, named by the meal", () => {
    render(
      <MealCard id="52805" name="Lamb Biryani" thumbnail="https://example.com/a.jpg" />,
    );

    const link = screen.getByRole("link", { name: /Lamb Biryani/ });
    expect(link).toHaveAttribute("href", "/meals/52805");
    expect(
      screen.getByRole("heading", { level: 3, name: "Lamb Biryani" }),
    ).toBeInTheDocument();
  });

  it("carries the list state into the link", () => {
    render(
      <MealCard
        id="52805"
        name="Lamb Biryani"
        thumbnail="https://example.com/a.jpg"
        listState={{ searchQuery: "lamb", areas: ["Indian"], page: 2 }}
      />,
    );

    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "/meals/52805?search=lamb&area=Indian&page=2",
    );
  });

  it("treats the thumbnail as decorative", () => {
    const { container } = render(
      <MealCard id="1" name="Lamb Biryani" thumbnail="https://example.com/a.jpg" />,
    );

    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("shows category and area tags when provided", () => {
    render(
      <MealCard
        id="1"
        name="Lamb Biryani"
        thumbnail="https://example.com/a.jpg"
        category="Lamb"
        area="Indian"
      />,
    );

    expect(screen.getByRole("link")).toHaveTextContent("Lamb Biryani");
    expect(screen.getByText("Lamb")).toBeInTheDocument();
    expect(screen.getByText("Indian")).toBeInTheDocument();
  });

  it("lazy loads the image unless marked eager", () => {
    const { container, rerender } = render(
      <MealCard id="1" name="Meal" thumbnail="https://example.com/a.jpg" />,
    );
    expect(container.querySelector("img")).toHaveAttribute("loading", "lazy");

    rerender(
      <MealCard id="1" name="Meal" thumbnail="https://example.com/a.jpg" eager />,
    );
    expect(container.querySelector("img")).toHaveAttribute("loading", "eager");
  });
});
