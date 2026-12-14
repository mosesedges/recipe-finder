import { buildFilterUrl, buildMealUrl, removeFromArray } from "./utils";

describe("buildFilterUrl", () => {
  it("builds a URL with search, repeated filters and page", () => {
    expect(
      buildFilterUrl({
        searchQuery: "chicken pie",
        categories: ["Beef", "Chicken"],
        areas: ["Italian"],
        page: 2,
      }),
    ).toBe("/?search=chicken+pie&category=Beef&category=Chicken&area=Italian&page=2");
  });

  it("encodes special characters", () => {
    expect(buildFilterUrl({ searchQuery: "mac & cheese" })).toBe(
      "/?search=mac+%26+cheese",
    );
  });

  it("returns the homepage when there is nothing to keep", () => {
    expect(buildFilterUrl({})).toBe("/");
    expect(buildFilterUrl({ searchQuery: "", categories: [] })).toBe("/");
  });
});

describe("buildMealUrl", () => {
  it("links to the meal on its own", () => {
    expect(buildMealUrl("52805")).toBe("/meals/52805");
  });

  it("appends the list state as a query string", () => {
    expect(
      buildMealUrl("52805", { searchQuery: "lamb", categories: ["Lamb"], page: 2 }),
    ).toBe("/meals/52805?search=lamb&category=Lamb&page=2");
  });
});

describe("removeFromArray", () => {
  it("returns a new array without the item", () => {
    const original = ["a", "b", "c"];

    expect(removeFromArray(original, "b")).toEqual(["a", "c"]);
    expect(original).toEqual(["a", "b", "c"]);
  });
});
