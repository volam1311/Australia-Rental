import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Map, Marker, Overlay, ZoomControl } from "pigeon-maps";
import { apiFetch } from "../../utils/apiFetch";

const MAP_HEIGHT = 520;
const TILE_SIZE = 256;
const MIN_ZOOM = 3;
const MAX_ZOOM = 15;
// Rough centre of Australia, used when there is nothing to plot.
const AUSTRALIA_CENTER = [-25.27, 133.78];

function tileUrl(x, y, z) {
  return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
}

// Same query building as RentalsTable (title is client-only; the API rejects it).
function buildSearchPath(params) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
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
  const query = qs.toString();
  return query ? `/rentals/search?${query}` : "/rentals/search";
}

function latToMercatorY(lat) {
  const rad = (Math.max(-85, Math.min(85, lat)) * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + rad / 2));
}

// Centre and zoom that fit every point inside a width x height viewport.
function fitView(points, width, height) {
  if (points.length === 0) return { center: AUSTRALIA_CENTER, zoom: 4 };
  if (points.length === 1) return { center: points[0].anchor, zoom: 14 };

  const lats = points.map((p) => p.anchor[0]);
  const lngs = points.map((p) => p.anchor[1]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const yMin = latToMercatorY(minLat);
  const yMax = latToMercatorY(maxLat);
  const centerLat = (Math.atan(Math.sinh((yMin + yMax) / 2)) * 180) / Math.PI;
  const center = [centerLat, (minLng + maxLng) / 2];

  const padding = 0.8; // leave room around the outermost markers
  const lngSpan = Math.max(maxLng - minLng, 1e-6);
  const ySpan = Math.max(yMax - yMin, 1e-6);
  const zoomX = Math.log2((width * padding * 360) / (TILE_SIZE * lngSpan));
  const zoomY = Math.log2((height * padding * 2 * Math.PI) / (TILE_SIZE * ySpan));
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.floor(Math.min(zoomX, zoomY))));
  return { center, zoom };
}

function formatRating(r) {
  if (!r?.numRatings) return "No ratings";
  return `★ ${Number(r.averageRating).toFixed(1)} (${r.numRatings})`;
}

/**
 * Plots the current results page. RentalsTable does not expose its rows, so this
 * component makes its own GET /rentals/search (same params + page) and is only
 * mounted while the map view is active.
 */
export default function ResultsMap({ searchParams, page }) {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(800);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setWidth(w);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let alive = true;

    async function load() {
      setLoading(true);
      setError("");
      setSelectedId(null);
      try {
        const safePage = Number.isFinite(page) && page > 0 ? page : 1;
        const payload = await apiFetch(buildSearchPath({ ...searchParams, page: safePage }), {
          signal: controller.signal,
        });
        if (!alive) return;
        const titleQuery = String(searchParams?.title || "").trim().toLowerCase();
        const apiRows = Array.isArray(payload?.data) ? payload.data : [];
        setRows(
          titleQuery
            ? apiRows.filter((r) => String(r?.title || "").toLowerCase().includes(titleQuery))
            : apiRows
        );
      } catch (err) {
        if (!alive || err?.name === "AbortError") return;
        setRows([]);
        setError(err?.message || "Failed to load map results");
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [searchParams, page]);

  const points = useMemo(
    () =>
      rows
        .map((r) => ({ rental: r, anchor: [Number(r.latitude), Number(r.longitude)] }))
        .filter((p) => Number.isFinite(p.anchor[0]) && Number.isFinite(p.anchor[1])),
    [rows]
  );

  const view = useMemo(() => fitView(points, width, MAP_HEIGHT), [points, width]);
  // Remount the map when the plotted set changes so it re-centres on the new rows.
  const mapKey = useMemo(() => points.map((p) => p.rental.id).join(","), [points]);
  const selected = points.find((p) => p.rental.id === selectedId) || null;
  const missingCount = rows.length - points.length;

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div ref={containerRef} className="relative" style={{ height: MAP_HEIGHT }}>
        <Map
          key={mapKey}
          defaultCenter={view.center}
          defaultZoom={view.zoom}
          height={MAP_HEIGHT}
          width={width}
          minZoom={MIN_ZOOM}
          metaWheelZoom
          provider={tileUrl}
          onClick={() => setSelectedId(null)}
        >
          <ZoomControl />
          {points.map((p) => (
            <Marker
              key={p.rental.id}
              anchor={p.anchor}
              width={36}
              color={p.rental.id === selectedId ? "#1d4ed8" : "#2563eb"}
              payload={p.rental.id}
              onClick={({ payload }) =>
                setSelectedId((prev) => (prev === payload ? null : payload))
              }
            />
          ))}
          {selected ? (
            <Overlay anchor={selected.anchor} offset={[112, -8]}>
              <div
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="w-56 rounded-lg border border-gray-200 bg-white p-3 text-left shadow-lg">
                <p className="text-sm font-medium text-gray-900">{selected.rental.title}</p>
                <p className="mt-1 text-xs text-gray-600">
                  {[selected.rental.suburb, selected.rental.state].filter(Boolean).join(", ")}
                </p>
                <p className="mt-1 text-xs text-gray-700">
                  ${selected.rental.rent}/week · {selected.rental.bedrooms ?? "?"} bed ·{" "}
                  {formatRating(selected.rental)}
                </p>
                <Link
                  to={`/rentals/${selected.rental.id}`}
                  className="mt-2 inline-block text-xs font-medium text-blue-600 hover:underline"
                >
                  View listing →
                </Link>
              </div>
            </Overlay>
          ) : null}
        </Map>

        {loading ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60 text-sm text-gray-600">
            Loading map...
          </div>
        ) : null}
        {!loading && !error && points.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-gray-600">
            <span className="rounded-md bg-white/90 px-3 py-1.5 shadow-sm">No results to show on the map.</span>
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-2 text-xs text-gray-600">
        <span>
          {error ? (
            <span className="text-red-600">{error}</span>
          ) : (
            `Showing ${points.length} listing${points.length === 1 ? "" : "s"} from this page. Click a marker for details.`
          )}
        </span>
        {missingCount > 0 ? <span>{missingCount} without a location</span> : null}
      </div>
    </div>
  );
}
