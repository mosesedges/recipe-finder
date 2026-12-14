import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import BackToTop from "@/components/BackToTop";

describe("BackToTop", () => {
  beforeEach(() => {
    window.scrollTo = jest.fn();
  });

  it("links to the main content so it works without JavaScript", () => {
    render(<BackToTop />);

    expect(screen.getByRole("link", { name: "Back to top" })).toHaveAttribute(
      "href",
      "#main-content",
    );
  });

  it("scrolls to the top and moves focus to the target", async () => {
    const user = userEvent.setup();
    render(
      <>
        <main id="main-content" tabIndex={-1}>
          Top
        </main>
        <BackToTop />
      </>,
    );

    await user.click(screen.getByRole("link", { name: "Back to top" }));

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(screen.getByRole("main")).toHaveFocus();
    expect(window.location.hash).toBe("");
  });
});
