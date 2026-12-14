import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import Pagination from "@/components/Pagination";

function pageLabels() {
  const nav = screen.getByRole("navigation", { name: "Pagination" });
  return within(nav)
    .getAllByRole("link")
    .map((link) => link.textContent?.trim());
}

describe("Pagination", () => {
  it("should render without crashing", () => {
    const { container } = render(<Pagination currentPage={1} totalPages={3} />);

    expect(container).toBeInTheDocument();
  });

  it("renders nothing when there is only one page", () => {
    const { container } = render(<Pagination currentPage={1} totalPages={1} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("marks the current page", () => {
    render(<Pagination currentPage={2} totalPages={3} />);

    expect(screen.getByRole("link", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Page 1" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("keeps search and filters in every link", () => {
    render(
      <Pagination
        currentPage={2}
        totalPages={3}
        searchQuery="pie"
        selectedCategories={["Beef"]}
        selectedAreas={["British"]}
      />,
    );

    expect(screen.getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "href",
      "/?search=pie&category=Beef&area=British&page=1",
    );
    expect(screen.getByRole("link", { name: "Page 3" })).toHaveAttribute(
      "href",
      "/?search=pie&category=Beef&area=British&page=3",
    );
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute(
      "href",
      "/?search=pie&category=Beef&area=British&page=3",
    );
  });

  it("disables Previous on the first page", () => {
    render(<Pagination currentPage={1} totalPages={3} />);

    const previous = screen.getByRole("link", { name: "Previous" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    expect(previous).not.toHaveAttribute("href");
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute(
      "href",
    );
  });

  it("disables Next on the last page", () => {
    render(<Pagination currentPage={3} totalPages={3} />);

    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "href",
    );
  });

  it("shows every page when there are few", () => {
    render(<Pagination currentPage={1} totalPages={5} />);

    expect(pageLabels()).toEqual(["← Previous", "1", "2", "3", "4", "5", "Next →"]);
  });

  it("collapses distant pages into ellipses", () => {
    const { container } = render(<Pagination currentPage={10} totalPages={20} />);

    expect(pageLabels()).toEqual([
      "← Previous",
      "1",
      "8",
      "9",
      "10",
      "11",
      "12",
      "20",
      "Next →",
    ]);
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThanOrEqual(2);
  });

  it("only shows a trailing ellipsis near the start", () => {
    render(<Pagination currentPage={2} totalPages={20} />);

    expect(pageLabels()).toEqual([
      "← Previous",
      "1",
      "2",
      "3",
      "4",
      "20",
      "Next →",
    ]);
  });

  it("only shows a leading ellipsis near the end", () => {
    render(<Pagination currentPage={19} totalPages={20} />);

    expect(pageLabels()).toEqual([
      "← Previous",
      "1",
      "17",
      "18",
      "19",
      "20",
      "Next →",
    ]);
  });
});
