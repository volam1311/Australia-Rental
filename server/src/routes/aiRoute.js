import { Router } from "express";
import * as aiController from "../controllers/aiController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import aiRateLimit from "../middleware/aiRateLimit.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();

// Every /ai request counts against the stricter AI limit.
router.use(aiRateLimit);

// Routes for AI helper endpoints (Phase 4)
router.post("/parse-search", asyncHandler(aiController.parseSearch));
router.post("/search", asyncHandler(aiController.unifiedSearch));
router.post("/summarise-rental/:id", asyncHandler(aiController.summariseRental));
router.post("/compare-rentals", asyncHandler(aiController.compareRentals));
router.post("/draft-rating-comment/:id", requireAuth, asyncHandler(aiController.draftRatingComment));
router.post("/semantic-search", asyncHandler(aiController.semanticSearch));

export default router;
