import Router from "express";
import rentalRoute from "./routes/rentalRoute.js";
import userRoute from "./routes/userRoute.js";

const router = Router();

router.use("/rentals", rentalRoute);
router.use("/user", userRoute);
export default router;