import { Router } from "express";
import * as favouriteController from "../controllers/favouriteController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();

// Routes for favourite API endpoints (all require a logged-in user)
router.get("/", requireAuth, asyncHandler(favouriteController.listFavourites));
router.put("/:rentalId", requireAuth, asyncHandler(favouriteController.addFavourite));
router.delete("/:rentalId", requireAuth, asyncHandler(favouriteController.removeFavourite));

export default router;
