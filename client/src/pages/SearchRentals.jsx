import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import SearchFilters from "../components/search/SearchFilters";
import RentalsTable from "../components/search/RentalsTable";
import ResultsMap from "../components/search/ResultsMap";
import PaginationControls from "../components/search/PaginationControls";
import { apiFetch } from "../utils/apiFetch";
import AskAiSearch from "../components/ai/AskAiSearch";
import VibeSearch from "../components/ai/VibeSearch";
import CompareTray from "../components/ai/CompareTray";
import { mergeAiFilters } from "../components/ai/aiFilters";

const DEFAULT_FILTERS = {
  title: "",
  state: "",
  postcode: "",
  suburb: "",
  propertyTypes: [],
  minimumRent: "",
  maximumRent: "",
  minimumBedrooms: "",
  maximumBedrooms: "",
  minimumBathrooms: "",
  maximumBathrooms: "",
  minimumParking: "",
  maximumParking: "",
  minimumRating: "",
  maximumRating: "",
  sortBy: "id",
  sortOrder: "asc",
};


function normalizeFiltersToParams(filters) {
  const q = { ...filters };
  if (!q.sortBy) {
    delete q.sortBy;
    delete q.sortOrder;
  }
  const intFields = [
    "postcode",
    "minimumRent",
    "maximumRent",
    "minimumBedrooms",
    "maximumBedrooms",
    "minimumBathrooms",
    "maximumBathrooms",
    "minimumParking",
    "maximumParking",
    "page",
  ];
  for (const k of intFields) {
    if (q[k] === "") delete q[k];
    else q[k] = Number(q[k]);
  }
  const numFields = ["minimumRating", "maximumRating"];
  for (const k of numFields) {
    if (q[k] === "") delete q[k];
    else q[k] = Number(q[k]);
  }
  return q;
}

function SearchRentals() {
  const navigate = useNavigate();

  const [states, setStates] = useState([]);
  const [propertyTypes, setPropertyTypes] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const [activeSearchParams, setActiveSearchParams] = useState(() =>
    normalizeFiltersToParams(DEFAULT_FILTERS)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState("table");
  const [visibleCount, setVisibleCount] = useState(0);
  const [clientFiltered, setClientFiltered] = useState(false);
  const [pageInfo, setPageInfo] = useState({
    currentPage: 1,
    totalPages: null,
    perPage: null,
    from: null,
    to: null,
    total: null,
  });

  useEffect(() => {
    let alive = true;
    async function loadMeta() {
      setLoadingMeta(true);
      try {
        const [s, p] = await Promise.all([
          apiFetch("/rentals/states"),
          apiFetch("/rentals/property-types"),
        ]);
        if (!alive) return;
        setStates(s);
        setPropertyTypes(p);
      } catch {
        if (!alive) return;
        setStates([]);
        setPropertyTypes([]);
      } finally {
        if (alive) setLoadingMeta(false);
      }
    }
    loadMeta();
    return () => {
      alive = false;
    };
  }, []);

  function handleSearchClick() {
    setError("");
    setPage(1);
    setActiveSearchParams(normalizeFiltersToParams(filters));
  }

  // Ask AI: replace the filters with the AI's (unreturned fields reset) and search from page 1.
  function applyAiFilters(aiFilters) {
    const next = mergeAiFilters(aiFilters, DEFAULT_FILTERS);
    setFilters(next);
    setError("");
    setPage(1);
    setActiveSearchParams(normalizeFiltersToParams(next));
  }

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
    // Sorting is applied server-side, so refetch from page 1 as soon as it changes
    if (key === "sortBy" || key === "sortOrder") {
      setPage(1);
      setActiveSearchParams((prev) => ({ ...prev, [key]: value }));
    }
  }

  function togglePropertyType(pt) {
    setFilters((prev) => {
      const next = new Set(prev.propertyTypes);
      if (next.has(pt)) next.delete(pt);
      else next.add(pt);
      return { ...prev, propertyTypes: Array.from(next) };
    });
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Rental Search</h1>
          <p className="mt-1 text-sm text-gray-600">
            Filter rentals and browse results.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSearchClick}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          Search
        </button>
      </div>

      <AskAiSearch onApply={applyAiFilters} />
      <VibeSearch />

      <SearchFilters
        states={states}
        propertyTypes={propertyTypes}
        loadingMeta={loadingMeta}
        filters={filters}
        updateFilter={updateFilter}
        togglePropertyType={togglePropertyType}
      />

      <CompareTray className="mt-6" />

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-end">
          <div
            role="group"
            aria-label="Results view"
            className="inline-flex overflow-hidden rounded-md border border-gray-300 bg-white text-xs font-medium"
          >
            {[
              ["table", "Table"],
              ["map", "Map"],
            ].map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={[
                  "px-3 py-1.5 transition-colors",
                  viewMode === mode
                    ? "bg-blue-600 text-white"
                    : "text-gray-700 hover:bg-gray-50",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        {/* RentalsTable stays mounted (it owns fetching and pagination info); hidden in map view. */}
        <div className={viewMode === "table" ? "" : "hidden"}>
          <RentalsTable
            searchParams={activeSearchParams}
            sortBy={filters.sortBy}
            sortOrder={filters.sortOrder}
            page={page}
            loading={loading}
            onLoadingChange={setLoading}
            onError={setError}
            onPageInfoChange={setPageInfo}
            onVisibleCountChange={setVisibleCount}
            onClientFilteredChange={setClientFiltered}
            onRowClick={(r) => navigate(`/rentals/${r.id}`)}
          />
        </div>

        {viewMode === "map" ? (
          <ResultsMap searchParams={activeSearchParams} page={page} />
        ) : null}

        <PaginationControls
          pagination={
            pageInfo.total
              ? {
                  from: Number.isFinite(pageInfo.from) ? pageInfo.from + 1 : pageInfo.from,
                  to: pageInfo.to,
                  total: pageInfo.total,
                  prevPage: pageInfo.currentPage > 1 ? pageInfo.currentPage - 1 : null,
                  nextPage:
                    pageInfo.totalPages && pageInfo.currentPage < pageInfo.totalPages
                      ? pageInfo.currentPage + 1
                      : null,
                }
              : null
          }
          loading={loading}
          onPrev={() => setPage(Math.max(1, (pageInfo.currentPage || 1) - 1))}
          onNext={() => {
            const max = pageInfo.totalPages || (pageInfo.currentPage || 1) + 1;
            setPage(Math.min(max, (pageInfo.currentPage || 1) + 1));
          }}
          visibleCount={visibleCount}
          clientFiltered={clientFiltered}
        />
      </section>
    </main>
  );
}

export default SearchRentals;
