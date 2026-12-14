import {
  MAX_SEARCH_LENGTH,
  parseListState,
  parseMealQuery,
  parsePage,
} from "./search-params";

const known = {
  categories: ["Beef", "Chicken", "Dessert"],
  areas: ["Italian", "Mexican"],
};

describe("parseMealQuery", () => {
  it("returns defaults for an empty query", () => {
    expect(parseMealQuery({}, known)).toEqual({
      search: "",
      categories: [],
      areas: [],
      page: 1,
    });
  });

  it("reads single and repeated filter values", () => {
    const query = parseMealQuery(
      { search: "pie", category: ["Beef", "Chicken"], area: "Italian", page: "2" },
      known,
    );

    expect(query).toEqual({
      search: "pie",
      categories: ["Beef", "Chicken"],
      areas: ["Italian"],
      page: 2,
    });
  });

  it("normalises casing and drops duplicates and unknown values", () => {
    const query = parseMealQuery(
      { category: ["beef", " Beef ", "Pizza"], area: ["MEXICAN", ""] },
      known,
    );

    expect(query.categories).toEqual(["Beef"]);
    expect(query.areas).toEqual(["Mexican"]);
  });

  it("trims the search term and caps its length", () => {
    expect(parseMealQuery({ search: "  lamb  " }, known).search).toBe("lamb");
    expect(
      parseMealQuery({ search: "a".repeat(500) }, known).search,
    ).toHaveLength(MAX_SEARCH_LENGTH);
  });

  it("uses the first value when a single-value param is repeated", () => {
    expect(parseMealQuery({ search: ["lamb", "beef"] }, known).search).toBe(
      "lamb",
    );
  });
});

describe("parsePage", () => {
  it.each([
    [undefined, 1],
    ["1", 1],
    ["7", 7],
    [["3", "5"], 3],
  ])("parses %p as %p", (value, expected) => {
    expect(parsePage(value)).toBe(expected);
  });

  it.each(["0", "-2", "1.5", "abc", "2abc", ""])(
    "falls back to 1 for %p",
    (value) => {
      expect(parsePage(value)).toBe(1);
    },
  );
});

describe("parseListState", () => {
  it("reads the list state without validating filter names", () => {
    expect(
      parseListState({
        search: " lamb ",
        category: ["Lamb", "Lamb", ""],
        area: "Atlantis",
        page: "2",
      }),
    ).toEqual({
      searchQuery: "lamb",
      categories: ["Lamb"],
      areas: ["Atlantis"],
      page: 2,
    });
  });

  it("leaves page 1 and invalid pages out", () => {
    expect(parseListState({ page: "1" }).page).toBeUndefined();
    expect(parseListState({ page: "abc" }).page).toBeUndefined();
  });
});
