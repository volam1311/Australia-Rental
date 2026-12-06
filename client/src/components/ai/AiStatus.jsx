// Shared building blocks for every AI panel: loading, error + retry, demo note, mock badge.

export function AiLoading({ label = "Asking AI...", hint = "This can take ~15 seconds." }) {
  return (
    <div className="flex items-center gap-3 text-sm text-gray-700" role="status" aria-live="polite">
      <span
        className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"
        aria-hidden="true"
      />
      <span>
        {label} <span className="text-xs text-gray-500">{hint}</span>
      </span>
    </div>
  );
}

export function AiError({ message, onRetry }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-red-200 bg-red-50 px-3 py-2">
      <p className="text-sm text-red-700">{message || "AI request failed."}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function MockBadge({ mock }) {
  if (!mock) return null;
  return (
    <span
      className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-amber-700"
      title="The server has no AI key configured, so this is a canned demo response."
    >
      mock
    </span>
  );
}

export function AiNote({ mock }) {
  return (
    <p className="flex items-center gap-2 text-xs text-gray-500">
      <span>AI-generated from demo data, may be inaccurate.</span>
      <MockBadge mock={mock} />
    </p>
  );
}
