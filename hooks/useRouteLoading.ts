import Router from "next/router";
import { useEffect, useState } from "react";

const pathOf = (url: string) => url.split(/[?#]/)[0];

/**
 * True while a client-side navigation to the current path is in flight
 * (a new search, filter or page). Navigating to another page does not
 * count. Waits briefly before reporting so that cached responses, which
 * resolve almost instantly, don't flash a loading state.
 */
export function useRouteLoading(delayMs = 150): boolean {
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const handleStart = (url: string) => {
      if (pathOf(url) !== pathOf(Router.asPath)) return;
      clearTimeout(timer);
      timer = setTimeout(() => setIsLoading(true), delayMs);
    };

    const handleDone = () => {
      clearTimeout(timer);
      setIsLoading(false);
    };

    Router.events.on("routeChangeStart", handleStart);
    Router.events.on("routeChangeComplete", handleDone);
    Router.events.on("routeChangeError", handleDone);

    return () => {
      clearTimeout(timer);
      Router.events.off("routeChangeStart", handleStart);
      Router.events.off("routeChangeComplete", handleDone);
      Router.events.off("routeChangeError", handleDone);
    };
  }, [delayMs]);

  return isLoading;
}
