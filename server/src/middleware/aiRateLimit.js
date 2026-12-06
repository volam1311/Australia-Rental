import { rateLimit } from "express-rate-limit";

// Stricter limit for /ai/*: each request can trigger a paid/free-tier model call.
// Applied in addition to the global limiter in app.js.
const windowMs = Number(process.env.AI_RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000;
const limit = Number(process.env.AI_RATE_LIMIT_MAX) || 20;

export default rateLimit({
  windowMs,
  limit,
  standardHeaders: false,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json({ error: true, message: "Too many AI requests, please try again later." });
  },
});
