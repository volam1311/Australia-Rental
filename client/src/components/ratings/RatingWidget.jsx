import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DraftCommentButton from "../ai/DraftCommentButton";

const MAX_COMMENT_LENGTH = 2000;

function StarButton({ active, onClick, disabled, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={[
        "text-2xl leading-none transition-colors",
        active ? "text-yellow-500" : "text-gray-300 hover:text-yellow-400",
        disabled ? "opacity-60 hover:text-gray-300" : "",
      ].join(" ")}
    >
      ★
    </button>
  );
}
function RatingWidget({
  rentalId,
  isAuthed,
  myRating,
  myComment = "",
  saving,
  error,
  onSubmit,
  onRemove,
}) {
  const [selectedRating, setSelectedRating] = useState(myRating);
  const [comment, setComment] = useState(myComment || "");

  useEffect(() => {
    setSelectedRating(myRating);
  }, [myRating]);

  useEffect(() => {
    setComment(myComment || "");
  }, [myComment]);

  const commentChanged = comment.trim() !== (myComment || "").trim();

  const canSubmit = useMemo(() => {
    return (
      isAuthed &&
      !saving &&
      typeof selectedRating === "number" &&
      selectedRating >= 1 &&
      selectedRating <= 5 &&
      (selectedRating !== myRating || commentChanged)
    );
  }, [isAuthed, saving, selectedRating, myRating, commentChanged]);

  const hasSavedRating = typeof myRating === "number";

  async function handleRemove() {
    if (!onRemove || saving) return;
    if (!window.confirm("Remove your rating and comment for this rental?")) return;
    const removed = await onRemove();
    if (removed) {
      // Reset local state even if the props were already null/"" (effects would not re-run).
      setSelectedRating(null);
      setComment("");
    }
  }

  const canClear =
    isAuthed &&
    !saving &&
    ((selectedRating ?? null) !== (myRating ?? null) || commentChanged);

  return (
    <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">Your rating</p>
          <p className="mt-1 text-xs text-gray-600">
            {isAuthed ? (
              "Choose a rating (1–5), then press Submit."
            ) : (
              <>
                <Link to="/login" className="text-blue-600 hover:underline">
                  Log in
                </Link>{" "}
                to rate this rental.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, idx) => {
            const star = idx + 1;
            return (
              <StarButton
                key={star}
                active={typeof selectedRating === "number" && star <= selectedRating}
                disabled={!isAuthed || saving}
                label={`Rate ${star} star${star === 1 ? "" : "s"}`}
                onClick={() => setSelectedRating(star)}
              />
            );
          })}
          </div>

          {isAuthed ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canSubmit}
                onClick={() => onSubmit(selectedRating, comment.trim())}
                className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? "Submitting..." : "Submit"}
              </button>

              <button
                type="button"
                disabled={!canClear}
                onClick={() => {
                  setSelectedRating(myRating ?? null);
                  setComment(myComment || "");
                }}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Clear
              </button>

              {hasSavedRating && onRemove ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleRemove}
                  className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  Remove rating
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {isAuthed ? (
        <div className="mt-4 space-y-2">
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Comment (optional)</span>
            <textarea
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              rows={3}
              maxLength={MAX_COMMENT_LENGTH}
              value={comment}
              disabled={saving}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Sent with your rating when you press Submit. Leave empty to remove a saved comment."
            />
          </label>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <DraftCommentButton
              rentalId={rentalId}
              rating={selectedRating}
              disabled={saving}
              onDraft={setComment}
            />
            <span className="text-xs text-gray-500">
              {comment.length}/{MAX_COMMENT_LENGTH}
            </span>
          </div>
        </div>
      ) : null}

      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

export default RatingWidget;
