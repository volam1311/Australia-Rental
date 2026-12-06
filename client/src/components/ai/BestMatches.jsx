import { Link } from "react-router-dom";

// "Best matches" strip for the unified Ask AI search: compact cards for the listings that
// satisfy the applied filters and sit closest to the vibe (POST /ai/search `matches`).
function BestMatches({ vibe, matches, status }) {
  if (status === "index-missing") {
    return (
      <p className="text-xs text-gray-500">Vibe matching unavailable: search index not built</p>
    );
  }

  const items = Array.isArray(matches) ? matches : [];

  return (
    <div>
      <h3 className="text-sm font-medium text-gray-800">Best matches for “{vibe}”</h3>
      {status === "no-results" || items.length === 0 ? (
        <p className="mt-1 text-xs text-gray-600">
          No listings match both your filters and that vibe
        </p>
      ) : (
        <ul className="mt-2 flex gap-3 overflow-x-auto pb-1">
          {items.map((item) => {
            const rental = item.rental || {};
            return (
              <li key={item.id} className="w-56 shrink-0">
                <Link
                  to={`/rentals/${item.id}`}
                  className="block h-full rounded-md border border-gray-200 bg-white p-3 hover:border-blue-400 hover:bg-blue-50/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="line-clamp-2 text-sm font-medium text-blue-700">
                      {rental.title || `Rental ${item.id}`}
                    </span>
                    <span
                      className="shrink-0 rounded-full bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-700"
                      title="Semantic similarity to the vibe"
                    >
                      {Math.round((Number(item.score) || 0) * 100)}%
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-600">
                    {[rental.suburb, rental.state].filter(Boolean).join(", ")}
                  </p>
                  <p className="mt-1 text-xs text-gray-700">
                    {rental.rent != null ? `$${rental.rent}/wk` : ""}
                    {rental.bedrooms != null
                      ? ` · ${rental.bedrooms} bd / ${rental.bathrooms ?? 0} ba / ${rental.parkingSpaces ?? 0} car`
                      : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default BestMatches;
