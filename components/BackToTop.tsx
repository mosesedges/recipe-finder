/**
 * Props for the BackToTop component
 */
interface BackToTopProps {
  /** id of the element to return to; it must be focusable (tabIndex={-1}) */
  targetId?: string;
  className?: string;
}

/**
 * BackToTop Component
 *
 * A link back to the top of the page, for long result lists on small
 * screens. Without JavaScript it is a plain in-page link. With JavaScript it
 * scrolls smoothly (instantly if the user prefers reduced motion), leaves the
 * URL alone and moves keyboard focus to the target, so the next Tab starts
 * from the top of the page rather than the bottom.
 *
 * @example
 * ```tsx
 * <BackToTop targetId="main-content" className="lg:hidden" />
 * ```
 */
export default function BackToTop({
  targetId = "main-content",
  className = "",
}: BackToTopProps) {
  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(targetId);
    if (!target) return;

    event.preventDefault();
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    target.focus({ preventScroll: true });
  };

  return (
    <a
      href={`#${targetId}`}
      onClick={handleClick}
      className={`flex items-center justify-center gap-2 w-full mt-8 px-4 py-3 bg-white text-gray-900 font-medium rounded-lg shadow-md hover:bg-gray-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="size-5"
      >
        <path
          fillRule="evenodd"
          d="M10 17a.75.75 0 0 1-.75-.75V5.56l-3.72 3.72a.75.75 0 1 1-1.06-1.06l5-5a.75.75 0 0 1 1.06 0l5 5a.75.75 0 1 1-1.06 1.06l-3.72-3.72v10.69A.75.75 0 0 1 10 17Z"
          clipRule="evenodd"
        />
      </svg>
      Back to top
    </a>
  );
}
