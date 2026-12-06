import * as favouriteService from "../services/favouriteServices.js";
import { rejectAnyQuery } from "../utils/validationUtil.js";

const NO_RENTAL_MESSAGE = "No rental exists with this ID.";
const NOT_FAVOURITE_MESSAGE = "This rental is not in your favourites.";

// Parse the :rentalId route param; returns null if it is not an integer
function parseRentalId(value) {
  const rentalId = Number(value);
  return Number.isInteger(rentalId) ? rentalId : null;
}

// List the logged-in user's favourite rentals
export async function listFavourites(req, res) {
  if (!rejectAnyQuery(req.query, res)) {
    return;
  }
  const data = await favouriteService.getUserFavourites(req.user.email);
  res.json({ data });
}

// Add a rental to the logged-in user's favourites (idempotent)
export async function addFavourite(req, res) {
  if (!rejectAnyQuery(req.query, res)) {
    return;
  }
  const rentalId = parseRentalId(req.params.rentalId);
  if (rentalId === null || !(await favouriteService.rentalExists(rentalId))) {
    return res.status(404).json({ error: true, message: NO_RENTAL_MESSAGE });
  }
  await favouriteService.addFavourite(req.user.email, rentalId);
  res.status(200).json({ message: "Added to favourites." });
}

// Remove a rental from the logged-in user's favourites
export async function removeFavourite(req, res) {
  if (!rejectAnyQuery(req.query, res)) {
    return;
  }
  const rentalId = parseRentalId(req.params.rentalId);
  if (rentalId === null) {
    return res.status(404).json({ error: true, message: NOT_FAVOURITE_MESSAGE });
  }
  const deleted = await favouriteService.removeFavourite(req.user.email, rentalId);
  if (!deleted) {
    return res.status(404).json({ error: true, message: NOT_FAVOURITE_MESSAGE });
  }
  res.status(200).json({ message: "Removed from favourites." });
}
