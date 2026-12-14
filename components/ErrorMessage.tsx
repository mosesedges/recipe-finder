import Link from "next/link";

interface ErrorMessageProps {
  title?: string;
  message: string;
  /** Where "Try again" points; usually the current URL so the request is repeated */
  retryHref?: string;
}

/**
 * Friendly message for failed requests. role="alert" makes screen readers
 * announce it when it appears after a client-side navigation.
 */
export default function ErrorMessage({
  title = "Something went wrong",
  message,
  retryHref,
}: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 p-8 text-center"
    >
      <p className="text-lg font-semibold text-red-800">{title}</p>
      <p className="mt-2 text-red-800">{message}</p>
      {retryHref && (
        <Link
          href={retryHref}
          className="mt-4 inline-block px-4 py-2 rounded-lg bg-white border border-red-300 text-red-800 font-medium hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Try again
        </Link>
      )}
    </div>
  );
}
