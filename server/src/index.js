import Router from "express";
import rentalRoute from "./routes/rentalRoute.js";
import userRoute from "./routes/userRoute.js";
import ratingRoute from "./routes/ratingRoute.js";
const router = Router();

router.use("/rentals", rentalRoute);
router.use("/user", userRoute);
router.use("/ratings",ratingRoute);
export default router;