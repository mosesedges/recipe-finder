import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import Layout from "./Layout";

// next/head only writes to the document inside a running Next app, so
// render its children inline to assert on them.
jest.mock("next/head", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("Layout", () => {
  it("renders children inside the main landmark", () => {
    render(
      <Layout>
        <p>Page content</p>
      </Layout>,
    );

    expect(screen.getByRole("main")).toHaveTextContent("Page content");
  });

  it("starts with a skip link that targets the main content", () => {
    const { container } = render(<Layout>content</Layout>);

    const skipLink = screen.getByRole("link", { name: "Skip to main content" });
    expect(container.firstElementChild).toBe(skipLink);
    expect(skipLink).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1");
  });

  it("uses the site name as the default title", () => {
    render(<Layout>content</Layout>);

    expect(document.querySelector("title")).toHaveTextContent(/^Recipe Finder$/);
  });

  it("prefixes the page title and sets the description", () => {
    render(
      <Layout title="Lamb Biryani" description="How to make Lamb Biryani">
        content
      </Layout>,
    );

    expect(document.querySelector("title")).toHaveTextContent(
      "Lamb Biryani | Recipe Finder",
    );
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      "content",
      "How to make Lamb Biryani",
    );
  });
});
