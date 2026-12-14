import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import ErrorMessage from "./ErrorMessage";

describe("ErrorMessage", () => {
  it("announces the message as an alert", () => {
    render(<ErrorMessage message="We couldn't load meals right now." />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Something went wrong");
    expect(alert).toHaveTextContent("We couldn't load meals right now.");
  });

  it("uses a custom title when given", () => {
    render(<ErrorMessage title="Recipe unavailable" message="Try later." />);

    expect(screen.getByRole("alert")).toHaveTextContent("Recipe unavailable");
  });

  it("links to retry the same request", () => {
    render(<ErrorMessage message="Failed." retryHref="/?search=lamb&page=2" />);

    expect(screen.getByRole("link", { name: "Try again" })).toHaveAttribute(
      "href",
      "/?search=lamb&page=2",
    );
  });

  it("omits the retry link when there is nothing to retry", () => {
    render(<ErrorMessage message="Failed." />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
