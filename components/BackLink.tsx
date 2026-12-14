import Link from "next/link";
import Router from "next/router";
import type { MouseEvent } from "react";
import { getPreviousPath } from "@/lib/route-history";

interface BackLinkProps {
  /** The results page to return to; used as-is without JavaScript */
  href: string;
}

/**
 * "Back to search" link. The href always points at the right results page.
 * With JavaScript, when the user arrived from the list, it goes back in
 * history instead so they return to where they were on that page.
 */
export default function BackLink({ href }: BackLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // Leave modified clicks alone so "open in new tab" still works.
    const isPlainClick =
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey;
    const cameFromList = getPreviousPath()?.split(/[?#]/)[0] === "/";

    if (isPlainClick && cameFromList) {
      event.preventDefault();
      Router.back();
    }
  };

  return (
    <Link
      href={href}
      onClick={handleClick}
      className="inline-flex items-center gap-1 min-h-6 text-sm text-blue-700 hover:text-blue-900 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <span aria-hidden="true">‹</span>
      Back to search
    </Link>
  );
}
