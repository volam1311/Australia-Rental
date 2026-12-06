import {Router} from "express";
import * as userController from "../controllers/userController.js";
import asyncHandler from "../utils/asyncHandler.js";
import {requireAuth,optionalAuth} from "../middleware/authMiddleware.js";
import { requireDebugRoutes } from "../middleware/debugRouteMiddleware.js";
import loginRateLimit from "../middleware/loginRateLimit.js";

const router = Router();

// Routes for user API endpoints
// loginRateLimit counts failed attempts per IP across /login and /debugLogin.
// On /debugLogin it runs after requireDebugRoutes so a disabled route's 404 is not counted.
router.post("/register", asyncHandler(userController.register));
router.post("/login", loginRateLimit, asyncHandler(userController.login));
router.post("/debugLogin", requireDebugRoutes, loginRateLimit, asyncHandler(userController.debugLogin));
router.get("/:email/profile", optionalAuth, asyncHandler(userController.getProfile));
router.put("/:email/profile", requireAuth, asyncHandler(userController.updateProfile));

export default router;