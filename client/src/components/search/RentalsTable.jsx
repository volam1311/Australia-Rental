import MiniRentalMap from "../rentals/MiniRentalMap";
import { useEffect, useMemo, useRef, useState } from "react";
import { AgGridReact } from "ag-grid-react";
import { AllCommunityModule, ModuleRegistry } from "ag-grid-community";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";
import { API_URL } from "../../config/api";

ModuleRegistry.registerModules([AllCommunityModule]);
const MAX_TABLE_HEIGHT = 640;
const HEADER_HEIGHT = 40;
const ROW_HEIGHT = 112;

function buildSearchUrl(params) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
    // title is a client-side filter only; the API rejects unknown params with 400
    if (key === "title") continue;
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      for (const v of value) {
        if (v === undefined || v === null || v === "") continue;
        qs.append(key, String(v));
      }
      continue;
    }
    qs.set(key, String(value));
  }
  return qs.toString()
    ? `${API_URL}/rentals/search?${qs.toString()}`
    : `${API_URL}/rentals/search`;
}

function RentalsTable({
  searchParams,
  sortBy,
  sortOrder,
  page,
  loading,
  onLoadingChange,
  onError,
  onRowClick,
  onPageInfoChange,
  onVisibleCountChange,
  onClientFilteredChange,
}) {
  const gridApiRef = useRef(null);
  const [gridReady, setGridReady] = useState(false);
  const [rowData, setRowData] = useState([]);
  const tableHeight = useMemo(() => {
    if (loading) return MAX_TABLE_HEIGHT;
    const rows = Math.max(1, rowData.length);
    return Math.min(MAX_TABLE_HEIGHT, HEADER_HEIGHT + rows * ROW_HEIGHT);
  }, [loading, rowData.length]);

  const columnDefs = useMemo(
    () => [
      { headerName: "ID", field: "id", colId: "id", hide: true },
      {
        headerName: "Location",
        colId: "map",
        width: 190,
        sortable: false,
        filter: false,
        resizable: false,
        cellRenderer: (params) => {
          const r = params.data;
          if (!r) return null;
          return (
            <div onClick={(e) => e.stopPropagation()}>
              <MiniRentalMap
                latitude={r.latitude}
                longitude={r.longitude}
                width={168}
                height={96}
                zoom={14}
              />
            </div>
          );
        },
      },
      { headerName: "Title", field: "title", minWidth: 220 },
      {
        headerName: "Rent",
        field: "rent",
        width: 130,
        valueFormatter: (p) =>
          p.value === undefined || p.value === null ? "" : `$${p.value}/week`,
      },
      { headerName: "Type", field: "propertyType", width: 140 },
      { headerName: "Postcode", field: "postcode", width: 120 },
      { headerName: "State", field: "state", width: 110 },
      { headerName: "Suburb", field: "suburb", minWidth: 160 },
      { headerName: "Beds", field: "bedrooms", width: 100 },
      { headerName: "Baths", field: "bathrooms", width: 100 },
      { headerName: "Parks", field: "parkingSpaces", width: 110 },
      {
        headerName: "Rating",
        colId: "ratingSummary",
        width: 140,
        valueGetter: (p) => {
          const r = p.data;
          if (!r) return "";
          return r.numRatings > 0
            ? `${Number(r.averageRating).toFixed(1)} (${r.numRatings})`
            : "-- (0)";
        },
        filter: false,
      },
      // Hidden sortable columns to support dropdown sorting by derived rating fields.
      { headerName: "Average Rating", field: "averageRating", colId: "averageRating", hide: true },
      { headerName: "Number of Ratings", field: "numRatings", colId: "numRatings", hide: true },
    ],
    []
  );

  const defaultColDef = useMemo(
    () => ({
      sortable: true,
      resizable: true,
      filter: false,
    }),
    []
  );

  useEffect(() => {
    if (!gridReady || !gridApiRef.current) return;
    const colId = sortBy || "id";
    const nextSort = sortOrder === "desc" ? "desc" : "asc";
    gridApiRef.current.applyColumnState({
      defaultState: { sort: null },
      state: [{ colId, sort: nextSort }],
      applyOrder: false,
    });
  }, [gridReady, sortBy, sortOrder]);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();

    async function load() {
      try {
        onError?.("");
        onLoadingChange?.(true);

        const safePage = Number.isFinite(page) && page > 0 ? page : 1;
        const url = buildSearchUrl({ ...searchParams, page: safePage });
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
        const payload = await res.json();
        if (!alive) return;

        const titleQuery = String(searchParams?.title || "").trim().toLowerCase();
        const apiRows = payload?.data || [];
        const rows = titleQuery
          ? apiRows.filter((r) =>
              String(r?.title || "").toLowerCase().includes(titleQuery)
            )
          : apiRows;

        const perPage = payload?.pagination?.perPage;
        const total = payload?.pagination?.total;
        const from = payload?.pagination?.from;
        const to = payload?.pagination?.to;
        const totalPages =
          Number.isFinite(total) && Number.isFinite(perPage) && perPage > 0
            ? Math.ceil(total / perPage)
            : null;
        const apiCurrentPage = payload?.pagination?.currentPage;

        setRowData(rows);
        onVisibleCountChange?.(rows.length);
        onClientFilteredChange?.(Boolean(titleQuery));
        onPageInfoChange?.({
          currentPage: Number.isFinite(apiCurrentPage) ? apiCurrentPage : safePage,
          totalPages,
          perPage: Number.isFinite(perPage) ? perPage : null,
          from: Number.isFinite(from) ? from : null,
          to: Number.isFinite(to) ? to : null,
          total: Number.isFinite(total) ? total : null,
        });

        if (gridReady && gridApiRef.current) {
          requestAnimationFrame(() => {
            gridApiRef.current?.ensureIndexVisible(0, "top");
          });
        }
      } catch (err) {
        if (!alive) return;
        if (err?.name === "AbortError") return;
        setRowData([]);
        onVisibleCountChange?.(0);
        onClientFilteredChange?.(false);
        onPageInfoChange?.({
          currentPage: 1,
          totalPages: null,
          perPage: null,
          from: null,
          to: null,
          total: null,
        });
        onError?.(
          err?.message === "Failed to fetch" || err?.name === "TypeError"
            ? "Could not reach the server — check your connection."
            : err?.message || "Search failed"
        );
      } finally {
        if (alive) onLoadingChange?.(false);
      }
    }

    load();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [
    gridReady,
    onClientFilteredChange,
    onError,
    onLoadingChange,
    onPageInfoChange,
    onVisibleCountChange,
    page,
    searchParams,
  ]);

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="ag-theme-quartz" style={{ width: "100%", height: tableHeight }}>
        <AgGridReact
          theme="legacy"
          rowData={rowData}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          headerHeight={HEADER_HEIGHT}
          rowHeight={ROW_HEIGHT}
          animateRows={false}
          suppressCellFocus
          suppressRowHoverHighlight={false}
          onGridReady={(params) => {
            gridApiRef.current = params.api;
            setGridReady(true);
          }}
          onCellClicked={(e) => {
            if (e.colDef?.colId === "map") return;
            if (e.data) onRowClick(e.data);
          }}
          overlayNoRowsTemplate={
            loading ? "<span>Loading...</span>" : "<span>No results.</span>"
          }
        />
      </div>
    </div>
  );
}

export default RentalsTable;