import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import RentalHeader from "../components/rentals/RentalHeader";
import DescriptionBlock from "../components/rentals/DescriptionBlock";
import RentalFacts from "../components/rentals/RentalFacts";
import RatingWidget from "../components/ratings/RatingWidget";
import MiniRentalMap from "../components/rentals/MiniRentalMap";
import { apiFetch } from "../utils/apiFetch";
import SummarisePanel from "../components/ai/SummarisePanel";
import AddToCompareButton from "../components/ai/AddToCompareButton";
import CompareTray from "../components/ai/CompareTray";


export default function RentalDetail() {
  const { id } = useParams();
  const { isAuthed, token } = useAuth();

  const [rental, setRental] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [myRating, setMyRating] = useState(null);
  const [myComment, setMyComment] = useState("");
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
        let data;
        try {
          data = await apiFetch(`/rentals/${encodeURIComponent(id)}`);
        } catch (err) {
          if (err?.status === 404) throw new Error("Rental not found.");
          throw err;
        }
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
        setMyComment("");
        return;
      }
      const numericId = Number(id);
      if (!id || !Number.isInteger(numericId) || numericId <= 0) {
        setMyRating(null);
        setMyComment("");
        return;
      }
      try {
        const payload = await apiFetch(`/ratings/rentals/${encodeURIComponent(id)}`, {
          token,
        });
        if (!alive) return;
        setMyRating(payload?.rating ?? null);
        setMyComment(typeof payload?.comment === "string" ? payload.comment : "");
      } catch {
        if (!alive) return;
        setMyRating(null);
        setMyComment("");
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

  async function submitRating(next, comment = "") {
    setSavingRating(true);
    setRatingError("");
    try {
      // comment is optional (1-2000 chars); omit it when empty.
      const body = comment ? { rating: next, comment } : { rating: next };
      await apiFetch(`/ratings/rentals/${encodeURIComponent(id)}`, {
        method: "POST",
        token,
        body,
      });
      setMyRating(next);
      if (comment) setMyComment(comment);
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

      <CompareTray className="mt-4" />

      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <RentalHeader rental={rental} ratingSummary={ratingSummary} />
        <div className="mt-3">
          <AddToCompareButton rental={{ id: Number(id), title: rental.title }} />
        </div>
        <DescriptionBlock description={rental.description} />
        <RentalFacts rental={rental} />
        <SummarisePanel key={id} rentalId={id} />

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
          key={id}
          rentalId={id}
          isAuthed={isAuthed}
          myRating={myRating}
          myComment={myComment}
          saving={savingRating}
          error={ratingError}
          onSubmit={submitRating}
        />
      </div>
    </main>
  );
}

