import Router from "next/router";
import type { FormEvent } from "react";

/**
 * Client-side replacement for a native GET form submission.
 *
 * Forms keep their `method="GET"` and `action` so they work without
 * JavaScript; when JS is available this builds the same URL and navigates
 * with the Next router instead of a full page load. Empty values are left
 * out to keep the URL tidy.
 */
export function submitFormWithRouter(
  event: FormEvent<HTMLFormElement>,
  options: { scroll?: boolean } = {},
): void {
  event.preventDefault();

  const form = event.currentTarget;
  const params = new URLSearchParams();

  for (const [name, value] of new FormData(form)) {
    if (typeof value === "string" && value.trim() !== "") {
      params.append(name, value.trim());
    }
  }

  const action = form.getAttribute("action") || "/";
  const query = params.toString();

  void Router.push(query ? `${action}?${query}` : action, undefined, options);
}
