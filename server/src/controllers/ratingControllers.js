import * as ratingService from "../services/ratingServices.js";
import {buildPagination, parsePage} from "../utils/paginationUtil.js";
import {rejectAnyQuery} from "../utils/validationUtil.js";

// Erase all ratings from the database
export async function debugEraseRatings(req,res){
    await ratingService.eraseAllRatings();
    res.json({message: "All ratings successfully erased."});
}

// List all the ratings for a user with pagination
export async function listUserRatings(req,res){
    const allowed = new Set(["page"])
    const unknown = Object.keys(req.query).filter((key) => !allowed.has(key));
    if (unknown.length > 0){
        return res.status(400).json({
            error: true,
            message: `Invalid query parameters: ${unknown.join(", ")}. Query parameters are not permitted.`,
        });
    }
    const page = parsePage(req.query, res);
    if (page === null){
        return;
    }
    const perPage = 20;
    const {data, total} = await ratingService.getUserRating(req.user.email, page, perPage);
    res.json({data, pagination: buildPagination(total, page, perPage)});
}

// Get a rating for a specific rental by user
export async function getRentalRating(req,res){
    if(!rejectAnyQuery(req.query,res)){
        return;
    }
    const rentalId = Number(req.params.id);
    const rating = await ratingService.getUserRatingForRental(req.user.email, rentalId);
    if(!rating){
        return res.status(404).json({
            error: true,
            message:"No rating exists with this rental ID."
        })
    }
    res.json(rating);
}

// Post a rating for a specific rental by user
export async function postRentalRating(req,res){
    const rentalId = Number(req.params.id);
    if(!(await ratingService.rentalExists(rentalId))){
        return res.status(404).json({
            error: true,
            message:"No rental exists with this ID."
        })
    }
    const {rating, comment} = req.body || {};
    if(!Number.isInteger(rating) || rating < 1 || rating > 5){
        return res.status(400).json({
            error: true,
            message:"Invalid rating. Rating must be an integer value between 1 and 5."
        })
    }
    if (comment !== undefined)
    {
        if (typeof comment !== "string" || comment.length < 1 || comment.length >2000){
            return res.status(400).json({
            error: true,
            message: "Invalid comment parameter. Comment must be a string 1-2000 characters long."
        })
    }
    }
    const saved = await ratingService.upsertRating(req.user.email, rentalId, rating, comment);
    res.status(201).json(saved);
}

// List the user's ratings with a summary of each rated rental (same validation and pagination as GET /ratings)
export async function listUserRatingsWithRentals(req,res){
    const allowed = new Set(["page"])
    const unknown = Object.keys(req.query).filter((key) => !allowed.has(key));
    if (unknown.length > 0){
        return res.status(400).json({
            error: true,
            message: `Invalid query parameters: ${unknown.join(", ")}. Query parameters are not permitted.`,
        });
    }
    const page = parsePage(req.query, res);
    if (page === null){
        return;
    }
    const perPage = 20;
    const {data, total} = await ratingService.getUserRatingsWithRentals(req.user.email, page, perPage);
    res.json({data, pagination: buildPagination(total, page, perPage)});
}

// Delete the user's rating for a specific rental
export async function deleteRentalRating(req,res){
    if(!rejectAnyQuery(req.query,res)){
        return;
    }
    const rentalId = Number(req.params.id);
    if(!Number.isInteger(rentalId) || !(await ratingService.rentalExists(rentalId))){
        return res.status(404).json({
            error: true,
            message:"No rental exists with this ID."
        })
    }
    const deleted = await ratingService.deleteUserRatingForRental(req.user.email, rentalId);
    if(!deleted){
        return res.status(404).json({
            error: true,
            message:"No rating found for this rental."
        })
    }
    res.json({message: "Rating deleted."});
}



