import { useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../utils/apiFetch";
import { AiError, AiLoading, AiNote } from "./AiStatus";
import { useAiRequest } from "./useAiRequest";

// Collapsible "vibe" search: free-text query -> POST /ai/semantic-search -> ranked
// listings (local embeddings, optional AI re-rank with a reason per match).
function VibeSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [lastQuery, setLastQuery] = useState("");
  const { data, loading, error, run } = useAiRequest();

  function search(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLastQuery(trimmed);
    run((signal) =>
      apiFetch("/ai/semantic-search", { method: "POST", body: { query: trimmed }, signal })
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    search(query);
  }

  const results = Array.isArray(data?.results) ? data.results : [];

  return (
    <section className="mt-4 rounded-xl border border-gray-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-5 py-3 text-left"
      >
        <span className="text-sm font-medium text-gray-700">Vibe search (beta)</span>
        <span className="text-xs text-gray-500">{open ? "Hide" : "Show"}</span>
      </button>

      {open ? (
        <div className="border-t border-gray-100 px-5 pb-5 pt-3">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block flex-1">
              <span className="text-sm text-gray-600">
                Describe the feel of the place you want
              </span>
              <input
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                value={query}
                maxLength={300}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. quiet place near a park with a study nook"
                disabled={loading}
              />
            </label>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? "Searching..." : "Vibe search"}
            </button>
          </form>

          <div className="mt-3 space-y-2">
            {loading ? (
              <AiLoading label="Finding matches (first search loads the model, can take ~20 s)." />
            ) : null}
            {!loading && error ? (
              <AiError message={error} onRetry={lastQuery ? () => search(lastQuery) : undefined} />
            ) : null}
            {!loading && !error && data ? (
              <>
                {results.length === 0 ? (
                  <p className="text-sm text-gray-600">No matching listings found.</p>
                ) : (
                  <ul className="divide-y divide-gray-100 rounded-md border border-gray-200">
                    {results.map((item) => (
                      <li key={item.id}>
                        <Link
                          to={`/rentals/${item.id}`}
                          className="block px-3 py-2 hover:bg-blue-50/60"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <span className="text-sm font-medium text-blue-700">
                              {item.rental?.title || `Rental ${item.id}`}
                            </span>
                            <span
                              className="shrink-0 text-xs text-gray-500"
                              title="Semantic similarity to your query"
                            >
                              {Math.round((Number(item.score) || 0) * 100)}% match
                            </span>
                          </div>
                          <p className="text-xs text-gray-600">
                            {[item.rental?.suburb, item.rental?.state].filter(Boolean).join(", ")}
                            {item.rental?.rent != null ? ` · $${item.rental.rent}/wk` : ""}
                            {item.rental?.bedrooms != null ? ` · ${item.rental.bedrooms} bed` : ""}
                          </p>
                          {item.reason ? (
                            <p className="mt-1 text-xs italic text-gray-700">{item.reason}</p>
                          ) : null}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {data.rerank === "unavailable" ? (
                  <p className="text-xs text-gray-500">
                    AI re-ranking was unavailable, so results are in similarity order.
                  </p>
                ) : null}
                <AiNote mock={Boolean(data.mock)} />
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default VibeSearch;
