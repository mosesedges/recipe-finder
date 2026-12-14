import Router from "next/router";

let previousPath: string | null = null;

/**
 * Remembers the path of the page the user navigated away from during this
 * visit. Lets "Back to search" use history.back(), which restores the list's
 * scroll position, only when the previous entry really is the list.
 * Returns a cleanup function.
 */
export function trackPreviousPath(): () => void {
  let currentPath = Router.asPath;

  const handleComplete = (url: string) => {
    previousPath = currentPath;
    currentPath = url;
  };

  Router.events.on("routeChangeComplete", handleComplete);
  return () => Router.events.off("routeChangeComplete", handleComplete);
}

/** The previous path within this visit, or null after a full page load. */
export function getPreviousPath(): string | null {
  return previousPath;
}
