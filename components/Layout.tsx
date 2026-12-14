import Head from "next/head";

const SITE_NAME = "Recipe Finder";

interface LayoutProps {
  /** Page-specific title; the site name is appended */
  title?: string;
  description?: string;
  children: React.ReactNode;
}

/**
 * Page shell shared by every route: document title, a skip link and the
 * <main> landmark it targets.
 */
export default function Layout({ title, description, children }: LayoutProps) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;

  return (
    <>
      <Head>
        <title>{fullTitle}</title>
        {description && <meta name="description" content={description} />}
      </Head>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-white focus:text-blue-700 focus:shadow-lg focus:outline-2 focus:outline-blue-600"
      >
        Skip to main content
      </a>

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* tabIndex lets the skip link and route changes move focus here */}
        <main
          id="main-content"
          tabIndex={-1}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 outline-none"
        >
          {children}
        </main>
      </div>
    </>
  );
}
