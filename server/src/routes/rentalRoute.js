import { Router } from "express";
import * as rentalsController from "../controllers/rentalControllers.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();

// Routes for rental API endpoints
router.get("/states", asyncHandler(rentalsController.getStates));
router.get("/property-types", asyncHandler(rentalsController.getPropertyTypes));
router.get("/search", asyncHandler(rentalsController.search));
router.get("/:id/similar", asyncHandler(rentalsController.getSimilar));
router.get("/:id", asyncHandler(rentalsController.getById));

export default router;