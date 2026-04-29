import MiniRentalMap from "../rentals/MiniRentalMap";
import { useEffect, useMemo, useRef } from "react";
import { AgGridReact } from "ag-grid-react";
import { AllCommunityModule, ModuleRegistry } from "ag-grid-community";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";

ModuleRegistry.registerModules([AllCommunityModule]);
const API_URL = "http://4.237.58.241:3000";
const PAGE_SIZE = 10;

function buildSearchUrl(params) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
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
  loading,
  onLoadingChange,
  onError,
  onRowClick,
  onPageInfoChange,
  targetPage,
  onTargetPageHandled,
}) {
  const gridApiRef = useRef(null);

  const columnDefs = useMemo(
    () => [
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
        sortable: false,
        filter: false,
      },
    ],
    []
  );

  const defaultColDef = useMemo(
    () => ({
      sortable: false,
      resizable: true,
      filter: false,
    }),
    []
  );

  const datasource = useMemo(() => {
    return {
      async getRows(params) {
        const { startRow } = params;
        const page = Math.floor(startRow / PAGE_SIZE) + 1;
        try {
          onError?.("");
          onLoadingChange?.(true);
          const url = buildSearchUrl({ ...searchParams, page });
          const res = await fetch(url);
          if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
          const payload = await res.json();
          const rows = payload?.data || [];
          const total = payload?.pagination?.total;
          const from = payload?.pagination?.from;
          const to = payload?.pagination?.to;
          const totalPages = Number.isFinite(total) ? Math.ceil(total / PAGE_SIZE) : null;
          const apiCurrentPage = payload?.pagination?.currentPage;
          onPageInfoChange?.({
            currentPage: Number.isFinite(apiCurrentPage) ? apiCurrentPage : page,
            totalPages,
            from: Number.isFinite(from) ? from : null,
            to: Number.isFinite(to) ? to : null,
            total: Number.isFinite(total) ? total : null,
          });
          params.successCallback(rows, Number.isFinite(total) ? total : undefined);
        } catch (err) {
          onError?.(
            err?.message === "Failed to fetch" || err?.name === "TypeError"
              ? "Could not reach the server — check your connection."
              : err?.message || "Search failed"
          );
          params.failCallback();
        } finally {
          onLoadingChange?.(false);
        }
      },
    };
  }, [onError, onLoadingChange, onPageInfoChange, searchParams]);

  useEffect(() => {
    if (!gridApiRef.current) return;
    gridApiRef.current.setGridOption("datasource", datasource);
    gridApiRef.current.refreshInfiniteCache();
  }, [datasource]);

  useEffect(() => {
    if (!gridApiRef.current || !targetPage || targetPage < 1) return;
    const rowIndex = (targetPage - 1) * PAGE_SIZE;
    gridApiRef.current.ensureIndexVisible(rowIndex, "top");
    onTargetPageHandled?.();
  }, [onTargetPageHandled, targetPage]);

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="ag-theme-quartz" style={{ width: "100%", height: 640 }}>
        <AgGridReact
          theme="legacy"
          rowModelType="infinite"
          cacheBlockSize={PAGE_SIZE}
          maxBlocksInCache={4}
          infiniteInitialRowCount={1}
          datasource={datasource}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          headerHeight={40}
          rowHeight={112}
          animateRows={false}
          suppressCellFocus
          suppressRowHoverHighlight={false}
          onGridReady={(params) => {
            gridApiRef.current = params.api;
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