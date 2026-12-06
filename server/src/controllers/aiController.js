import * as aiService from "../services/aiService.js";
import { AiServiceError } from "../services/openRouterClient.js";
import * as semanticSearchService from "../services/semanticSearchService.js";

const NO_RENTAL_MESSAGE = "No rental exists with this ID.";

function sendError(res, status, message) {
  return res.status(status).json({ error: true, message });
}

// Run an AI service call; upstream/model failures become JSON 502/503 responses.
async function runAi(res, work) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof AiServiceError) {
      sendError(res, error.status, error.message);
      return null;
    }
    throw error;
  }
}

// Same rule as GET /rentals/:id: a non-integer id is treated as a missing rental.
function parseRentalId(req, res) {
  const rentalId = Number(req.params.id);
  if (!Number.isInteger(rentalId)) {
    sendError(res, 404, NO_RENTAL_MESSAGE);
    return null;
  }
  return rentalId;
}

// POST /ai/parse-search  { query } -> { filters, vibe, mock? }
export async function parseSearch(req, res) {
  const query = req.body?.query;
  if (typeof query !== "string" || query.trim().length < 1 || query.trim().length > 500) {
    return sendError(
      res,
      400,
      "Request body must include 'query': a string of 1-500 characters."
    );
  }

  const result = await runAi(res, () => aiService.parseSearch(query.trim()));
  if (result) {
    res.json(result);
  }
}

// POST /ai/search  { query: 1-500 chars, limit?: 1-12 }
//   -> { filters, vibe, matches: [{ id, score, rental }], matchesStatus, mock? }
export async function unifiedSearch(req, res) {
  const query = req.body?.query;
  if (typeof query !== "string" || query.trim().length < 1 || query.trim().length > 500) {
    return sendError(
      res,
      400,
      "Request body must include 'query': a string of 1-500 characters."
    );
  }

  const limit = req.body?.limit === undefined ? 6 : req.body.limit;
  if (!Number.isInteger(limit) || limit < 1 || limit > 12) {
    return sendError(res, 400, "'limit' must be an integer from 1 to 12.");
  }

  const result = await runAi(res, () => semanticSearchService.unifiedSearch(query.trim(), limit));
  if (result) {
    res.json(result);
  }
}

// POST /ai/summarise-rental/:id -> { id, bullets, mock? }
export async function summariseRental(req, res) {
  const rentalId = parseRentalId(req, res);
  if (rentalId === null) {
    return;
  }

  const result = await runAi(res, () => aiService.summariseRental(rentalId));
  if (res.headersSent) {
    return;
  }
  if (!result) {
    return sendError(res, 404, NO_RENTAL_MESSAGE);
  }
  res.json(result);
}

// POST /ai/compare-rentals  { ids: [2-3 unique ints] } -> { listings, tradeOffs, bestFor, mock? }
export async function compareRentals(req, res) {
  const ids = req.body?.ids;
  const invalidIdsMessage =
    "Request body must include 'ids': an array of 2-3 unique integer rental IDs.";

  if (!Array.isArray(ids) || ids.length < 2 || ids.length > 3) {
    return sendError(res, 400, invalidIdsMessage);
  }
  const parsedIds = ids.map((id) =>
    typeof id === "number" || (typeof id === "string" && /^\d+$/.test(id.trim())) ? Number(id) : NaN
  );
  if (
    parsedIds.some((id) => !Number.isInteger(id) || id < 0) ||
    new Set(parsedIds).size !== parsedIds.length
  ) {
    return sendError(res, 400, invalidIdsMessage);
  }

  const result = await runAi(res, () => aiService.compareRentals(parsedIds));
  if (!result) {
    return;
  }
  if (result.missingId !== undefined) {
    return sendError(res, 404, `No rental exists with ID ${result.missingId}.`);
  }
  res.json(result);
}

// POST /ai/draft-rating-comment/:id (auth)  { rating: 1-5 } -> { comment, mock? }
export async function draftRatingComment(req, res) {
  const rentalId = parseRentalId(req, res);
  if (rentalId === null) {
    return;
  }

  const rating = req.body?.rating;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return sendError(res, 400, "Request body must include 'rating': an integer from 1 to 5.");
  }

  const result = await runAi(res, () => aiService.draftRatingComment(rentalId, rating));
  if (res.headersSent) {
    return;
  }
  if (!result) {
    return sendError(res, 404, NO_RENTAL_MESSAGE);
  }
  res.json(result);
}

// POST /ai/semantic-search  { query: 1-300 chars, limit?: 1-20 } -> { results, mock?, rerank? }
export async function semanticSearch(req, res) {
  const query = req.body?.query;
  if (typeof query !== "string" || query.trim().length < 1 || query.trim().length > 300) {
    return sendError(
      res,
      400,
      "Request body must include 'query': a string of 1-300 characters."
    );
  }

  const limit = req.body?.limit === undefined ? 10 : req.body.limit;
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    return sendError(res, 400, "'limit' must be an integer from 1 to 20.");
  }

  const result = await runAi(res, () => semanticSearchService.semanticSearch(query.trim(), limit));
  if (result) {
    res.json(result);
  }
}
