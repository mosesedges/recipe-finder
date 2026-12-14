import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import Router from "next/router";
import SearchBar from "@/components/SearchBar";

jest.mock("next/router", () => ({
  __esModule: true,
  default: { push: jest.fn() },
}));

const push = jest.mocked(Router.push);

beforeEach(() => {
  push.mockReset();
});

describe("SearchBar", () => {
  it("should render without crashing", () => {
    const { container } = render(<SearchBar />);

    expect(container).toBeInTheDocument();
  });

  it("renders a labelled search field inside a search landmark", () => {
    render(<SearchBar />);

    expect(screen.getByRole("search")).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: "Search meals by name" }),
    ).toHaveAttribute("name", "search");
  });

  it("submits as a GET form to the homepage so it works without JavaScript", () => {
    render(<SearchBar />);

    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("method", "GET");
    expect(form).toHaveAttribute("action", "/");
  });

  it("pre-fills the current search", () => {
    render(<SearchBar defaultValue="pasta" />);

    expect(screen.getByRole("searchbox")).toHaveValue("pasta");
  });

  it("carries active filters as hidden inputs", () => {
    render(
      <SearchBar selectedCategories={["Beef", "Pork"]} selectedAreas={["Italian"]} />,
    );

    const form = screen.getByRole("search") as HTMLFormElement;
    const data = new FormData(form);

    expect(data.getAll("category")).toEqual(["Beef", "Pork"]);
    expect(data.getAll("area")).toEqual(["Italian"]);
    expect(data.has("page")).toBe(false);
  });

  it("navigates client-side with the search and active filters", async () => {
    const user = userEvent.setup();
    render(<SearchBar selectedCategories={["Beef"]} selectedAreas={["Italian"]} />);

    await user.type(screen.getByRole("searchbox"), "  chicken pie ");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(push).toHaveBeenCalledWith(
      "/?search=chicken+pie&category=Beef&area=Italian",
      undefined,
      {},
    );
  });

  it("leaves an empty search out of the URL", async () => {
    const user = userEvent.setup();
    render(<SearchBar />);

    await user.type(screen.getByRole("searchbox"), "{Enter}");

    expect(push).toHaveBeenCalledWith("/", undefined, {});
  });

  it("follows the URL when the default value changes", () => {
    const { rerender } = render(<SearchBar defaultValue="lamb" />);

    rerender(<SearchBar defaultValue="beef" />);

    expect(screen.getByRole("searchbox")).toHaveValue("beef");
  });
});
