import { API_URL } from "../config/api";

export const NETWORK_ERROR_MESSAGE = "Could not reach the server.";

/**
 * Small wrapper around fetch for the Aussie Rentals API.
 *
 * - `path` must start with "/" and may include a query string.
 * - Sends `body` as JSON and `token` as a Bearer Authorization header.
 * - Resolves with the parsed JSON payload (or null for an empty/non-JSON body).
 * - On a non-2xx response, throws an Error whose message is the API's `message`
 *   (fallback `Request failed (status)`), with `.status` and `.payload` attached.
 * - On a network failure, throws `Error("Could not reach the server.")`.
 * - AbortError is rethrown unchanged so callers can ignore aborted requests.
 */
export async function apiFetch(path, { method = "GET", body, token, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    const networkError = new Error(NETWORK_ERROR_MESSAGE);
    networkError.cause = err;
    throw networkError;
  }

  let payload = null;
  try {
    const text = await res.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    payload = null;
  }

  if (!res.ok) {
    const message =
      payload && typeof payload.message === "string" && payload.message
        ? payload.message
        : `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}
