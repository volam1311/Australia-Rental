import db from "../config/database.js";
import { mapSearchRow, selectRentalWithRatingStats } from "./rentalServices.js";

// Check whether a rental exists
export async function rentalExists(rentalId) {
  const row = await db("data").select("id").where("id", rentalId).first();
  return Boolean(row);
}

// List a user's favourite rentals (search-row shape), newest first
export async function getUserFavourites(email) {
  const rows = await selectRentalWithRatingStats()
    .join("favourites", "favourites.rentalId", "data.id")
    .where("favourites.userEmail", email)
    .orderBy("favourites.createdAt", "desc")
    .orderBy("favourites.id", "desc");
  return rows.map(mapSearchRow);
}

// Add a rental to a user's favourites (no-op if it is already there)
export async function addFavourite(email, rentalId) {
  await db("favourites")
    .insert({ userEmail: email, rentalId })
    .onConflict(["userEmail", "rentalId"])
    .ignore();
}

// Remove a rental from a user's favourites; returns the number of rows deleted
export async function removeFavourite(email, rentalId) {
  return db("favourites")
    .where({ userEmail: email, rentalId })
    .del();
}
