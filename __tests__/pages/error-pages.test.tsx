import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import NotFoundPage from "@/pages/404";
import ServerErrorPage from "@/pages/500";

jest.mock("next/head", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe.each([
  ["404", NotFoundPage, "Page not found"],
  ["500", ServerErrorPage, "Something went wrong"],
])("%s page", (_, Page, heading) => {
  it("explains the problem and links back to search", () => {
    render(<Page />);

    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
    expect(document.querySelector("title")).toHaveTextContent(`${heading} | Recipe Finder`);
    expect(screen.getByRole("link", { name: "Back to search" })).toHaveAttribute("href", "/");
  });
});
