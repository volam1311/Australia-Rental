import { apiFetch } from "../../utils/apiFetch";
import { AiError, AiLoading, AiNote } from "./AiStatus";
import { useAiRequest } from "./useAiRequest";

// "Summarise listing" button -> bullet panel. Only calls the API on click.
function SummarisePanel({ rentalId }) {
  const { data, loading, error, run } = useAiRequest();

  function summarise() {
    run((signal) =>
      apiFetch(`/ai/summarise-rental/${encodeURIComponent(rentalId)}`, {
        method: "POST",
        signal,
      })
    );
  }

  const bullets = Array.isArray(data?.bullets) ? data.bullets : [];

  return (
    <section className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-900">AI summary</h2>
        <button
          type="button"
          onClick={summarise}
          disabled={loading}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? "Summarising..." : data ? "Summarise again" : "Summarise listing"}
        </button>
      </div>

      <div className="mt-3 space-y-3">
        {loading ? <AiLoading label="Summarising this listing..." /> : null}
        {!loading && error ? <AiError message={error} onRetry={summarise} /> : null}
        {!loading && !error && data ? (
          <>
            {bullets.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-gray-800">
                {bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-600">No summary was returned.</p>
            )}
            <AiNote mock={data.mock} />
          </>
        ) : null}
        {!loading && !error && !data ? (
          <p className="text-xs text-gray-500">
            Get a short AI summary of this listing's key points.
          </p>
        ) : null}
      </div>
    </section>
  );
}

export default SummarisePanel;
