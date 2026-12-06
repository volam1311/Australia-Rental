import { Link, useNavigate } from "react-router-dom";
import { clearCompare, MAX_COMPARE, removeFromCompare, useCompareList } from "./compareStore";

// Shows the current compare selection (sessionStorage) with remove and "Compare (n)".
function CompareTray({ className = "" }) {
  const navigate = useNavigate();
  const list = useCompareList();
  if (list.length === 0) return null;

  const canCompare = list.length >= 2;

  return (
    <section
      className={`rounded-xl border border-blue-200 bg-blue-50/60 p-4 shadow-sm ${className}`}
      aria-label="Compare selection"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900">
            Compare list ({list.length}/{MAX_COMPARE})
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {list.map((r) => (
              <li
                key={r.id}
                className="flex max-w-xs items-center gap-1 rounded-full border border-gray-300 bg-white py-1 pl-3 pr-1 text-xs text-gray-700"
              >
                <Link to={`/rentals/${r.id}`} className="truncate hover:underline" title={r.title}>
                  {r.title}
                </Link>
                <button
                  type="button"
                  onClick={() => removeFromCompare(r.id)}
                  aria-label={`Remove ${r.title} from compare`}
                  className="rounded-full px-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          {!canCompare ? (
            <p className="mt-2 text-xs text-gray-600">
              Add at least one more listing (from its detail page) to compare.
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={!canCompare}
            onClick={() => navigate("/compare", { state: { autoRun: true } })}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            Compare ({list.length})
          </button>
        </div>
      </div>
    </section>
  );
}

export default CompareTray;
