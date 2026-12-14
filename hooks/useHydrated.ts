import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False on the server and during hydration, true once React is running in
 * the browser. Unlike <noscript>, no-JS fallbacks stay visible if scripts are
 * enabled but fail to load.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
