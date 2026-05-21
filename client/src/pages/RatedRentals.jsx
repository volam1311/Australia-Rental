import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const API_URL = "http://4.237.58.241:3000";

function formatDateTime(value) {
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString();
  } catch {
    return String(value);
  }
}

export default function RatedRentals() {
  const navigate = useNavigate();
  const { token, isAuthed } = useAuth();

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payload, setPayload] = useState({ data: [], pagination: null });
  const [rentalById, setRentalById] = useState({});

  useEffect(() => {
    setPage(1);
    setPayload({ data: [], pagination: null });
    setRentalById({});
    setError("");
  }, [token, isAuthed]);

  useEffect(() => {
    if (!isAuthed || !token) {
      setLoading(false);
      return;
    }

    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API_URL}/ratings?page=${encodeURIComponent(page)}`, {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
        const p = await res.json();
        if (!alive) return;
        setPayload(p);

        const ids = Array.from(new Set((p.data || []).map((x) => x.rentalId)));
        const missing = ids.filter((id) => rentalById[id] === undefined);
        if (missing.length) {
          const pairs = await Promise.all(
            missing.map(async (id) => {
              try {
                const rRes = await fetch(`${API_URL}/rentals/${encodeURIComponent(id)}`);
                if (!rRes.ok) throw new Error(`HTTP error: ${rRes.status}`);
                const r = await rRes.json();
                return [id, r];
              } catch {
                return [id, null];
              }
            })
          );
          if (!alive) return;
          setRentalById((prev) => {
            const next = { ...prev };
            for (const [id, r] of pairs) next[id] = r;
            return next;
          });
        }
      } catch (err) {
        if (!alive) return;
        if (err?.message?.includes("401") || err?.message?.includes("403")) {
          setError("Your session has expired. Please log in again.");
        } else {
          setError(err?.message || "Failed to load ratings");
        }
        setPayload({ data: [], pagination: null });
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, token, isAuthed]);

  const rows = useMemo(() => {
    return (payload.data || []).map((x) => {
      const rental = rentalById[x.rentalId];
      return { ...x, rental };
    });
  }, [payload.data, rentalById]);

  const pagination = payload.pagination;
  const prevPage =
    pagination?.prevPage ??
    pagination?.previousPage ??
    (Number.isFinite(pagination?.currentPage) && pagination.currentPage > 1
      ? pagination.currentPage - 1
      : null);
  const nextPage =
    pagination?.nextPage ??
    pagination?.followingPage ??
    (Number.isFinite(pagination?.currentPage) &&
    Number.isFinite(pagination?.totalPages) &&
    pagination.currentPage < pagination.totalPages
      ? pagination.currentPage + 1
      : null);

  if (!isAuthed) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-10">
        <p className="text-sm text-gray-700">Please log in to view rated rentals.</p>
        <Link className="mt-2 inline-block text-sm text-blue-600 hover:underline" to="/login">
          Go to login
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Rated Rentals</h1>
          <p className="mt-1 text-sm text-gray-600">
            Rentals you&apos;ve rated while logged in.
          </p>
        </div>
        <Link className="text-sm text-blue-600 hover:underline" to="/search-rentals">
          Search rentals
        </Link>
      </div>

      {error ? <p className="mt-6 text-sm text-red-600">{error}</p> : null}
      {loading ? <p className="mt-6 text-sm text-gray-600">Loading...</p> : null}

      <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Rent</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">State</th>
              <th className="px-4 py-3">Suburb</th>
              <th className="px-4 py-3">Rated</th>
              <th className="px-4 py-3">When</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((x) => (
              <tr
                key={`${x.rentalId}-${x.dateTime}`}
                className="cursor-pointer hover:bg-blue-50/50"
                onClick={() => navigate(`/rentals/${x.rentalId}`)}
              >
                <td className="px-4 py-3 font-medium text-gray-900">
                  {x.rental ? x.rental.title : `Rental #${x.rentalId}`}
                </td>
                <td className="px-4 py-3">
                  {x.rental ? `$${x.rental.rent}/week` : "—"}
                </td>
                <td className="px-4 py-3">{x.rental?.propertyType || "—"}</td>
                <td className="px-4 py-3">{x.rental?.state || "—"}</td>
                <td className="px-4 py-3">{x.rental?.suburb || "—"}</td>
                <td className="px-4 py-3">{x.rating} stars</td>
                <td className="px-4 py-3">{formatDateTime(x.dateTime)}</td>
              </tr>
            ))}
            {!loading && rows.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-gray-500" colSpan={7}>
                  No rated rentals yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-gray-700">
        <div>
          {pagination ? (
            <span>
              Showing {pagination.from}-{pagination.to} of {pagination.total}
            </span>
          ) : (
            <span />
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 hover:bg-gray-50 disabled:opacity-50"
            disabled={!prevPage || loading}
            onClick={() => setPage(prevPage)}
          >
            Prev
          </button>
          <button
            type="button"
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 hover:bg-gray-50 disabled:opacity-50"
            disabled={!nextPage || loading}
            onClick={() => setPage(nextPage)}
          >
            Next
          </button>
        </div>
      </div>
    </main>
  );
}

