import Link from "next/link";
import Layout from "@/components/Layout";

export default function NotFoundPage() {
  return (
    <Layout title="Page not found">
      <div className="max-w-xl mx-auto py-16 text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Page not found
        </h1>
        <p className="mt-4 text-gray-600 dark:text-gray-400">
          We couldn&apos;t find that recipe. It may have been removed, or the link
          may be wrong.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Back to search
        </Link>
      </div>
    </Layout>
  );
}
