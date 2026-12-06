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

#### Database migrations

After importing the dump, apply the SQL files in `server/migrations/` in order. Right now there is one, which creates the `favourites` table used by `/favourites`:

```bash
cd server
mysql -u <user> -p rentals < migrations/001_favourites.sql
```

The migration is idempotent (`CREATE TABLE IF NOT EXISTS`), so re-running it is safe. Until it is applied, the `/favourites` endpoints return `500`; nothing else depends on it.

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

## API overview

The CAB230 endpoints (`/rentals/*`, `/ratings/*`, `/user/*`) keep the exact behaviour the course test suite asserts. Everything below is additive. Full request, response and error schemas are in Swagger UI at `https://localhost:3000/docs`.

| Endpoint | Auth | What it does |
|----------|------|--------------|
| `GET /rentals/{id}/similar` | No | Up to 6 similar listings (same suburb or state, bedrooms ±1, rent ±25%) |
| `GET /favourites` | Yes | The user's saved rentals, newest first |
| `PUT /favourites/{rentalId}` | Yes | Save a rental (idempotent) |
| `DELETE /favourites/{rentalId}` | Yes | Remove a saved rental |
| `GET /ratings/with-rentals?page=` | Yes | The user's ratings plus a summary of each rental, in one request |
| `DELETE /ratings/rentals/{id}` | Yes | Delete the user's rating for a rental |
| `POST /ai/search` | No | Unified Ask AI: query to search filters plus a vibe, and the best vibe matches within those filters |
| `POST /ai/parse-search` | No | Natural-language query to search filters (plus optional `vibe`) |
| `POST /ai/summarise-rental/{id}` | No | 3 to 6 bullet summary of a listing |
| `POST /ai/compare-rentals` | No | Compare 2 or 3 listings: bullets, trade-offs, "best for" |
| `POST /ai/draft-rating-comment/{id}` | Yes | Draft a rating comment for the user to edit (never auto-submitted) |

Also: `POST /user/register` rejects weak passwords with `400` (at least 8 characters, with at least one letter and one number). Unknown paths return a JSON `404`, and errors and `429`s are JSON `{ error: true, message }`.

## AI features

The `/ai/*` endpoints call [OpenRouter](https://openrouter.ai) from the server. The client never sees the key.

- **Key:** set `OPENROUTER_API` in `server/.env` only. Never put it in `client/` or in any `VITE_` variable, because those end up in the browser bundle.
- **Model:** `OPENROUTER_MODEL`, default `nvidia/nemotron-3-ultra-550b-a55b:free`.
- **Mock mode:** if `OPENROUTER_API` is empty, every `/ai/*` endpoint returns an offline response with `"mock": true` (a keyword parser for search, and bullets or comments built from the listing's own fields). The client shows a "mock" badge. This is enough for demos and CI.
- **Latency:** real responses from the free model usually take 10 to 15 seconds (the server times out at 30 s). If the free model is rate-limited upstream you get `503`, and other provider failures return `502`.
- **Rate limit:** `/ai/*` has its own per-IP limit (`AI_RATE_LIMIT_MAX` requests per `AI_RATE_LIMIT_WINDOW_MS`, default 20 per 10 minutes) on top of the global limit. Over the limit you get `429`.
- Model output is never trusted directly. Search filters are validated against the same allowlists as `GET /rentals/search`, and listing text is sent to the model as untrusted data.
- **Unified Ask AI search (`POST /ai/search`):** one search box on the Search page. A query like "quiet 2 bed near a park in Brisbane under $600" makes one model call, which returns the hard filters (applied to the normal results table) plus a `vibe` ("quiet, near a park"). The listings that satisfy those filters (same rules as `GET /rentals/search`) are then ranked by similarity to the vibe and shown as a "Best matches" strip. There is no AI re-rank in this path. Matching uses local embeddings (`@xenova/transformers`, `all-MiniLM-L6-v2`, downloaded once, about 23 MB) and an index you build once: `cd server && npm run build-index` (about 6 minutes, writes the gitignored `server/data/embeddings.json`, about 18 MB). Without the index you still get the filters, with `"matchesStatus": "index-missing"`. Without a key, a keyword parser extracts the filters and treats the leftover words as the vibe (`"mock": true`).
- **`POST /ai/semantic-search`** (vibe-only matching with an optional model re-rank) is still available for API clients, but the UI no longer uses it. It returns `503` without the index.

## CI

`.github/workflows/ci.yml` runs on every push and pull request (a newer run cancels an in-progress one for the same branch). It has two jobs:

- **Client lint and build:** `npm ci`, `npm run lint` and `npm run build` in `client/` on Node 22. The `client/dist` build is uploaded as an artifact.
- **API boot and integration tests:** starts a MySQL 8.4 service and runs `.github/scripts/api-ci.sh`. The script loads `server/dump.sql` if it is present, otherwise the empty schema in `server/ci/schema.sql`. It then applies `server/migrations/001_favourites.sql`, generates throwaway certificates and a CI `server/.env` (debug routes on, no OpenRouter key, so AI runs in mock mode), boots the API, and smoke-checks `GET /rentals/states` and the JSON `404`. Because `dump.sql` is gitignored, the `rentalapi-tests` suite only runs when the `DUMP_SQL_URL` repository secret points to a private copy of the dump. Otherwise the job passes after the smoke check and posts a notice. The API log and the Jest `report.html` are uploaded as artifacts.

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
| `AI_RATE_LIMIT_WINDOW_MS`, `AI_RATE_LIMIT_MAX` | Extra per-IP limit for `/ai/*`, applied on top of the global limit. Default 20 requests per 10 min (600000 ms). Over the limit returns `429` JSON |
| `LOGIN_RATE_LIMIT_WINDOW_MS`, `LOGIN_RATE_LIMIT_MAX` | Failed-login limit per IP, shared by `POST /user/login` and `POST /user/debugLogin`. Successful logins don't count. Default 20 failures per 15 min (900000 ms), enough for several back-to-back test-suite runs. Over the limit returns `429` JSON |

### `client/.env.local`

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Base URL of the API, default `https://localhost:3000` |

## Docker

`docker-compose.yml` runs the whole stack: MySQL 8.4 (`db`), the Express API (`server`) and the built SPA served by nginx (`client`). No secrets, certs or data are baked into the images. They are mounted or injected at runtime.

### Prerequisites

- Docker Desktop (macOS/Windows) or Docker Engine with the Compose plugin (Linux).
- These local files, all gitignored:
  - `server/dump.sql`: the course dump. It is loaded into the `db` volume the first time the stack starts, then `server/migrations/001_favourites.sql` runs.
  - `server/key.pem` and `server/cert.pem`: the self-signed HTTPS cert, mounted read-only into the API container. The container runs as a non-root user, so `key.pem` must be readable (e.g. `chmod 644 server/key.pem` on Linux).
  - `server/.env`: loaded with `env_file`. Compose overrides `DB_HOST=db`, `DB_PORT=3306`, `DB_NAME=rentals`, `DB_USER=root`, `DB_PASSWORD` (set to `MYSQL_ROOT_PASSWORD`) and `CORS_ORIGIN=http://localhost:8080,http://localhost:5173`. Everything else (`JWT_SECRET`, `ENABLE_DEBUG_ROUTES`, `OPENROUTER_*`, rate limits) comes from the file.
- `MYSQL_ROOT_PASSWORD=...` in `server/.env`: the root password for the MySQL container. The `db` container reads only this one line from a read-only mount of the file (none of your other secrets reach MySQL); the API container gets the whole file and uses it as `DB_PASSWORD`, so you don't need to export it or create a root `.env`. If it is missing, the API container exits with "Set MYSQL_ROOT_PASSWORD in server/.env".

### Run

Start Docker Desktop first, then:

```bash
docker compose up --build
```

MySQL only reads `MYSQL_ROOT_PASSWORD` when the `db-data` volume is first created. If you change it later, run `docker compose down -v` to recreate the volume.

The first start takes a minute or so while MySQL imports the dump. The API waits until the database is healthy.

- Client: http://localhost:8080
- API: https://localhost:3000 (Swagger at https://localhost:3000/docs). Open it once in the browser and accept the self-signed certificate, or the client's requests will fail.

The client bundle points at `https://localhost:3000` by default. To use a different API URL, rebuild with `VITE_API_URL=https://example:3000 docker compose build client`.

### Reset the database

The data lives in the named volume `db-data`, so it survives restarts. To wipe it and re-import the dump on the next start:

```bash
docker compose down -v
docker compose up --build
```

### Run rentalapi-tests against the containers

Set `ENABLE_DEBUG_ROUTES=true` in `server/.env`, restart the API (`docker compose up -d server`), then:

```bash
cd rentalapi-tests
npm install
npm test
```

The suite targets `https://localhost:3000`, which is the published API port. Stop any locally running API on port 3000 first.

### Ports

| Service | Container port | Host port | Notes |
|---------|----------------|-----------|-------|
| `client` (nginx) | 80 | 8080 | SPA with `index.html` fallback |
| `server` (Express, HTTPS) | 3000 | 3000 | Same URL as local dev, so tests and the client work unchanged |
| `db` (MySQL 8.4) | 3306 | not published | Reachable only by `server` on the compose network. A local MySQL on 3306 does not conflict |
