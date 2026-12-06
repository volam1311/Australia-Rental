import { rateLimit } from "express-rate-limit";

// Brute-force protection for POST /user/login and POST /user/debugLogin.
// Counts only failed attempts (any 4xx/5xx response) per IP; successful logins
// are not counted (skipSuccessfulRequests). Both routes share one counter.
//
// Default 20 per 15 min: one rentalapi-tests run sends 4 failing login requests
// (2 x 400 missing field, 2 x 401 bad credentials), so 20 leaves room for several
// back-to-back runs from one IP within a window without being throttled.
const windowMs = Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000;
const limit = Number(process.env.LOGIN_RATE_LIMIT_MAX) || 20;

export default rateLimit({
  windowMs,
  limit,
  skipSuccessfulRequests: true,
  standardHeaders: false,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: true,
      message: "Too many failed login attempts, please try again later.",
    });
  },
});
