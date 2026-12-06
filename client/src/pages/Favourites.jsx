import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { apiFetch } from "../utils/apiFetch";

const SESSION_EXPIRED = "Your session has expired. Please log in again.";

function formatRating(r) {
  if (!r?.numRatings) return "-- (0)";
  return `${Number(r.averageRating).toFixed(1)} (${r.numRatings})`;
}

export default function Favourites() {
  const { token, isAuthed } = useAuth();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (!isAuthed || !token) {
      setRows([]);
      setLoading(false);
      return undefined;
    }

    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const payload = await apiFetch("/favourites", { token });
        if (!alive) return;
        setRows(Array.isArray(payload?.data) ? payload.data : []);
      } catch (err) {
        if (!alive) return;
        setRows([]);
        if (err?.status === 401 || err?.status === 403) {
          setError(SESSION_EXPIRED);
        } else {
          setError(err?.message || "Failed to load favourites");
        }
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [isAuthed, token]);

  async function removeFavourite(id) {
    setRemovingId(id);
    setActionError("");
    try {
      try {
        await apiFetch(`/favourites/${encodeURIComponent(id)}`, {
          method: "DELETE",
          token,
        });
      } catch (err) {
        // 404: already removed elsewhere, so just drop it from the list.
        if (err?.status !== 404) throw err;
      }
      setRows((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        setActionError(SESSION_EXPIRED);
      } else {
        setActionError(err?.message || "Failed to remove favourite");
      }
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Favourites</h1>
          <p className="mt-1 text-sm text-gray-600">Rentals you&apos;ve saved.</p>
        </div>
        <Link className="text-sm text-blue-600 hover:underline" to="/search-rentals">
          Search rentals
        </Link>
      </div>

      {error ? <p className="mt-6 text-sm text-red-600">{error}</p> : null}
      {actionError ? <p className="mt-6 text-sm text-red-600">{actionError}</p> : null}
      {loading ? <p className="mt-6 text-sm text-gray-600">Loading...</p> : null}

      {!loading && !error && rows.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
          No favourites yet. Use the &ldquo;♡ Save&rdquo; button on a listing to add one.
        </div>
      ) : null}

      {rows.length > 0 ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
            >
              <Link
                to={`/rentals/${r.id}`}
                className="text-sm font-medium text-gray-900 hover:text-blue-700 hover:underline"
                title={r.title}
              >
                {r.title}
              </Link>
              <p className="mt-1 text-xs text-gray-600">
                {[r.suburb, r.state, r.postcode].filter(Boolean).join(", ") || "—"}
              </p>
              <p className="mt-2 text-sm font-semibold text-blue-700">
                {r.rent !== undefined && r.rent !== null ? `$${r.rent}/week` : "—"}
              </p>
              <p className="mt-2 text-xs text-gray-600">
                {r.propertyType || "—"} · {r.bedrooms ?? "?"} bed · {r.bathrooms ?? "?"} bath ·{" "}
                {r.parkingSpaces ?? "?"} parking
              </p>
              <p className="mt-1 text-xs text-gray-500">Rating: {formatRating(r)}</p>
              <div className="mt-auto flex items-center gap-2 pt-4">
                <Link
                  to={`/rentals/${r.id}`}
                  className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  View
                </Link>
                <button
                  type="button"
                  onClick={() => removeFavourite(r.id)}
                  disabled={removingId === r.id}
                  className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  {removingId === r.id ? "Removing..." : "Remove"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </main>
  );
}
