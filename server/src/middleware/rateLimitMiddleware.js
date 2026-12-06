import { rateLimit } from "express-rate-limit";

// Define the rate limit window and max requests per window.
// The default is deliberately high: rentalapi-tests fires hundreds of requests in one run.
const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000;
const limit = Number(process.env.RATE_LIMIT_MAX) || 10000;

// Define the rate limit middleware
export default rateLimit({
  windowMs,
  limit,
  standardHeaders: false,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json({ error: true, message: "Too many requests, please try again later." });
  },
});
