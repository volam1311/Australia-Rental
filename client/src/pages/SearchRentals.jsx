import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import SearchFilters from "../components/search/SearchFilters";
import RentalsTable from "../components/search/RentalsTable";
import PaginationControls from "../components/search/PaginationControls";
import { API_URL } from "../config/api";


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

  const [filters, setFilters] = useState({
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
  });

  const [activeSearchParams, setActiveSearchParams] = useState(() =>
    normalizeFiltersToParams({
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
    })
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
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
        const [sRes, pRes] = await Promise.all([
          fetch(`${API_URL}/rentals/states`),
          fetch(`${API_URL}/rentals/property-types`),
        ]);
        if (!sRes.ok) throw new Error(`HTTP error: ${sRes.status}`);
        if (!pRes.ok) throw new Error(`HTTP error: ${pRes.status}`);
        const [s, p] = await Promise.all([sRes.json(), pRes.json()]);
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

      <SearchFilters
        states={states}
        propertyTypes={propertyTypes}
        loadingMeta={loadingMeta}
        filters={filters}
        updateFilter={updateFilter}
        togglePropertyType={togglePropertyType}
      />

      <section className="mt-8">
        {error ? <p className="text-sm text-red-600">{error}</p> : null}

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
