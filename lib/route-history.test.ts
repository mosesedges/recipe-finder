import Router from "next/router";
import { getPreviousPath, trackPreviousPath } from "./route-history";

jest.mock("next/router", () => {
  const handlers = new Set<(url: string) => void>();
  return {
    __esModule: true,
    default: {
      asPath: "/?search=lamb",
      events: {
        on: (_: string, fn: (url: string) => void) => handlers.add(fn),
        off: (_: string, fn: (url: string) => void) => handlers.delete(fn),
        emit: (_: string, url: string) => handlers.forEach((fn) => fn(url)),
      },
    },
  };
});

const complete = (url: string) =>
  (Router.events as unknown as { emit: (e: string, url: string) => void }).emit(
    "routeChangeComplete",
    url,
  );

describe("route history", () => {
  it("has no previous path after a full page load", () => {
    expect(getPreviousPath()).toBeNull();
  });

  it("records the page the user navigated away from", () => {
    const stop = trackPreviousPath();

    complete("/meals/52805?search=lamb");
    expect(getPreviousPath()).toBe("/?search=lamb");

    complete("/?search=lamb");
    expect(getPreviousPath()).toBe("/meals/52805?search=lamb");

    stop();
    complete("/meals/1");
    expect(getPreviousPath()).toBe("/meals/52805?search=lamb");
  });
});
