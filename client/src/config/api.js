// Base URL of the Express API. Set VITE_API_URL in client/.env.local.
export const API_URL = (import.meta.env.VITE_API_URL || "https://localhost:3000").replace(/\/+$/, "");
