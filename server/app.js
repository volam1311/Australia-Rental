import "dotenv/config";
import express from "express"
import cors from "cors"
import helmet from "helmet"
import fs from "fs"
import https from "https"
import path from "path"
import { fileURLToPath } from "url"
import swaggerUi from "swagger-ui-express"
import swaggerDocument from './src/docs/rentals-openapi.json' with { type: "json" }
import apiRouter from "./src/index.js"
import rateLimitMiddleware from "./src/middleware/rateLimitMiddleware.js"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
const PORT = Number(process.env.PORT) || 3000

// Never advertise the framework (helmet removes the header too; this is belt and braces).
app.disable("x-powered-by")

// Security headers.
// - contentSecurityPolicy off: this is a JSON API, and Swagger UI at /docs needs
//   inline scripts/styles that helmet's default CSP would block.
// - strictTransportSecurity off: HSTS on localhost would make browsers force the
//   http clients (:5173 dev, :8080 compose) onto https.
// - crossOriginResourcePolicy cross-origin: the SPA on another origin must be able
//   to read API responses (CORS still decides which origins are allowed).
app.use(
  helmet({
    contentSecurityPolicy: false,
    strictTransportSecurity: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
)

// Middleware
app.use(express.json())
app.use(express.urlencoded({ extended: false }))

// CORS: allow only the configured browser origins (comma-separated CORS_ORIGIN).
// Requests without an Origin header (curl, rentalapi-tests) are unaffected.
const corsOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)
app.use(cors({ origin: corsOrigins }))

// Swagger documentation in /docs
app.use('/docs',swaggerUi.serve)
app.get('/docs',swaggerUi.setup(swaggerDocument))
app.use(rateLimitMiddleware)
app.use(apiRouter)

// JSON 404 for any path not handled above
app.use((_req, res) => {
  res.status(404).json({ error: true, message: "Not found" })
})

// Final error handler: always answer with CAB230-style JSON instead of an HTML page
app.use((err, _req, res, next) => {
  if (res.headersSent) {
    return next(err)
  }
  const status = err.status || err.statusCode || 500
  if (status >= 500) {
    console.error(err)
    return res.status(500).json({ error: true, message: "Internal server error" })
  }
  // Client errors raised by middleware, e.g. body-parser on malformed JSON
  const message = err.type === "entity.parse.failed"
    ? "Malformed JSON in request body"
    : (err.expose && err.message) || "Bad request"
  return res.status(status).json({ error: true, message })
})

// Render terminates HTTPS and forwards plain HTTP to $PORT. Locally and in
// Docker the process keeps the self-signed certificate on https://localhost:3000.
if (process.env.RENDER === "true") {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}`)
  })
} else {
  const sslOptions = {
    key: fs.readFileSync(path.join(__dirname, "key.pem")),
    cert: fs.readFileSync(path.join(__dirname, "cert.pem")),
  }
  https.createServer(sslOptions, app).listen(PORT, () => {
    console.log(`Server is running at https://localhost:${PORT}`)
  })
}