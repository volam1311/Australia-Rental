import { rateLimit } from "express-rate-limit";

// Define the rate limit window and 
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
      .type("html")
      .send("Too many requests, please try again later.");
  },
});
