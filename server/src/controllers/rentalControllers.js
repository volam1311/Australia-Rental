import * as rentalService from "../services/rentalServices.js";
import { buildPagination, parsePage } from "../utils/paginationUtil.js";
import {SORTABLE_FIELDS, rejectAnyQuery, parseNonNegativeInt, parseNonNegativeNumber} from "../utils/validationUtil.js";

export const SEARCH_PARAM_KEYS = [
  "suburb",
  "state",
  "postcode",
  "minimumRent",
  "maximumRent",
  "minimumBathrooms",
  "maximumBathrooms",
  "minimumBedrooms",
  "maximumBedrooms",
  "minimumParking",
  "maximumParking",
  "propertyTypes",
  "minimumRating",
  "maximumRating",
  "sortBy",
  "sortOrder",
  "page",
];

// Get all the states from the database
export async function getStates(req, res) {
  if (!rejectAnyQuery(req.query, res)) {
    return;
  }
  res.json(await rentalService.getStates());
}

// Get all the property types from the database
export async function getPropertyTypes(req, res) {
  if (!rejectAnyQuery(req.query, res)) {
    return;
  }
  res.json(await rentalService.getPropertyTypes());
}

// Search for rentals with search filters and pagination
export async function search(req, res) {
  const filters = {};
  const query = req.query;

  for (const key of Object.keys(query)) {
    if (!SEARCH_PARAM_KEYS.includes(key)) {
      return res.status(400).json({
        error: true,
        message: `Invalid query parameters: ${key}. Query parameters are not permitted.`,
      });
    }
  }

  if (query.postcode !== undefined) {
    const postcode = Number(query.postcode);
    if (!Number.isInteger(postcode) || postcode < 0 || postcode > 9999) {
      return res.status(400).json({
        error: true,
        message:
          "Invalid postcode parameter. Must be an integer in the range of 0000-9999.",
      });
    }
    filters.postcode = postcode;
  }

  const intFields = [
    ["minimumRent", "minimumRent"],
    ["maximumRent", "maximumRent"],
    ["minimumBathrooms", "minimumBathrooms"],
    ["maximumBathrooms", "maximumBathrooms"],
    ["minimumBedrooms", "minimumBedrooms"],
    ["maximumBedrooms", "maximumBedrooms"],
    ["minimumParking", "minimumParking"],
    ["maximumParking", "maximumParking"],
  ];

  for (const [queryKey, filterKey] of intFields) {
    const value = parseNonNegativeInt(query[queryKey], queryKey, res);
    if (value === null) {
      return;
    }
    if (value !== undefined) {
      filters[filterKey] = value;
    }
  }

  const minimumRating = parseNonNegativeNumber(
    query.minimumRating,
    "minimumRating",
    res
  );
  if (minimumRating === null) {
    return;
  }
  if (minimumRating !== undefined) {
    filters.minimumRating = minimumRating;
  }

  const maximumRating = parseNonNegativeNumber(
    query.maximumRating,
    "maximumRating",
    res
  );
  if (maximumRating === null) {
    return;
  }
  if (maximumRating !== undefined) {
    filters.maximumRating = maximumRating;
  }

  if (query.state !== undefined) {
    filters.state = query.state;
  }
  if (query.suburb !== undefined) {
    filters.suburb = query.suburb;
  }
  if (query.propertyTypes !== undefined) {
    filters.propertyTypes = Array.isArray(query.propertyTypes)
      ? query.propertyTypes
      : [query.propertyTypes];
  }

  if (query.sortOrder !== undefined && query.sortBy === undefined) {
    return res.status(400).json({
      error: true,
      message: "Invalid sortOrder parameter. sortBy must be specified.",
    });
  }

  if (query.sortBy !== undefined && !SORTABLE_FIELDS.includes(query.sortBy)) {
    return res.status(400).json({
      error: true,
      message:
        "Invalid sortBy parameter. Must refer to a valid sortable property.",
    });
  }

  if (
    query.sortOrder !== undefined &&
    query.sortOrder !== "asc" &&
    query.sortOrder !== "desc"
  ) {
    return res.status(400).json({
      error: true,
      message: "Invalid sortOrder parameter. Must be 'asc' or 'desc'.",
    });
  }

  const page = parsePage(query, res);
  if (page === null) {
    return;
  }

  const perPage = 10;
  const sortBy = query.sortBy || "id";
  const sortOrder = query.sortOrder || "asc";
  const { data, total } = await rentalService.searchRentals(
    filters,
    sortBy,
    sortOrder,
    page,
    perPage
  );

  res.json({
    data,
    pagination: buildPagination(total, page, perPage),
  });
}

// Get a rental by ID
export async function getById(req, res) {
  if (!rejectAnyQuery(req.query, res)) {
    return;
  }

  const rentalId = Number(req.params.id);
  if (!Number.isInteger(rentalId)) {
    return res.status(404).json({
      error: true,
      message: "No rental exists with this ID.",
    });
  }

  const rental = await rentalService.getRentalById(rentalId);
  if (!rental) {
    return res.status(404).json({
      error: true,
      message: "No rental exists with this ID.",
    });
  }

  res.json(rental);
}

// Get up to 6 rentals similar to the given rental
export async function getSimilar(req, res) {
  if (!rejectAnyQuery(req.query, res)) {
    return;
  }

  const rentalId = Number(req.params.id);
  if (!Number.isInteger(rentalId)) {
    return res.status(404).json({
      error: true,
      message: "No rental exists with this ID.",
    });
  }

  const data = await rentalService.getSimilarRentals(rentalId, 6);
  if (!data) {
    return res.status(404).json({
      error: true,
      message: "No rental exists with this ID.",
    });
  }

  res.json({ data });
}
