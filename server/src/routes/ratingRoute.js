import {Router} from "express";
import * as ratingController from "../controllers/ratingControllers.js";
import {requireAuth} from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import {requireDebugRoutes} from "../middleware/debugRouteMiddleware.js";

const router = Router();

// Routes for rating API endpoints
router.post("/debugEraseRatings", requireDebugRoutes, asyncHandler(ratingController.debugEraseRatings));
router.get("/",requireAuth, asyncHandler(ratingController.listUserRatings));
router.get("/with-rentals", requireAuth, asyncHandler(ratingController.listUserRatingsWithRentals));
router.get("/rentals/:id",requireAuth, asyncHandler(ratingController.getRentalRating));
router.post("/rentals/:id",requireAuth, asyncHandler(ratingController.postRentalRating));
router.delete("/rentals/:id", requireAuth, asyncHandler(ratingController.deleteRentalRating));

export default router;