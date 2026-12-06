import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiFetch } from "../utils/apiFetch";
import CompareTray from "../components/ai/CompareTray";
import { AiError, AiLoading, AiNote } from "../components/ai/AiStatus";
import { useCompareList } from "../components/ai/compareStore";
import { useAiRequest } from "../components/ai/useAiRequest";

// /compare: AI side-by-side comparison of the 2-3 listings in the compare selection.
// The AI call only runs when the user clicked "Compare (n)" (router state autoRun) or
// presses the button here, so a plain reload does not spend an AI request.
export default function CompareRentals() {
  const list = useCompareList();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, loading, error, run } = useAiRequest();

  const ids = list.map((r) => r.id);
  const idsKey = ids.join(",");
  const canCompare = ids.length >= 2;
  const autoRun = Boolean(location.state?.autoRun);

  function compare() {
    if (ids.length < 2) return;
    const requestedKey = idsKey;
    run(async (signal) => {
      const result = await apiFetch("/ai/compare-rentals", {
        method: "POST",
        body: { ids },
        signal,
      });
      return { ...result, idsKey: requestedKey };
    });
  }

  useEffect(() => {
    if (!autoRun) return;
    if (canCompare) compare();
    // Clear the flag so reloads / back navigation don't re-run the AI call.
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun]);

  const result = data && data.idsKey === idsKey ? data : null;
  const listings = Array.isArray(result?.listings) ? result.listings : [];
  const tradeOffs = Array.isArray(result?.tradeOffs) ? result.tradeOffs : [];
  const bestFor = Array.isArray(result?.bestFor) ? result.bestFor : [];
  const titleFor = (id) =>
    listings.find((l) => l.id === id)?.title ||
    list.find((r) => r.id === id)?.title ||
    `Rental #${id}`;

  const gridCols = listings.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2";

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <Link className="text-sm text-blue-600 hover:underline" to="/search-rentals">
        ← Back to search
      </Link>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Compare rentals</h1>
          <p className="mt-1 text-sm text-gray-600">
            AI side-by-side comparison of up to 3 listings.
          </p>
        </div>
        <button
          type="button"
          onClick={compare}
          disabled={!canCompare || loading}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? "Comparing..." : result ? "Compare again" : "Compare with AI"}
        </button>
      </div>

      <CompareTray className="mt-6" />

      {!canCompare ? (
        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-700 shadow-sm">
          Select at least 2 listings to compare. Open a rental from{" "}
          <Link to="/search-rentals" className="text-blue-600 hover:underline">
            the search page
          </Link>{" "}
          and press "Add to compare".
        </div>
      ) : null}

      {canCompare ? (
        <section className="mt-6 space-y-6">
          {loading ? (
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <AiLoading label="Comparing listings..." />
            </div>
          ) : null}

          {!loading && error ? <AiError message={error} onRetry={compare} /> : null}

          {!loading && !error && !result ? (
            <p className="text-sm text-gray-600">
              Press "Compare with AI" to compare the selected listings.
            </p>
          ) : null}

          {!loading && !error && result ? (
            <>
              <div className={`grid grid-cols-1 gap-4 ${gridCols}`}>
                {listings.map((l) => (
                  <article
                    key={l.id}
                    className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                  >
                    <Link
                      to={`/rentals/${l.id}`}
                      className="text-base font-semibold text-gray-900 hover:text-blue-700 hover:underline"
                    >
                      {l.title || titleFor(l.id)}
                    </Link>
                    {Array.isArray(l.bullets) && l.bullets.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-gray-800">
                        {l.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    ) : null}
                  </article>
                ))}
              </div>

              {tradeOffs.length > 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                  <h2 className="text-sm font-semibold text-gray-900">Trade-offs</h2>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-800">
                    {tradeOffs.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {bestFor.length > 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                  <h2 className="text-sm font-semibold text-gray-900">Best for</h2>
                  <ul className="mt-2 space-y-2">
                    {bestFor.map((b, i) => (
                      <li key={`${b.id}-${i}`} className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="rounded-full border border-blue-600 bg-blue-50 px-3 py-0.5 text-xs text-blue-700">
                          {b.label}
                        </span>
                        <Link to={`/rentals/${b.id}`} className="text-blue-600 hover:underline">
                          {titleFor(b.id)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <AiNote mock={result.mock} />
            </>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
