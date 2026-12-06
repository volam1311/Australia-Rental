import { Router } from "express";
import rentalRoute from "./routes/rentalRoute.js";
import userRoute from "./routes/userRoute.js";
import ratingRoute from "./routes/ratingRoute.js";
import aiRoute from "./routes/aiRoute.js";
import favouriteRoute from "./routes/favouriteRoute.js";

// Create a router
const router = Router();

// Routes for API endpoints in the application
router.use("/rentals", rentalRoute);
router.use("/user", userRoute);
router.use("/ratings",ratingRoute);
router.use("/ai", aiRoute);
router.use("/favourites", favouriteRoute);

export default router;