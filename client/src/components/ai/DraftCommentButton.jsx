import { useAuth } from "../../contexts/AuthContext";
import { apiFetch } from "../../utils/apiFetch";
import { AiError, AiLoading, AiNote } from "./AiStatus";
import { useAiRequest } from "./useAiRequest";

// "Draft comment with AI": needs a selected star rating; hands the draft to `onDraft`.
// Never submits anything itself.
function DraftCommentButton({ rentalId, rating, disabled, onDraft }) {
  const { token, isAuthed } = useAuth();
  const { data, loading, error, run } = useAiRequest();
  if (!isAuthed) return null;

  const hasRating = Number.isInteger(rating) && rating >= 1 && rating <= 5;

  async function draft() {
    const result = await run((signal) =>
      apiFetch(`/ai/draft-rating-comment/${encodeURIComponent(rentalId)}`, {
        method: "POST",
        token,
        body: { rating },
        signal,
      })
    );
    if (result && typeof result.comment === "string") {
      onDraft(result.comment.slice(0, 2000));
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={draft}
          disabled={disabled || loading || !hasRating}
          className="rounded-md border border-blue-600 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-60"
        >
          {loading ? "Drafting..." : "Draft comment with AI"}
        </button>
        {!hasRating ? (
          <span className="text-xs text-gray-500">Pick a star rating first.</span>
        ) : null}
      </div>
      {loading ? <AiLoading label="Drafting a comment..." /> : null}
      {!loading && error ? <AiError message={error} onRetry={hasRating ? draft : undefined} /> : null}
      {!loading && !error && data ? (
        <AiNote mock={data.mock} />
      ) : null}
    </div>
  );
}

export default DraftCommentButton;
