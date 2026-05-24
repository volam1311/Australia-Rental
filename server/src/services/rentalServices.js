import db from "../config/database.js";
import {formatAverageRating,formatReviewRow} from "../utils/ratingFormat.js";

// Subquery for the ratings
function ratingsSubquery() {
  return db("ratings")
    .select("rentalId")
    .select(db.raw("ROUND(AVG(rating), 2) as averageRating"))
    .count("id as numRatings")
    .groupBy("rentalId")
    .as("ratingStats");
}

// Map the search row to the search response
function mapSearchRow(row) {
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

// Build the search query with search filters.
function buildSearchQuery(filters) {
  const stats = ratingsSubquery();
  let query = db("data")
    .leftJoin(stats, "data.id", "ratingStats.rentalId")
    .select(
      "data.*",
      db.raw("COALESCE(ratingStats.averageRating, NULL) as averageRating"),
      db.raw("COALESCE(ratingStats.numRatings, 0) as numRatings")
    );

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
    query = query.whereRaw("COALESCE(ratingStats.averageRating, 0) >= ?", [
      filters.minimumRating,
    ]);
  }
  if (filters.maximumRating !== undefined) {
    query = query.whereRaw("COALESCE(ratingStats.averageRating, 0) <= ?", [
      filters.maximumRating,
    ]);
  }

  return query;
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
  const stats = ratingsSubquery();
  const rental = await db("data")
    .leftJoin(stats, "data.id", "ratingStats.rentalId")
    .select(
      "data.*",
      db.raw("COALESCE(ratingStats.averageRating, NULL) as averageRating"),
      db.raw("COALESCE(ratingStats.numRatings, 0) as numRatings")
    )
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
