import "dotenv/config";
import express from "express"
import cors from "cors"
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
const PORT = 3000

// Read the SSL cerificates and key files
const sslOptions = {
  key: fs.readFileSync(path.join(__dirname, "key.pem")),
  cert: fs.readFileSync(path.join(__dirname, "cert.pem")),
}

// Middleware
app.use(express.json())
app.use(express.urlencoded({ extended: false }))
app.use(cors())

// Swagger documentation in /docs
app.use('/docs',swaggerUi.serve)
app.get('/docs',swaggerUi.setup(swaggerDocument))
app.use(rateLimitMiddleware)
app.use(apiRouter)

// Start the server with HTTPS
https.createServer(sslOptions, app).listen(PORT, () => {
  console.log(`Server is running at https://localhost:${PORT}`)
})