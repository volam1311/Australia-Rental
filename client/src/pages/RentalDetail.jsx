import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import RentalHeader from "../components/rentals/RentalHeader";
import DescriptionBlock from "../components/rentals/DescriptionBlock";
import RentalFacts from "../components/rentals/RentalFacts";
import RatingWidget from "../components/ratings/RatingWidget";
import MiniRentalMap from "../components/rentals/MiniRentalMap";

const API_URL = "http://4.237.58.241:3000";

export default function RentalDetail() {
  const { id } = useParams();
  const { isAuthed, token } = useAuth();

  const [rental, setRental] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [myRating, setMyRating] = useState(null);
  const [savingRating, setSavingRating] = useState(false);
  const [ratingError, setRatingError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError("");
      setRental(null);
      try {
        // Guard against invalid URLs like /rentals/abc
        const numericId = Number(id);
        if (!id || !Number.isInteger(numericId) || numericId <= 0) {
          throw new Error("Invalid rental id.");
        }
        const res = await fetch(`${API_URL}/rentals/${encodeURIComponent(id)}`);
        if (res.status === 404) throw new Error("Rental not found.");
        if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
        const data = await res.json();
        if (!alive) return;
        setRental(data);
      } catch (err) {
        if (!alive) return;
        setError(err?.message || "Failed to load rental");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    let alive = true;
    async function loadMyRating() {
      if (!isAuthed) {
        setMyRating(null);
        return;
      }
      const numericId = Number(id);
      if (!id || !Number.isInteger(numericId) || numericId <= 0) {
        setMyRating(null);
        return;
      }
      try {
        const res = await fetch(
          `${API_URL}/ratings/rentals/${encodeURIComponent(id)}`,
          {
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
        const payload = await res.json();
        if (!alive) return;
        setMyRating(payload?.rating ?? null);
      } catch {
        if (!alive) return;
        setMyRating(null);
      }
    }
    loadMyRating();
    return () => {
      alive = false;
    };
  }, [id, isAuthed, token]);

  const ratingSummary = useMemo(() => {
    if (!rental) return "";
    const n = rental.numRatings;
    if (!n) return "-- (0)";
    return `${Number(rental.averageRating).toFixed(1)} (${n})`;
  }, [rental]);

  async function submitRating(next) {
    setSavingRating(true);
    setRatingError("");
    try {
      const res = await fetch(`${API_URL}/ratings/rentals/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rating: next }),
      });
      if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
      setMyRating(next);
    } catch (err) {
      setRatingError(err?.message || "Failed to save rating");
    } finally {
      setSavingRating(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-sm text-gray-600">Loading rental...</p>
      </main>
    );
  }

  if (error || !rental) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-sm text-red-600">{error || "Rental not found"}</p>
        <Link className="mt-4 inline-block text-blue-600 hover:underline" to="/search-rentals">
          Back to search
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <Link className="text-sm text-blue-600 hover:underline" to="/search-rentals">
        ← Back to search
      </Link>

      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <RentalHeader rental={rental} ratingSummary={ratingSummary} />
        <DescriptionBlock description={rental.description} />
        <RentalFacts rental={rental} />

        <div className="mt-6">
          <h2 className="text-sm font-semibold text-gray-900">Location</h2>
          <MiniRentalMap
            className="mt-2"
            latitude={rental.latitude}
            longitude={rental.longitude}
            width={800}
            height={280}
            zoom={15}
          />
        </div>

        <RatingWidget
          isAuthed={isAuthed}
          myRating={myRating}
          saving={savingRating}
          error={ratingError}
          onSubmit={submitRating}
        />
      </div>
    </main>
  );
}

