# Recipe Finder - Technical Assessment

## Objective

Create a functional recipe application that allows users to search for meals, filter results by various criteria, and view detailed recipe information including ingredients and cooking instructions. The application must work without JavaScript enabled.

> 📋 **Detailed Requirements**: See [REQUIREMENTS.md](./REQUIREMENTS.md) for complete feature specifications, API documentation, technical requirements, and evaluation criteria.

## Tech Stack

- Framework: Next.js 16.5.1 (Pages Router)
- Language: TypeScript 6
- Styling: TailwindCSS 4
- Testing: Jest + React Testing Library, Playwright + axe-core for end-to-end and accessibility
- API: TheMealDB (free, no API key required)

## Getting Started

Requires Node.js 20.9 or later (developed on Node 22).

### Installation

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

### Run Tests

```bash
npm test              # Run all unit and component tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Run tests with coverage report
npm run test:e2e      # Build the app and run Playwright against a mock API
npm run validate      # Lint, typecheck, unit tests and e2e tests in one go
```

The first time you run the e2e suite, install the browser with `npx playwright install chromium`.

Other checks: `npm run lint` and `npm run typecheck`.

### Build for Production

```bash
npm run build
npm start
```

### Configuration

| Variable | Default | Purpose |
|---|---|---|
| `MEALDB_API_URL` | `https://www.themealdb.com/api/json/v1/1` | TheMealDB base URL. The e2e suite points it at a local mock. |

---

## Implementation notes

### Requirements coverage

| Requirement | Where |
|---|---|
| 1. Search by name, server-handled, enhanced with JS | [SearchBar](components/SearchBar.tsx), [pages/index.tsx](pages/index.tsx) |
| 2. Category and area filters, multi-select, OR within / AND across | [FilterPanel](components/FilterPanel.tsx), [lib/meals.ts](lib/meals.ts) |
| 3. Responsive grid, loading and empty states | [MealGrid](components/MealGrid.tsx), [MealCard](components/MealCard.tsx), [EmptyState](components/EmptyState.tsx), [useRouteLoading](hooks/useRouteLoading.ts), [BackToTop](components/BackToTop.tsx) |
| 4. 12 per page, state kept in the URL, edge cases | [Pagination](components/Pagination.tsx), [lib/meals.ts](lib/meals.ts), redirects in [pages/index.tsx](pages/index.tsx) |
| 5. Detail page at `/meals/[id]` with back navigation | [pages/meals/[id].tsx](pages/meals/[id].tsx), [BackLink](components/BackLink.tsx), [lib/recipe.ts](lib/recipe.ts) |
| 6. Caching and invalidation | [lib/cache.ts](lib/cache.ts), [lib/mealdb.ts](lib/mealdb.ts), `Cache-Control` headers in both pages |
| 7. Network errors, invalid meal ids | [ErrorMessage](components/ErrorMessage.tsx), [404](pages/404.tsx), [500](pages/500.tsx) |
| 8. Tests for components, API service and cache | Co-located `*.test.ts(x)`, [\_\_tests\_\_/pages](__tests__/pages), [e2e](e2e) |

### Structure

```
components/   UI components (the provided ones are extended in place)
hooks/        useHydrated, useMediaQuery, useRouteLoading
lib/
  cache.ts          TTL + LRU in-memory cache
  mealdb.ts         typed TheMealDB client (timeouts, errors, caching)
  meals.ts          search/filter/pagination logic
  search-params.ts  URL query parsing and validation
  recipe.ts         ingredient, instruction and video helpers for the detail page
  form-navigation.ts, route-history.ts, utils.ts
pages/        index, meals/[id], 404, 500
__tests__/    page tests (kept out of pages/ so Next doesn't treat them as routes)
e2e/          Playwright specs and the mock TheMealDB server
```

### Data flow

The URL is the single source of truth: `/?search=lamb&category=Lamb&area=Indian&page=2`.

1. `getServerSideProps` loads the category and area lists, then normalises the query against them. Casing is fixed (`beef` becomes `Beef`), unknown values are dropped, and the page number is checked.
2. `findMeals` gets the matching meals.
   - **With a search term,** it makes one `search.php` call. Those results already include category and area, so filters are applied in memory.
   - **With filters only,** the free API accepts one value per `filter.php` call. Each selected value is fetched in parallel, unioned within its type (OR), then intersected across types (AND). The request a meal came from supplies the tag it was matched on. When only one filter type is used, the other tag (e.g. the cuisine when filtering by category) is filled in with a cached `lookup.php` call for each meal on the current page only, so it costs at most 12 requests. If a lookup fails, that card simply leaves the tag out.
3. Only the 12 meals for the current page go to the client, plus the category and area names without their long descriptions.
4. A page number that is invalid or past the end redirects (307) to the page actually shown, so each page of results has one URL.

### Caching

There are two layers.

**1. In-memory cache.** [lib/cache.ts](lib/cache.ts) holds every TheMealDB request. TTLs differ by resource:

| Resource | TTL |
|---|---|
| Category and area lists | 24 hours |
| Filter results and lookups | 1 hour |
| Searches | 10 minutes |

Search terms are lowercased before caching, so `Lamb` and `lamb` share an entry.

**2. HTTP caching for a CDN.**

| Response | Header |
|---|---|
| Results pages | `s-maxage=300, stale-while-revalidate=600` |
| Detail pages | `s-maxage=3600, stale-while-revalidate=86400` |
| Error responses | `no-store` |

**Invalidation:**
- Entries expire by TTL.
- The least recently used entry is evicted once the cache holds 500.
- Failed requests are removed straight away, so errors are retried rather than cached.
- `invalidate(key)` and `clear()` are available for explicit invalidation.

**Two behaviours worth knowing:**
- The cache stores promises rather than values, so concurrent requests for the same key share one fetch.
- If an invalidated request fails late, it does not remove the newer entry that replaced it.

**Trade-off:** the in-memory cache is per server instance. On serverless hosting each instance warms its own copy. The HTTP layer is what shares cached pages across users there. A shared store such as Redis would be the next step at scale.

### Progressive enhancement

Every feature is plain HTML first. JavaScript only makes it nicer.

| Feature | Without JavaScript | With JavaScript |
|---|---|---|
| Search | GET form to `/` | Client-side navigation, no full reload |
| Filters | Checkboxes and an **Apply filters** button | Each change applies immediately and focus stays on the checkbox |
| Clear All (filter panel) | Link to the current search with no filters | Client-side link; focus moves to the filter form as the button disappears |
| Collapsible filter groups | Native `<details>`; collapsed on small screens, lists always shown on desktop | Collapsed on small screens, open on desktop, and can be toggled at any size |
| Back to top (small screens) | In-page link to `#main-content` | Smooth scroll (instant with reduced motion), URL unchanged, focus moves to the top |
| Pagination and filter badges | Links | Client-side links |
| Loading | Browser navigation | Skeleton and `aria-busy` after 150 ms, so cached responses don't flash |
| Back to search | Link to the exact results page, rebuilt from list state carried on the detail URL | `history.back()` when the previous page was the list, restoring scroll position |

**Apply filters button.** It is hidden only once React has hydrated (`useHydrated`), not with `<noscript>`. It is therefore still there if scripts are enabled but fail to load.

**Collapsible filter groups.** Below the `lg` breakpoint the filters stack above the results, and the 195-item cuisine list pushes the meals far down the page. Each group (Category, Cuisine / Area) is now a native `<details>` with the selected count in its heading, e.g. "Cuisine / Area (2 selected)". The server cannot know the screen size, so it renders both groups closed. CSS (`::details-content`) keeps the lists visible on desktop until React hydrates and opens them, which avoids the lists flashing open and then shut on phones.

**Back to top.** On small screens a "Back to top" link follows the results and pagination. Desktop keeps the filters beside the results, so it is hidden there.

**Search keeps filters, and filters keep the search.** Each form carries the other's values as hidden inputs. Changing either resets to page 1.

### Accessibility

The target is WCAG 2.2 AA, checked by axe in the e2e suite.

**Structure:**
- A skip link to the main content, plus a "Skip to results" link past the 209 filter checkboxes.
- Landmarks for search, the filter form, the results region and pagination.
- A logical heading order and descriptive page titles.

**Forms:**
- A real label on the search input.
- Each filter group is a `fieldset` with a `legend`, inside a `<details>` whose `summary` is announced as an expandable button with its open/closed state.

**Announcements:**
- The results summary ("Found 24 meals (Page 1 of 2)") is a polite live region.
- Errors use `role="alert"`.

**Focus management:**
- After client-side navigation, focus stays in the search box or on a filter checkbox if that's where it was.
- Otherwise it moves to the results heading. This covers pagination, removing a badge, and back/forward.
- **Clear All** in the filter panel disappears once it is used, so focus moves to the filter form instead of dropping to the top of the page.
- **Back to top** moves focus to the main content as well as scrolling, so the next Tab starts from the top.

**Label in Name (2.5.3):** filter badges are announced as "Remove Category: Beef", which contains their visible text.

**Disabled Previous/Next** links are announced as unavailable (`aria-disabled`), not as plain text.

**Visual:**
- Visible focus rings that survive Windows High Contrast mode.
- Targets of at least 24×24 px (2.5.8).
- Pagination wraps on narrow screens (1.4.10 Reflow).
- Animation respects `prefers-reduced-motion`.

**Images:** card thumbnails use empty `alt`, because the meal name is already the link text. The detail image is described.

### Testing

**Unit and component tests (Jest).** 208 tests, about 97% line coverage. The uncovered code is provided boilerplate such as `pages/api/hello.ts`. They cover:
- the cache, including expiry, LRU order, shared in-flight requests and late failures
- the API client, with `fetch` mocked: URLs, odd API responses, timeouts and HTTP errors
- the OR/AND and pagination logic
- query parsing
- recipe parsing, using formats found in the real data
- every component
- both pages' `getServerSideProps` and rendering

**End-to-end tests (Playwright).** These run against a production build pointed at an offline mock of TheMealDB ([e2e/mock-api/server.mjs](e2e/mock-api/server.mjs)), so results are deterministic.
- **Two projects:** every spec runs once with JavaScript enabled and once with it disabled.
- **JS-only tests:** [enhancements.spec.ts](e2e/enhancements.spec.ts) covers client navigation, focus behaviour and scroll restoration.
- **Small screens:** [mobile.spec.ts](e2e/mobile.spec.ts) runs at a 390 × 844 viewport. It checks that the filter groups start collapsed and open on demand, and that Back to top returns to the top. It also checks that desktop shows the lists open and hides Back to top.
- **Accessibility scans:** axe checks seven pages against WCAG 2.2 AA tags. axe is a script, so it cannot run in a JS-disabled page. Instead the JavaScript project scans each page twice: hydrated, and with the app's scripts blocked, which gives the exact no-JS markup.
- **Totals:** 74 tests pass and 14 are skipped by design (the axe scans in the no-JS project).

### Assumptions and decisions

- **Empty home page.** With no search or filters, the page shows the provided `EmptyState` prompt rather than a default list, matching the reference implementation.
- **Result order.** Results keep the API's order, which matches the reference and keeps pages stable between requests.
- **Filter values.** Unknown values in the URL are ignored rather than returning no results, and casing is corrected.
- **Meal IDs.** Detail pages only call the API for numeric IDs. TheMealDB returns `{"meals": "Invalid ID"}` (a string) for malformed IDs; this and `null` are both treated as "not found" and return a 404.
- **Instructions.** The real data mixes several step formats (`STEP 1`, `1.`, `01.Put…`). Step labels are stripped and an ordered list supplies the numbering.
- **Videos.**
  - About one in six meals link to something other than YouTube (Bing, TikTok, BBC Good Food). Those get a plain "Watch the video" link.
  - Recognised YouTube links are embedded through `youtube-nocookie.com`.
  - Every video URL is rebuilt from a validated ID or restricted to http(s) before it is rendered.
- **Card URLs.** Detail URLs carry the list state (`/meals/52805?search=lamb&page=2`) for the back link, and declare `/meals/52805` as the canonical URL.
- **API failures.** These return HTTP 503 with a "Try again" link to the same URL. Unexpected errors are rethrown to Next's 500 page rather than being disguised as API errors.
- **Boilerplate.** The provided components, helpers and tests were extended in place rather than replaced.
- **Dependencies.**
  - `npm audit` reports moderate advisories in the provided, pinned dependency set. I left those versions as they were.
  - The new Playwright dependencies are pinned to releases at least two weeks old.
  - An `overrides` entry keeps a single copy of `playwright-core`.

### Possible next steps

- A CI workflow running `npm run validate` on pull requests.
- A shared cache (for example Redis) when running on several instances.

## Submission Guidelines

When you're finished:
1. Create a public GitHub repository with your solution
2. Ensure all tests pass: `npm test`
3. Ensure the build completes: `npm run build`

## Resources

- [TheMealDB API Documentation](https://www.themealdb.com/api.php)
- [Next.js Documentation](https://nextjs.org/docs)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [TailwindCSS Documentation](https://tailwindcss.com/docs)
- [Playwright](https://playwright.dev/) and [axe-core](https://github.com/dequelabs/axe-core)

## Questions?

If you have questions about requirements or run into API issues, document your assumptions and proceed accordingly.
