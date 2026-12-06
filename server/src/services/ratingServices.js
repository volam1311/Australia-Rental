import db from "../config/database.js";
import {formatRatingRow, formatUserRatingRow} from "../utils/ratingFormat.js";

// Erase all ratings from the database
export async function eraseAllRatings() {
    await db("ratings").del();
}

// Get all the ratings for user and pagination
export async function getUserRating(userEmail, page, perPage){
    const baseQuery = db("ratings").where("userEmail", userEmail);
    const countResult = await baseQuery.clone().count({count: "id"}).first();
    const total = Number(countResult.count);

    const rows = await baseQuery
    .orderBy("dateTime", "desc")
    .limit(perPage)
    .offset((page - 1) * perPage);

    return {
        data: rows.map(formatUserRatingRow),
        total,
    };
}

// Get a rating for a specific rental by user
export async function getUserRatingForRental(userEmail, rentalId)
{
    const rating = await db("ratings")
    .where({rentalId, userEmail})
    .first();

    return rating ? formatRatingRow(rating) : null;
}

// Check if a rental exists
export async function rentalExists(rentalId)
{
    const rental = await db("data").where("id", rentalId).first();
    return Boolean(rental);
}

// Upsert a rating for a specific rental by user. If the rating already exists, update it, otherwise insert a new one.
export async function upsertRating(userEmail, rentalId, rating, comment)
{
    const now = new Date();
    const existing = await db("ratings")
    .where({rentalId, userEmail})
    .first();

    const row = {rentalId, userEmail, rating, comment: comment ?? null, dateTime: now}
    if (existing){
        await db("ratings").where({id: existing.id}).update(row);
    } else {
        await db("ratings").insert(row);
    }
    const saved = await db("ratings")
        .where({rentalId, userEmail})
        .first();

    return formatRatingRow(saved);
}

// Get the user's ratings joined with a summary of each rental, paginated (single joined query for the rows)
export async function getUserRatingsWithRentals(userEmail, page, perPage){
    const baseQuery = db("ratings")
    .join("data", "data.id", "ratings.rentalId")
    .where("ratings.userEmail", userEmail);
    const countResult = await baseQuery.clone().count({count: "ratings.id"}).first();
    const total = Number(countResult.count);

    const rows = await baseQuery
    .select(
        "ratings.rentalId",
        "ratings.rating",
        "ratings.comment",
        "ratings.dateTime",
        "data.title as rentalTitle",
        "data.suburb as rentalSuburb",
        "data.state as rentalState",
        "data.rent as rentalRent",
        "data.propertyType as rentalPropertyType",
    )
    .orderBy("ratings.dateTime", "desc")
    .limit(perPage)
    .offset((page - 1) * perPage);

    return {
        data: rows.map((row) => ({
            ...formatUserRatingRow(row),
            rental: {
                id: row.rentalId,
                title: row.rentalTitle,
                suburb: row.rentalSuburb,
                state: row.rentalState,
                rent: row.rentalRent,
                propertyType: row.rentalPropertyType,
            },
        })),
        total,
    };
}

// Delete the user's rating for a specific rental. Returns true if a row was deleted.
export async function deleteUserRatingForRental(userEmail, rentalId){
    const count = await db("ratings")
    .where({rentalId, userEmail})
    .del();
    return count > 0;
}