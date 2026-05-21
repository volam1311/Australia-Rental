import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold text-gray-900">Page not found</h1>
      <p className="mt-2 text-sm text-gray-600">
        The page you entered doesn&apos;t exist. Check the URL or go back to a known page.
      </p>
      <div className="mt-4 flex flex-wrap gap-4 text-sm">
        <Link className="text-blue-600 hover:underline" to="/search-rentals">
          Go to rental search
        </Link>
        <Link className="text-blue-600 hover:underline" to="/">
          Go home
        </Link>
      </div>
    </main>
  );
}
