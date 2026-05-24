import {Router} from "express";
import * as ratingController from "../controllers/ratingControllers.js";
import {requireAuth} from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();

// Routes for rating API endpoints
router.post("/debugEraseRatings", asyncHandler(ratingController.debugEraseRatings));
router.get("/",requireAuth, asyncHandler(ratingController.listUserRatings));
router.get("/rentals/:id",requireAuth, asyncHandler(ratingController.getRentalRating));
router.post("/rentals/:id",requireAuth, asyncHandler(ratingController.postRentalRating));

export default router;