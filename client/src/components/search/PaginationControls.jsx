function PaginationControls({
  pagination,
  loading,
  onPrev,
  onNext,
  visibleCount,
  clientFiltered,
}) {

  return (
    <div className="mt-4 flex items-center justify-between text-sm text-gray-700">
      <div>
        {pagination ? (
          clientFiltered ? (
            <span>
              Showing {visibleCount} result{visibleCount === 1 ? "" : "s"} (filtered
              on this page)
            </span>
          ) : (
            <span>
              Showing {pagination.from}-{pagination.to} of {pagination.total}
            </span>
          )
        ) : (
          <span />
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 hover:bg-gray-50 disabled:opacity-50"
          disabled={!pagination?.prevPage || loading}
          onClick={onPrev}
        >
          Prev
        </button>
        <button
          type="button"
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 hover:bg-gray-50 disabled:opacity-50"
          disabled={!pagination?.nextPage || loading}
          onClick={onNext}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default PaginationControls;