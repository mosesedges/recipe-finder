// Minimal stand-in for TheMealDB so e2e runs are deterministic and offline.
// Implements only the endpoints and response shapes the app uses.
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_API_PORT ?? 4010);
const BASE_PATH = "/api/json/v1/1";
const THUMB = "https://www.themealdb.com/images/media/meals/xrttsx1487339558.jpg";

// Searching for this term, or looking up this id, simulates an API failure.
const FAILING_SEARCH = "servererror";
const FAILING_ID = "500500";

// [id, name, category, area, video]
const TABLE = [
  ["1001", "Lamb Biryani", "Lamb", "Indian", "https://www.youtube.com/watch?v=r7SYVSG5nxo"],
  ["1002", "Lamb Rogan Josh", "Lamb", "Indian", ""],
  ["1003", "Lamb Tagine", "Lamb", "Moroccan", "https://www.bbcgoodfood.com/videos/lamb-tagine"],
  ["1004", "Lamb and Potato Pie", "Lamb", "British", ""],
  ["1005", "Lamb Hotpot", "Lamb", "British", ""],
  ["1006", "Lamb Korma", "Lamb", "Indian", ""],
  ["1007", "Lamb Ragu", "Lamb", "Italian", ""],
  ["1008", "Lamb Shank Stew", "Lamb", "British", ""],
  ["1009", "Lamb Kebabs", "Lamb", "Moroccan", ""],
  ["1010", "Lamb Saag", "Lamb", "Indian", ""],
  ["1011", "Lamb Meatballs", "Lamb", "Italian", ""],
  ["1012", "Lamb Barbacoa", "Lamb", "Mexican", ""],
  ["1013", "Lamb Cutlets", "Lamb", "British", ""],
  ["1014", "Lamb Harira", "Lamb", "Moroccan", ""],
  ["1101", "Beef Wellington", "Beef", "British", ""],
  ["1102", "Beef Lasagne", "Beef", "Italian", ""],
  ["1103", "Beef Tacos", "Beef", "Mexican", ""],
  ["1104", "Beef Madras", "Beef", "Indian", ""],
  ["1105", "Beef Bolognese", "Beef", "Italian", ""],
  ["1201", "Chicken Parmigiana", "Chicken", "Italian", ""],
  ["1202", "Chicken Enchiladas", "Chicken", "Mexican", ""],
  ["1203", "Chicken Tikka Masala", "Chicken", "Indian", ""],
  ["1204", "Chicken Pie", "Chicken", "British", ""],
  ["1205", "Chicken Cacciatore", "Chicken", "Italian", ""],
  ["1301", "Tiramisu", "Dessert", "Italian", ""],
  ["1302", "Sticky Toffee Pudding", "Dessert", "British", ""],
  ["1303", "Churros", "Dessert", "Mexican", ""],
];

const MEALS = TABLE.map(([idMeal, strMeal, strCategory, strArea, strYoutube]) => ({
  idMeal,
  strMeal,
  strCategory,
  strArea,
  strMealThumb: THUMB,
  strTags: idMeal === "1001" ? "Curry,Meat" : null,
  strYoutube,
  strInstructions: `STEP 1\r\nPrepare the ingredients for ${strMeal}.\r\nSTEP 2\r\nCook until done and serve.`,
  strIngredient1: "Onion",
  strMeasure1: "1 large",
  strIngredient2: "Salt",
  strMeasure2: "Pinch",
  strIngredient3: "",
  strMeasure3: "",
}));

const CATEGORIES = [...new Set(MEALS.map((m) => m.strCategory))];
const AREAS = [...new Set(MEALS.map((m) => m.strArea))];

const summary = ({ idMeal, strMeal, strMealThumb }) => ({ idMeal, strMeal, strMealThumb });
const orNull = (list) => (list.length > 0 ? list : null);

function route(endpoint, params) {
  switch (endpoint) {
    case "categories.php":
      return {
        categories: CATEGORIES.map((strCategory, i) => ({
          idCategory: String(i + 1),
          strCategory,
          strCategoryThumb: THUMB,
          strCategoryDescription: `${strCategory} dishes.`,
        })),
      };
    case "list.php":
      return { meals: AREAS.map((strArea) => ({ strArea })) };
    case "filter.php": {
      const [field, value] = params.has("c")
        ? ["strCategory", params.get("c")]
        : ["strArea", params.get("a")];
      return { meals: orNull(MEALS.filter((m) => m[field] === value).map(summary)) };
    }
    case "search.php": {
      const term = (params.get("s") ?? "").toLowerCase();
      if (term === FAILING_SEARCH) return null;
      return { meals: orNull(MEALS.filter((m) => m.strMeal.toLowerCase().includes(term))) };
    }
    case "lookup.php": {
      const id = params.get("i") ?? "";
      if (id === FAILING_ID) return null;
      if (!/^\d+$/.test(id)) return { meals: "Invalid ID" };
      return { meals: orNull(MEALS.filter((m) => m.idMeal === id)) };
    }
    default:
      return undefined;
  }
}

createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  const endpoint = url.pathname.startsWith(`${BASE_PATH}/`)
    ? url.pathname.slice(BASE_PATH.length + 1)
    : "";
  const body = route(endpoint, url.searchParams);

  if (body === undefined) {
    res.writeHead(404).end();
  } else if (body === null) {
    res.writeHead(500).end("Internal Server Error");
  } else {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  }
}).listen(PORT, () => {
  console.log(`Mock TheMealDB listening on http://localhost:${PORT}${BASE_PATH}`);
});
