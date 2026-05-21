import { Navigate, useParams } from "react-router-dom";

export default function RedirectRentalFromSearch() {
  const { id } = useParams();
  return <Navigate to={`/rentals/${encodeURIComponent(id || "")}`} replace />;
}

