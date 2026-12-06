import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../utils/apiFetch";

const MAX_SIMILAR = 6;

function formatRating(r) {
  if (!r?.numRatings) return "No ratings";
  return `★ ${Number(r.averageRating).toFixed(1)} (${r.numRatings})`;
}

// Compact cards for GET /rentals/:id/similar. Errors and empty results render nothing.
export default function SimilarListings({ rentalId }) {
  // Result is tagged with the id it was fetched for, so a new id reads as "loading".
  const [result, setResult] = useState({ forId: null, rows: [] });

  useEffect(() => {
    const numericId = Number(rentalId);
    const controller = new AbortController();
    let alive = true;

    async function load() {
      let rows = [];
      if (Number.isInteger(numericId) && numericId > 0) {
        try {
          const payload = await apiFetch(`/rentals/${encodeURIComponent(numericId)}/similar`, {
            signal: controller.signal,
          });
          const data = Array.isArray(payload?.data) ? payload.data : [];
          rows = data.slice(0, MAX_SIMILAR);
        } catch {
          rows = []; // quiet: similar listings are optional
        }
      }
      if (alive) setResult({ forId: rentalId, rows });
    }

    load();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [rentalId]);

  const loading = result.forId !== rentalId;
  const rows = loading ? [] : result.rows;

  if (loading) {
    return <p className="mt-8 text-sm text-gray-500">Loading similar listings...</p>;
  }

  if (rows.length === 0) return null;

  return (
    <section className="mt-8" aria-label="Similar listings">
      <h2 className="text-lg font-semibold text-gray-900">Similar listings</h2>
      <p className="mt-1 text-sm text-gray-600">
        Nearby rentals with a similar size and price.
      </p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <li key={r.id}>
            <Link
              to={`/rentals/${r.id}`}
              className="block h-full rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50/40"
            >
              <p className="line-clamp-2 text-sm font-medium text-gray-900" title={r.title}>
                {r.title}
              </p>
              <p className="mt-1 text-xs text-gray-600">
                {[r.suburb, r.state].filter(Boolean).join(", ") || "—"}
              </p>
              <p className="mt-2 text-sm font-semibold text-blue-700">
                {r.rent !== undefined && r.rent !== null ? `$${r.rent}/week` : "—"}
              </p>
              <p className="mt-2 text-xs text-gray-600">
                {r.bedrooms ?? "?"} bed · {r.bathrooms ?? "?"} bath · {r.parkingSpaces ?? "?"} parking
              </p>
              <p className="mt-1 text-xs text-gray-500">{formatRating(r)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
