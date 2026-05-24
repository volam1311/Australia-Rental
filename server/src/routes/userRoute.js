import {Router} from "express";
import * as userController from "../controllers/userController.js";
import asyncHandler from "../utils/asyncHandler.js";
import {requireAuth,optionalAuth} from "../middleware/authMiddleware.js";

const router = Router();

// Routes for user API endpoints
router.post("/register", asyncHandler(userController.register));
router.post("/login", asyncHandler(userController.login));
router.post("/debugLogin", asyncHandler(userController.debugLogin));
router.get("/:email/profile", optionalAuth, asyncHandler(userController.getProfile));
router.put("/:email/profile", requireAuth, asyncHandler(userController.updateProfile));

export default router;