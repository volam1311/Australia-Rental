# Aussie Rentals (CAB230)

A student demo rental-search app: React + Vite client, Express + Knex + MySQL API, and the official CAB230 API test suite.

> **Demo data only.** Listings and ratings are sample data for educational purposes, not a real marketplace.

## Repository layout

| Folder | What it is |
|--------|------------|
| `client/` | React 19 + Vite + Tailwind front end |
| `server/` | Express 5 API over HTTPS (port 3000), Knex + MySQL, Swagger UI at `/docs` |
| `rentalapi-tests/` | Jest integration tests for the API (hits `https://localhost:3000`) |
| `PLAN.md` | Living improvement roadmap |

## Running locally

### 1. Database

Import `server/dump.sql` into MySQL (it creates the `rentals` database). The dump is not committed; get it from the course materials.

### 2. Server

```bash
cd server
cp .env.example .env        # fill in DB credentials and JWT_SECRET
# Self-signed HTTPS certs (not committed):
openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 365 -subj "/CN=localhost"
npm install
npm run dev
```

### 3. Client

```bash
cd client
cp .env.example .env.local  # VITE_API_URL=https://localhost:3000
npm install
npm run dev                 # http://localhost:5173
```

Open `https://localhost:3000/docs` once in the browser and accept the self-signed certificate, otherwise client requests will fail.

### 4. API tests

Set `ENABLE_DEBUG_ROUTES=true` in `server/.env` (the suite wipes ratings and logs in via debug routes), start the server, then:

```bash
cd rentalapi-tests
npm install
npm test
```

## Environment variables

### `server/.env`

| Variable | Purpose |
|----------|---------|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `JWT_SECRET` | Signing secret for login tokens |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | Global per-IP rate limit; over the limit returns `429` JSON. Default is high (10000 per 10 min) so the test suite is not throttled |
| `ENABLE_DEBUG_ROUTES` | `true` enables `POST /ratings/debugEraseRatings` and `POST /user/debugLogin` (needed by tests; keep `false` otherwise, they return 404) |
| `CORS_ORIGIN` | Comma-separated browser origins allowed by CORS (default `http://localhost:5173`). Requests with no `Origin` header (curl, tests) are unaffected |
| `OPENROUTER_API` | OpenRouter API key for AI features. **Server-side only, never commit.** |
| `OPENROUTER_MODEL` | Model id, default `nvidia/nemotron-3-ultra-550b-a55b:free` |
| `OPENROUTER_BASE_URL` | Optional, default `https://openrouter.ai/api/v1` |

### `client/.env.local`

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Base URL of the API, default `https://localhost:3000` |
