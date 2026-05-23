import Router from "express";

import rentalRoute from "./routes/rentalRoute.js";

const router = Router();

router.use("/rentals", rentalRoute);

export default router;