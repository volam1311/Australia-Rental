import { rateLimit } from "express-rate-limit";

const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000;
const limit = Number(process.env.RATE_LIMIT_MAX) || 100;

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
