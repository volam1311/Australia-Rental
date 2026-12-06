# Aussie Rentals

A rental-search demo built for CAB230 (QUT Web Computing) and then extended past the assignment. The original app is a React client, an Express API over MySQL, and the course's Jest suite. The extension keeps that API contract and adds saved listings, a map, listing comparison, server-side AI search and summaries, and some security hardening.

> **Demo data only.** Listings and ratings are sample data for a student project, not a real marketplace.

## The original project

The assignment is three separate npm packages (there is no root `package.json`):

| Folder | What it is |
|--------|------------|
| `client/` | React 19 + Vite + Tailwind SPA |
| `server/` | Express 5 API over HTTPS (port 3000), Knex + MySQL, Swagger UI at `/docs` |
| `rentalapi-tests/` | The official CAB230 Jest integration tests, run against a live server at `https://localhost:3000` |

Out of the box it supports searching listings (state, suburb, rent, bedrooms, property type, and so on), viewing a rental, registering and logging in with JWT, and rating a listing. `rentalapi-tests/integration.test.js` asserts exact status codes, error messages, and response shapes for those endpoints. **That contract is frozen.** New work only adds routes and behaviour; it does not change what the suite already checks.

## What the extension adds

`PLAN.md` is the phased roadmap this work followed. In short:

**Fixes and API quality.** Title filtering stays in the browser, because the API rejects unknown query params. Sort is sent to the API and refetches from page 1. Every request goes through one `VITE_API_URL` and one `apiFetch` helper, which surfaces the API's own error message. Unknown paths, unhandled errors, and rate-limit responses are JSON `{ error: true, message }`. Debug routes (`POST /ratings/debugEraseRatings`, `POST /user/debugLogin`) return 404 unless `ENABLE_DEBUG_ROUTES=true`. Registration enforces the same password rules as the client (at least 8 characters, with a letter and a number). CORS is limited to the origins in `CORS_ORIGIN`.

**Security hardening.** `helmet` sets standard security headers and `X-Powered-By` is removed. HSTS is deliberately off, because on `localhost` it would force the plain-HTTP client (ports 5173 and 8080) onto HTTPS. Failed logins are rate-limited per IP (`LOGIN_RATE_LIMIT_*`, successful logins don't count). Register and login reject a non-string email or password with `400` instead of crashing with `500`, and register checks the email format. In Docker, MySQL receives only its root password, not the rest of `server/.env`.

**Product features.** Logged-in users can save listings (`/favourites`, backed by `server/migrations/001_favourites.sql`), write and delete rating comments, and see their ratings with the rental attached in one request (`GET /ratings/with-rentals`) instead of one call per rating. A listing page shows up to six similar rentals (same suburb or state, bedrooms within one, rent within 25%). Search results can be shown on a map (pigeon-maps) as well as in the table.

**AI helpers (OpenRouter, server only).** A listing can be summarised in a few bullets, two or three listings can be compared, and a rating comment can be drafted for the user to edit. The model never writes SQL, and its filter output is checked against the same allowlists as `GET /rentals/search`. If `OPENROUTER_API` is empty, these endpoints still respond, with `"mock": true`, so demos and CI work offline. An AI failure never blocks browsing.

**One Ask AI search box.** A query like "quiet 2 bed near a park in Qld under $600" is split into hard filters (state, bedrooms, rent), which are applied to the normal results table, and a "vibe" ("quiet, near a park"). The listings that pass those filters are ranked by similarity to the vibe, using locally embedded listing text, and shown as a "Best matches" strip above the table. It costs at most one model call. The embedding index is built once with `npm run build-index`.

**Run anywhere.** `docker compose up --build` starts MySQL, the API, and the built client. GitHub Actions lints and builds the client, boots the API against MySQL 8.4, and runs the Jest suite when a private copy of the course dump is available.

## Running locally

### 1. Database

Import `server/dump.sql` into MySQL (it creates the `rentals` database). The dump is not committed; get it from the course materials.

After the import, apply the SQL files in `server/migrations/` in order. There is one, which creates the `favourites` table:

```bash
cd server
mysql -u <user> -p rentals < migrations/001_favourites.sql
```

The migration is idempotent (`CREATE TABLE IF NOT EXISTS`), so re-running it is safe. Until it is applied, `/favourites` returns `500`. Nothing else depends on that table.

### 2. Server

```bash
cd server
cp .env.example .env        # fill in DB credentials and JWT_SECRET
# Self-signed HTTPS certs (not committed):
openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 365 -subj "/CN=localhost"
npm install
npm run dev                 # https://localhost:3000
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

Set `ENABLE_DEBUG_ROUTES=true` in `server/.env` (the suite wipes ratings and logs in through the debug routes), start the server, then:

```bash
cd rentalapi-tests
npm install
npm test
```

### 5. Semantic search index (optional)

The "Best matches" part of Ask AI needs a local embedding index. The first run downloads the model (about 23 MB). Building the index takes about six minutes and writes the gitignored `server/data/embeddings.json` (about 18 MB).

```bash
cd server
npm run build-index
```

Without the index, Ask AI still applies the filters and reports `"matchesStatus": "index-missing"` instead of showing matches. `POST /ai/semantic-search` returns `503`.

## API added by the extension

The original `/rentals/*`, `/ratings/*`, and `/user/*` behaviour is unchanged. The table below is only what this extension adds. Full request, response, and error schemas are in Swagger UI at `https://localhost:3000/docs`.

| Endpoint | Auth | What it does |
|----------|------|--------------|
| `GET /rentals/{id}/similar` | No | Up to 6 similar listings |
| `GET /favourites` | Yes | Saved rentals, newest first |
| `PUT /favourites/{rentalId}` | Yes | Save a rental (idempotent) |
| `DELETE /favourites/{rentalId}` | Yes | Remove a saved rental |
| `GET /ratings/with-rentals?page=` | Yes | The user's ratings plus a rental summary, in one request |
| `DELETE /ratings/rentals/{id}` | Yes | Delete the user's rating for a rental |
| `POST /ai/search` | No | The Ask AI box: natural-language query to search filters plus a vibe, and the best filter-matching listings for that vibe |
| `POST /ai/parse-search` | No | Natural-language query to search filters (and `vibe`) only |
| `POST /ai/summarise-rental/{id}` | No | 3 to 6 bullet summary of a listing |
| `POST /ai/compare-rentals` | No | Compare 2 or 3 listings: bullets, trade-offs, "best for" |
| `POST /ai/draft-rating-comment/{id}` | Yes | Draft a rating comment for the user to edit (never auto-submitted) |
| `POST /ai/semantic-search` | No | Vibe-only fuzzy match over all listings, with an optional model re-rank. Kept for API clients; the UI uses `/ai/search` |

## AI features

The `/ai/*` endpoints call [OpenRouter](https://openrouter.ai) from the server. The client never sees the key.

- **Key:** set `OPENROUTER_API` in `server/.env` only. Never put it in `client/` or in any `VITE_` variable, because those are bundled into the browser.
- **Model:** `OPENROUTER_MODEL`, default `nvidia/nemotron-3-ultra-550b-a55b:free`.
- **Mock mode:** with `OPENROUTER_API` empty, every `/ai/*` endpoint returns an offline response with `"mock": true` (a keyword parser for search, and bullets or comments built from the listing's own fields). The client shows a "mock" badge. This is what demos and CI use.
- **Latency:** responses from the free model usually take 10 to 15 seconds. The server times out at 30 seconds. An upstream rate limit becomes `503`; other provider failures become `502`.
- **Rate limit:** `/ai/*` has its own per-IP limit (`AI_RATE_LIMIT_MAX` requests per `AI_RATE_LIMIT_WINDOW_MS`, default 20 per 10 minutes) on top of the global limit. Over the limit you get `429`.
- Listing text is sent to the model as untrusted data. Search filters are validated against the same allowlists as `GET /rentals/search` before the client is allowed to apply them.
- **Ask AI (`POST /ai/search`):** one model call returns `filters` and a `vibe` (or `null` when the query has no qualitative part). Listings matching the filters, using the same rules as `GET /rentals/search`, are scored against the vibe with local embeddings (`@xenova/transformers`, `all-MiniLM-L6-v2`). There is no model re-rank in this path, so it stays fast. `matchesStatus` is `ok`, `no-vibe`, `no-results` or `index-missing`. Without a key, the keyword parser extracts the filters and treats the leftover words as the vibe (`"mock": true`).
- **`POST /ai/semantic-search`:** vibe-only matching across all listings. With a key, the top candidates are re-ranked by the model with a one-line reason; if that fails or times out, the vector order comes back with `"rerank": "unavailable"`.

## Docker

`docker-compose.yml` runs the whole stack: MySQL 8.4 (`db`), the Express API (`server`), and the built SPA served by nginx (`client`). Secrets, certificates, and the dump are mounted or injected at runtime. They are not baked into the images.

### Prerequisites

Docker Desktop (macOS/Windows) or Docker Engine with the Compose plugin (Linux), plus these local files, all gitignored:

- `server/dump.sql`, the course dump. It is loaded into the `db` volume the first time the stack starts, then `server/migrations/001_favourites.sql` runs.
- `server/key.pem` and `server/cert.pem`, the self-signed HTTPS certificate, mounted read-only. The container runs as a non-root user, so `key.pem` must be readable (for example `chmod 644 server/key.pem` on Linux).
- `server/.env`, loaded with `env_file`. Compose overrides `DB_HOST=db`, `DB_PORT=3306`, `DB_NAME=rentals`, `DB_USER=root`, `DB_PASSWORD` (from `MYSQL_ROOT_PASSWORD`), and `CORS_ORIGIN=http://localhost:8080,http://localhost:5173`. `JWT_SECRET`, `ENABLE_DEBUG_ROUTES`, `OPENROUTER_*`, and the rate limits come from the file.
- `MYSQL_ROOT_PASSWORD` in `server/.env`. The `db` container reads only that one line from a read-only mount of the file, so none of your other secrets reach MySQL. The API container gets the whole file and uses it as `DB_PASSWORD`. It does not need to be exported. If it is missing, the API container exits with "Set MYSQL_ROOT_PASSWORD in server/.env".

### Run

Start Docker Desktop first, then:

```bash
docker compose up --build
```

MySQL reads `MYSQL_ROOT_PASSWORD` only when the `db-data` volume is first created. After changing the password, recreate the volume with `docker compose down -v`.

The first start takes a minute or so while MySQL imports the dump. The API waits until the database is healthy.

- Client: http://localhost:8080
- API: https://localhost:3000 (Swagger at https://localhost:3000/docs)

Open the API URL once and accept the self-signed certificate, or the client's requests will fail. The client bundle points at `https://localhost:3000` by default. To use another API URL, rebuild with `VITE_API_URL=https://example:3000 docker compose build client`.

### Reset the database

Data lives in the named volume `db-data` and survives restarts. To wipe it and re-import the dump:

```bash
docker compose down -v
docker compose up --build
```

### Tests against the containers

Set `ENABLE_DEBUG_ROUTES=true` in `server/.env`, restart the API (`docker compose up -d server`), then run `npm test` in `rentalapi-tests`. The suite targets `https://localhost:3000`. Stop any locally running API on that port first.

| Service | Container port | Host port | Notes |
|---------|----------------|-----------|-------|
| `client` (nginx) | 80 | 8080 | SPA with `index.html` fallback |
| `server` (Express, HTTPS) | 3000 | 3000 | Same URL as local dev, so tests and the client work unchanged |
| `db` (MySQL 8.4) | 3306 | not published | Reachable only by `server` on the compose network |

## CI

`.github/workflows/ci.yml` runs on every push and pull request. A newer run cancels an in-progress one for the same branch.

- **Client:** `npm ci`, `npm run lint`, and `npm run build` on Node 22. The `client/dist` build is uploaded as an artifact.
- **API:** starts MySQL 8.4 and runs `.github/scripts/api-ci.sh`. The script loads `server/dump.sql` when it is present, otherwise the empty schema in `server/ci/schema.sql`, then applies the favourites migration. It generates throwaway certificates and a CI `server/.env` (debug routes on, no OpenRouter key, so AI runs in mock mode), boots the API, and smoke-checks `GET /rentals/states` and the JSON `404`. Because `dump.sql` is gitignored, `rentalapi-tests` only runs when the `DUMP_SQL_URL` secret points at a private copy of the dump. Otherwise the job passes after the smoke check and posts a notice. The API log and the Jest `report.html` are uploaded as artifacts.

A green CI run does not by itself mean the integration suite passed.

## Environment variables

### `server/.env`

| Variable | Purpose |
|----------|---------|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `JWT_SECRET` | Signing secret for login tokens |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | Global per-IP rate limit. Over the limit returns `429` JSON. The default is high (10000 per 10 min) so the test suite is not throttled |
| `ENABLE_DEBUG_ROUTES` | `true` enables the two debug routes the test suite needs. Keep it `false` otherwise; they return 404 |
| `CORS_ORIGIN` | Comma-separated browser origins allowed by CORS (default `http://localhost:5173`). Requests with no `Origin` header (curl, tests) are unaffected |
| `OPENROUTER_API` | OpenRouter API key. Server-side only. Never commit it |
| `OPENROUTER_MODEL` | Model id, default `nvidia/nemotron-3-ultra-550b-a55b:free` |
| `OPENROUTER_BASE_URL` | Optional, default `https://openrouter.ai/api/v1` |
| `AI_RATE_LIMIT_WINDOW_MS`, `AI_RATE_LIMIT_MAX` | Extra per-IP limit for `/ai/*`, on top of the global limit. Default 20 requests per 10 min. Over the limit returns `429` JSON |
| `LOGIN_RATE_LIMIT_WINDOW_MS`, `LOGIN_RATE_LIMIT_MAX` | Failed-login limit per IP, shared by `POST /user/login` and `POST /user/debugLogin`. Successful logins don't count. Default 20 failures per 15 min, enough for several back-to-back test-suite runs. Over the limit returns `429` JSON |
| `SEMANTIC_INDEX_PATH` | Optional path to the embedding index. Default `server/data/embeddings.json` |
| `MYSQL_ROOT_PASSWORD` | Root password for the MySQL container when using Docker Compose. The API uses it as `DB_PASSWORD` |

### `client/.env.local`

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Base URL of the API, default `https://localhost:3000` |
