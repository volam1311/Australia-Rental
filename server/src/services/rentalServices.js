import db from "../config/database.js";
import {formatAverageRating,formatReviewRow} from "../utils/ratingFormat.js";

// Subquery to gey the average rating 
function ratingsSubquery() {
  return db("ratings")
    .select("rentalId")
    .avg("rating as averageRating")
    .count("id as numRatings")
    .groupBy("rentalId")
    .as("ratingStats");
}

// Select the rentals with the rating stats
export function selectRentalWithRatingStats() {
  return db("data")
    .leftJoin(ratingsSubquery(), "data.id", "ratingStats.rentalId")
    .select("data.*", "ratingStats.averageRating", "ratingStats.numRatings");
}

// Map the search row to the search response
export function mapSearchRow(row) {
  return {
    id: row.id,
    title: row.title,
    rent: row.rent,
    propertyType: row.propertyType,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    postcode: row.postcode,
    state: row.state,
    suburb: row.suburb,
    bathrooms: row.bathrooms,
    bedrooms: row.bedrooms,
    parkingSpaces: row.parkingSpaces,
    averageRating: formatAverageRating(row.averageRating),
    numRatings: Number(row.numRatings || 0),
  };
}

// Map the detail row to the detail response
function mapDetailRow(row, reviews) {
  return {
    title: row.title,
    rent: row.rent,
    description: row.description,
    propertyType: row.propertyType,
    locality: row.locality,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    postcode: row.postcode,
    state: row.state,
    streetAddress: row.streetAddress,
    suburb: row.suburb,
    bathrooms: row.bathrooms,
    bedrooms: row.bedrooms,
    parkingSpaces: row.parkingSpaces,
    agencyName: row.agencyName,
    amenities: row.amenities,
    averageRating: formatAverageRating(row.averageRating),
    numRatings: Number(row.numRatings || 0),
    reviews,
  };
}

// Apply the /rentals/search filters to a query built on selectRentalWithRatingStats()
// (the rating filters need the ratingStats join). Shared by searchRentals and the
// filter-aware semantic matching in semanticSearchService, so both use the same semantics.
export function applySearchFilters(baseQuery, filters) {
  let query = baseQuery;

  if (filters.suburb !== undefined) {
    query = query.where("data.suburb", filters.suburb);
  }
  if (filters.state !== undefined) {
    query = query.where("data.state", filters.state);
  }
  if (filters.postcode !== undefined) {
    query = query.where("data.postcode", filters.postcode);
  }
  if (filters.minimumRent !== undefined) {
    query = query.where("data.rent", ">=", filters.minimumRent);
  }
  if (filters.maximumRent !== undefined) {
    query = query.where("data.rent", "<=", filters.maximumRent);
  }
  if (filters.minimumBathrooms !== undefined) {
    query = query.where("data.bathrooms", ">=", filters.minimumBathrooms);
  }
  if (filters.maximumBathrooms !== undefined) {
    query = query.where("data.bathrooms", "<=", filters.maximumBathrooms);
  }
  if (filters.minimumBedrooms !== undefined) {
    query = query.where("data.bedrooms", ">=", filters.minimumBedrooms);
  }
  if (filters.maximumBedrooms !== undefined) {
    query = query.where("data.bedrooms", "<=", filters.maximumBedrooms);
  }
  if (filters.minimumParking !== undefined) {
    query = query.where("data.parkingSpaces", ">=", filters.minimumParking);
  }
  if (filters.maximumParking !== undefined) {
    query = query.where("data.parkingSpaces", "<=", filters.maximumParking);
  }
  if (filters.propertyTypes !== undefined) {
    query = query.whereIn("data.propertyType", filters.propertyTypes);
  }
  if (filters.minimumRating !== undefined) {
    query = query.where((qb) => {
      qb.where("ratingStats.averageRating", ">=", filters.minimumRating);
      if (filters.minimumRating <= 0) {
        qb.orWhereNull("ratingStats.averageRating");
      }
    });
  }
  if (filters.maximumRating !== undefined) {
    query = query.where((qb) => {
      qb.where("ratingStats.averageRating", "<=", filters.maximumRating).orWhereNull(
        "ratingStats.averageRating"
      );
    });
  }

  return query;
}

function buildSearchQuery(filters) {
  return applySearchFilters(selectRentalWithRatingStats(), filters);
}

// Get all the states from the database
export async function getStates() {
  const states = await db("data").distinct("state").orderBy("state", "asc");
  return states.map((row) => row.state);
}

// Get all the property types from the database
export async function getPropertyTypes() {
  const types = await db("data")
    .distinct("propertyType")
    .orderBy("propertyType", "asc");
  return types.map((row) => row.propertyType);
}

// Search for rentals with search filters and pagination
export async function searchRentals(filters, sortBy, sortOrder, page, perPage) {
  let searchQuery = buildSearchQuery(filters);
  const sortColumn =
    sortBy === "averageRating" || sortBy === "numRatings"
      ? sortBy
      : `data.${sortBy}`;

  searchQuery = searchQuery.orderBy(sortColumn, sortOrder);

  const countResult = await searchQuery
    .clone()
    .clearSelect()
    .clearOrder()
    .count({ count: "data.id" })
    .first();

  const total = Number(countResult.count);
  const rows = await searchQuery.limit(perPage).offset((page - 1) * perPage);

  return {
    data: rows.map(mapSearchRow),
    total,
  };
}

// Get a rental by ID
export async function getRentalById(rentalId) {
  const rental = await selectRentalWithRatingStats()
    .where("data.id", rentalId)
    .first();

  if (!rental) {
    return null;
  }

  const reviewRows = await db("ratings")
    .where("rentalId", rentalId)
    .orderBy("dateTime", "asc")
    .orderBy("id", "asc");

  return mapDetailRow(rental, reviewRows.map(formatReviewRow));
}

// Get up to `limit` rentals similar to the given rental: same suburb or same
// state, bedrooms within +/-1 and rent within +/-25%, excluding the rental
// itself. Same-suburb matches come first, then the closest rent, then id.
// Returns null if the rental does not exist.
export async function getSimilarRentals(rentalId, limit = 6) {
  const target = await db("data")
    .select("id", "suburb", "state", "bedrooms", "rent")
    .where("id", rentalId)
    .first();

  if (!target) {
    return null;
  }

  const rows = await selectRentalWithRatingStats()
    .whereNot("data.id", target.id)
    .where((qb) => {
      qb.where("data.suburb", target.suburb).orWhere("data.state", target.state);
    })
    .whereBetween("data.bedrooms", [target.bedrooms - 1, target.bedrooms + 1])
    .whereBetween("data.rent", [target.rent * 0.75, target.rent * 1.25])
    .orderByRaw(
      "CASE WHEN data.suburb = ? AND data.state = ? THEN 0 ELSE 1 END ASC",
      [target.suburb, target.state]
    )
    .orderByRaw("ABS(data.rent - ?) ASC", [target.rent])
    .orderBy("data.id", "asc")
    .limit(limit);

  return rows.map(mapSearchRow);
}
