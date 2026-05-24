import db from "../config/database.js";
import {formatRatingRow, formatUserRatingRow} from "../utils/ratingFormat.js";

export async function eraseAllRatings() {
    await db("ratings").del();
}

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

export async function getUserRatingForRental(userEmail, rentalId)
{
    const rating = await db("ratings")
    .where({rentalId, userEmail})
    .first();

    return rating ? formatRatingRow(rating) : null;
}

export async function rentalExists(rentalId)
{
    const rental = await db("data").where("id", rentalId).first();
    return Boolean(rental);
}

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