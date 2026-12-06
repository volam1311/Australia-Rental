# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Aussie Rentals, a CAB230 (QUT Web Computing) student project that is now being extended past the assignment. Three independent npm packages, with no root package.json or workspace:

- `client/`: React 19 + Vite + Tailwind v4 + React Router 7 SPA. Uses ag-grid for results and pigeon-maps for maps.
- `server/`: Express 5 REST API (ESM, `"type": "module"`), Knex over MySQL, argon2 password hashing, JWT auth, Swagger UI at `/docs`.
- `rentalapi-tests/`: the official CAB230 Jest integration suite (CommonJS, axios). It runs against a live server.

`PLAN.md` is the living, phased roadmap: Phase 0 hygiene → 1 bug fixes → 2 API quality → 3 features → 4 OpenRouter AI → 5 light RAG → 6 Docker. Read it before starting feature work and follow its build order.

## Commands

```bash
# Server (needs MySQL with server/dump.sql imported plus server/migrations/*.sql applied, server/.env, and key.pem/cert.pem in server/)
cd server && npm run dev          # nodemon app.js, https://localhost:3000
cd server && npm start            # node app.js

# Client
cd client && npm run dev          # Vite on http://localhost:5173
cd client && npm run lint         # eslint
cd client && npm run build

# API integration tests (the server must already be running with ENABLE_DEBUG_ROUTES=true)
cd rentalapi-tests && npm test                          # full suite, runInBand, writes report.html
cd rentalapi-tests && npx jest --config jest.config.json --runInBand -t "search"   # a single describe/test by name
```

The server has no unit tests or linter. `rentalapi-tests` is the only test suite.

CI (`.github/workflows/ci.yml`): a client job runs `npm ci && npm run lint && npm run build`; an API job boots the server against a MySQL 8.4 service via `.github/scripts/api-ci.sh` (dump or `server/ci/schema.sql`, then the favourites migration, mock-mode AI, smoke checks on `/rentals/states` and the JSON 404). `rentalapi-tests` only runs in CI when the `DUMP_SQL_URL` secret is set, so a green CI run does not by itself mean the suite passed.

## Hard constraints

- **The CAB230 API contract is frozen.** `rentalapi-tests/integration.test.js` asserts exact status codes, error messages and response shapes (for example `{ error: true, message }`, and 400 on any unknown query param). New work must be additive: add new routes or params, never change the behaviour of existing endpoints in a way that breaks a test.
- The server only serves HTTPS, using self-signed `server/key.pem` and `cert.pem`, which are gitignored. Tests and the client default to `https://localhost:3000`.
- `server/dump.sql` (which creates the `rentals` DB with tables `data`, `ratings` and `users`) is gitignored and must not be committed.
- The OpenRouter key (`OPENROUTER_API`) is server-only. Never reference it from `client/` (anything prefixed `VITE_` ends up in the bundle).

## Server architecture

Request flow: `app.js` (cors, JSON body parsing, global rate limit, Swagger at `/docs`, HTTPS listener) → `src/index.js` (mounts `/rentals`, `/user`, `/ratings`, `/ai` and `/favourites`) → `src/routes/*Route.js` → `src/controllers/*` → `src/services/*` → Knex (`src/config/database.js` reads `knexfile.js`, which reads `DB_*` env vars).

- **Controllers** do all the validation and send the CAB230-format error responses directly, through helpers in `src/utils/validationUtil.js` and `paginationUtil.js`. Those helpers write the 400 response themselves and return `null`; callers check for `null` and `return`. Keep using this pattern.
- **Services** contain only Knex queries plus row mapping. Rental queries left-join an aggregated `ratings` subquery to get `averageRating` and `numRatings`. Formatting lives in `src/utils/ratingFormat.js`.
- Every route handler is wrapped in `asyncHandler`, which forwards errors to `next`. At the end of `app.js`, a JSON 404 fallback and a final error handler turn anything unhandled into `{ error: true, message }` (500 → "Internal server error"; body-parser errors keep their 4xx status). CORS only allows origins listed in `CORS_ORIGIN`.
- Auth is handled in `src/middleware/authMiddleware.js`. `requireAuth` and `optionalAuth` parse `Bearer` tokens and set `req.user = { email }`, and `signToken` issues tokens. The 401 message strings are asserted by tests.
- Search allows only the params in `SEARCH_PARAM_KEYS` in `rentalControllers.js`, plus `SORTABLE_FIELDS` in `validationUtil.js`. There are 10 results per page.
- Debug routes: `POST /ratings/debugEraseRatings` and `POST /user/debugLogin` return 404 unless `ENABLE_DEBUG_ROUTES=true` (`src/middleware/debugRouteMiddleware.js`). The test suite calls both. `POST /user/register` enforces the password rules in `src/utils/passwordUtil.js` (same as the client's `authValidation.js`).
- **AI module** (`/ai/*`): `services/openRouterClient.js` (fetch to OpenRouter, 30 s timeout, maps failures to `AiServiceError`: upstream 429 → 503, everything else → 502; strips code fences and parses JSON itself) → `services/aiService.js` (prompts, untrusted-data delimiting, output sanitising) → `controllers/aiController.js` (validation, `runAi` turns `AiServiceError` into `{ error: true, message }`). With `OPENROUTER_API` empty, `aiService` returns offline results with `mock: true` (keyword parser for parse-search, field-based bullets/comments), which is what CI and offline demos use. Model output is never trusted: `sanitizeFilters` keeps only `SEARCH_PARAM_KEYS` (minus `page`) with values checked against the live states/property types and `SORTABLE_FIELDS`, so the client can pass the result straight to `/rentals/search`. `/ai` has its own stricter limiter (`middleware/aiRateLimit.js`, applied before `requireAuth`) on top of the global one.
- **Semantic search** (`POST /ai/semantic-search`, PLAN Phase 5): `services/embeddingService.js` lazily loads `Xenova/all-MiniLM-L6-v2` (normalised 384-dim vectors); `scripts/buildIndex.js` (`npm run build-index`) embeds every rental into `server/data/embeddings.json` (gitignored, override path with `SEMANTIC_INDEX_PATH`); `services/semanticSearchService.js` loads it once, ranks by dot product, hydrates with `mapSearchRow`, then optionally reranks the top candidates through `openRouterClient`, falling back to vector order (`rerank: "unavailable"`). There is no index in CI, so the endpoint returns 503 there.
- **Unified search** (`POST /ai/search`): `aiService.parseSearch` returns `filters` plus a sanitised `vibe` (string ≤200 chars or null; in mock mode, the leftover words after removing filter tokens). Then `semanticSearchService.unifiedSearch` → `findMatches(vibe, filters, limit)` fetches the matching ids with `applySearchFilters` (exported from `rentalServices.js`, the same WHERE builder `searchRentals` uses), scores only those ids from the index, and hydrates with `mapSearchRow`. No re-rank, one AI call at most. `matchesStatus` is `ok`/`no-vibe`/`no-results`/`index-missing`, and a missing index is not an error here.
- **Favourites** (`/favourites`, all `requireAuth`) need the `favourites` table from `server/migrations/001_favourites.sql`, which is not in `dump.sql`. Migrations are plain idempotent SQL files applied by hand (and by CI); there is no migration runner. Add a new numbered file rather than editing an applied one. Without the table, `/favourites` returns 500 and nothing else breaks.
- **Additive read endpoints** reuse `selectRentalWithRatingStats` + `mapSearchRow` from `rentalServices.js`, so favourites and `GET /rentals/:id/similar` return exactly the search-row shape. `/:id/similar` must stay registered before `/:id`. `GET /ratings/with-rentals` is a single join (rating + rental summary) and exists so the client does not have to fetch each rated rental; `GET /ratings` itself is unchanged.
- `src/docs/rentals-openapi.json` is the Swagger spec. Update it when you add endpoints, by inserting text: do not run it through a JSON formatter, because existing CAB230 paths must stay byte-identical (several still describe the pre-T1 `text/html` 429, which is intentional).

## Client architecture

- All API calls use `API_URL` from `src/config/api.js`, which reads `VITE_API_URL` and defaults to `https://localhost:3000`. All requests go through `apiFetch` in `src/utils/apiFetch.js`, which adds the Bearer token, parses JSON, and throws an `Error` carrying the API's `message` plus `.status`.
- Auth state comes from `src/contexts/AuthContext.jsx` (token and email in localStorage under `cab230_auth_token` and `cab230_auth_email`). Protected pages are wrapped in `<RequireAuth>` in `App.jsx`.
- Search flow: `pages/SearchRentals.jsx` owns the filter state and `activeSearchParams`. `components/search/RentalsTable.jsx` does the fetching. `title` is a **client-only** filter on the current page and is never sent to the API, because the API would return 400. Sort changes are sent to the API and trigger a refetch from page 1.
- `pages/RatedRentals.jsx` currently fetches `/ratings` and then each rental separately (N+1); this is being replaced by a single `GET /ratings/with-rentals` call.
- AI UI lives in `components/ai/`. Every AI call goes through `useAiRequest`, which keeps failures as an error string so an AI outage never breaks browsing, and aborts stale requests. `AskAiSearch` is the single AI search box: it calls `/ai/search`, applies `filters` through `aiFilters.js` (which maps them onto the search page's string-valued filter state), and renders `BestMatches` (a strip of match cards) when there is a `vibe`. There is no separate vibe-search panel any more. The compare selection (max 3 `{ id, title }`) lives in `compareStore.js` in `sessionStorage`, exposed through `useSyncExternalStore` with a custom change event, and `/compare` (`pages/CompareRentals.jsx`) reads it. AI panels show a "mock" badge when the response has `mock: true`.

## Environment

See `server/.env.example`, `client/.env.example` and the README tables. Key server vars: `DB_*`, `JWT_SECRET`, `RATE_LIMIT_WINDOW_MS`/`RATE_LIMIT_MAX` (high default so the tests aren't throttled), `AI_RATE_LIMIT_WINDOW_MS`/`AI_RATE_LIMIT_MAX` (default 20 per 10 min, `/ai` only), `ENABLE_DEBUG_ROUTES`, `OPENROUTER_API`, `OPENROUTER_MODEL`, `OPENROUTER_BASE_URL`.

## Subagent governance

Task briefs live in `TASKS.md`. File ownership is `governance/ownership.json`; wave order is `governance/waves.json`. The parent runs `governance/check-task.sh <task-id>` before merging. Agents do not merge, push, run `rentalapi-tests`, or restart the shared server. The parent runs the Jest suite once after a wave is merged.
