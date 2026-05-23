import {Router} from "express";
import * as userController from "../controllers/userController.js";
import asyncHandler from "../utils/asyncHandler.js";
import {requireAuth,optionalAuth} from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", asyncHandler(userController.register));
router.post("/login", asyncHandler(userController.login));
router.post("/debug-login", asyncHandler(userController.debugLogin));
router.get("/profile/:email", asyncHandler(userController.getProfile));
router.put("/profile/:email", asyncHandler(userController.updateProfile));

export default router;