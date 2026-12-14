import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import Router from "next/router";
import BackLink from "./BackLink";
import { getPreviousPath } from "@/lib/route-history";

jest.mock("next/router", () => ({
  __esModule: true,
  default: { back: jest.fn() },
}));

jest.mock("@/lib/route-history", () => ({ getPreviousPath: jest.fn() }));

const back = jest.mocked(Router.back);
const previousPath = jest.mocked(getPreviousPath);

beforeEach(() => {
  back.mockReset();
});

function clickBack(options: MouseEventInit = {}) {
  render(<BackLink href="/?search=lamb&page=2" />);
  const link = screen.getByRole("link", { name: "Back to search" });
  const notPrevented = fireEvent.click(link, { button: 0, ...options });
  return { link, notPrevented };
}

describe("BackLink", () => {
  it("links to the results page so it works without JavaScript", () => {
    previousPath.mockReturnValue(null);
    const { link } = clickBack();

    expect(link).toHaveAttribute("href", "/?search=lamb&page=2");
  });

  it("goes back in history when the user came from the list", () => {
    previousPath.mockReturnValue("/?search=lamb&page=2");
    const { notPrevented } = clickBack();

    expect(back).toHaveBeenCalled();
    expect(notPrevented).toBe(false);
  });

  it("follows the link after a full page load", () => {
    previousPath.mockReturnValue(null);
    clickBack();

    expect(back).not.toHaveBeenCalled();
  });

  it("follows the link when the previous page was not the list", () => {
    previousPath.mockReturnValue("/meals/52772");
    clickBack();

    expect(back).not.toHaveBeenCalled();
  });

  it("leaves modified clicks alone so the link can open in a new tab", () => {
    previousPath.mockReturnValue("/");
    clickBack({ ctrlKey: true });

    expect(back).not.toHaveBeenCalled();
  });
});
