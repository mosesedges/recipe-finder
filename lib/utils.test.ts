import { buildFilterUrl, removeFromArray } from "./utils";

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

describe("removeFromArray", () => {
  it("returns a new array without the item", () => {
    const original = ["a", "b", "c"];

    expect(removeFromArray(original, "b")).toEqual(["a", "c"]);
    expect(original).toEqual(["a", "b", "c"]);
  });
});
