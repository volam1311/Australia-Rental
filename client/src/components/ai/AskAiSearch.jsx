import { useState } from "react";
import { apiFetch } from "../../utils/apiFetch";
import { describeAiFilters } from "./aiFilters";
import { AiError, AiLoading, AiNote } from "./AiStatus";
import { useAiRequest } from "./useAiRequest";

// "Ask AI" box: natural-language query -> POST /ai/parse-search -> onApply(filters).
// Shows a dismissible chip summary of what was applied.
function AskAiSearch({ onApply }) {
  const [query, setQuery] = useState("");
  const [lastQuery, setLastQuery] = useState("");
  const [applied, setApplied] = useState(null);
  const { loading, error, run } = useAiRequest();

  async function ask(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLastQuery(trimmed);
    setApplied(null);
    const result = await run((signal) =>
      apiFetch("/ai/parse-search", { method: "POST", body: { query: trimmed }, signal })
    );
    if (!result) return;
    const filters = result.filters && typeof result.filters === "object" ? result.filters : {};
    onApply(filters);
    setApplied({ query: trimmed, chips: describeAiFilters(filters), mock: Boolean(result.mock) });
  }

  function handleSubmit(e) {
    e.preventDefault();
    ask(query);
  }

  return (
    <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block flex-1">
          <span className="text-sm font-medium text-gray-700">Ask AI</span>
          <input
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            value={query}
            maxLength={500}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Describe what you're looking for… e.g. 2 bed apartment in Brisbane under $600"
            disabled={loading}
          />
        </label>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? "Asking..." : "Ask AI"}
        </button>
      </form>

      {loading || error || applied ? (
        <div className="mt-3 space-y-2">
          {loading ? <AiLoading label="Turning your description into filters..." /> : null}
          {!loading && error ? (
            <AiError message={error} onRetry={lastQuery ? () => ask(lastQuery) : undefined} />
          ) : null}
          {!loading && !error && applied ? (
            <div className="rounded-md border border-blue-200 bg-blue-50/60 p-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-gray-800">
                  Applied filters for <span className="font-medium">"{applied.query}"</span>
                </p>
                <button
                  type="button"
                  onClick={() => setApplied(null)}
                  aria-label="Dismiss AI filter summary"
                  className="rounded px-1.5 text-gray-500 hover:bg-white hover:text-gray-800"
                >
                  ×
                </button>
              </div>
              {applied.chips.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {applied.chips.map((chip) => (
                    <li
                      key={chip}
                      className="rounded-full border border-blue-600 bg-white px-3 py-1 text-xs text-blue-700"
                    >
                      {chip}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-gray-600">
                  No specific filters recognised, so showing all rentals.
                </p>
              )}
              <div className="mt-2">
                <AiNote mock={applied.mock} />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export default AskAiSearch;
