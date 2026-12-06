# Subagent task breakdown

Remaining work from `PLAN.md` (Phases 0 and 1 are done on `feat/phase0-hygiene`). Each task below is a **self-contained brief**: paste it as the prompt for one subagent.

## How to run

The parent launches and merges. Subagents do not merge, push, or start the next wave.

- Ledger: `governance/waves.json`. Start a wave only when every wave listed in its `after` field is `merged`. Update `status` yourself (`pending`, `running`, `ready`, `merged`, `blocked`). Keep `integrationBranch` identical to `governance/ownership.json`.
- Give each agent its own worktree and branch from that integration branch. Branch names are in the ownership file (`feat/t1`, not `feat/T1`).
- Paste the common rules below with the task brief.
- When an agent finishes, run `governance/check-task.sh <task-id>` from the repo root. It must exit 0 before you merge. The script diffs `integrationBranch...feat/tN` against `governance/ownership.json`. A trailing `/*` allowlist entry covers the whole directory. It rejects edits to `rentalapi-tests/integration.test.js`, env files other than `.env.example`, `dump.sql`, `*.pem`, and `server/data/embeddings.json`, even if an allowlist names them.
- Merge passing branches into the integration branch, do any `integrator` steps in the wave ledger, then run `rentalapi-tests` once with `ENABLE_DEBUG_ROUTES=true`.
- Waves 1, 2, and 4 run in parallel. Wave 3 is sequential: merge T5 and retest before starting T8. T9 and T11 both edit `README.md`; resolve that yourself.
- Parallel tasks share one MySQL and one server on port 3000. Agents must not run the integration suite or restart that server.

### Common rules (prepend to every brief)

> Read `CLAUDE.md` and `PLAN.md` first. The CAB230 API contract is frozen: do not change status codes, messages or response shapes of existing endpoints; `rentalapi-tests/integration.test.js` asserts them. Do not edit that test file. Work is additive. Server is ESM Express 5 + Knex; controllers validate and send `{ error: true, message }` errors, services only query. Client uses `API_URL` from `client/src/config/api.js`. Never put `OPENROUTER_API` or other secrets in client code or commits. Do not commit `.env`, `dump.sql`, or `*.pem`. Only edit files listed under "Owns" (plus new files you create under those paths); if you must touch something else, stop and report why. Do not merge, push, rebase onto another task branch, restart the shared server, or run `rentalapi-tests`. The parent runs that suite once after the wave is merged. Before finishing: `cd client && npm run lint && npm run build` if you touched the client; `node --check` every server file you touched. Commit on your own branch with a conventional message. Report four fields: branch, files changed, commands run and their exit codes, anything not verified.

---

## Wave 1: Phase 2 (API / client quality)

### T1 · Server hardening
**Owns:** `server/app.js`, `server/package.json`, `server/package-lock.json`, `server/src/routes/userRoute.js`, `server/src/middleware/rateLimitMiddleware.js`, `server/.env.example`, `README.md`
1. Add a final JSON error middleware in `app.js` (after `apiRouter`): log the error server-side, respond `500 { error: true, message: "Internal server error" }`; respect `err.status` for body-parser errors (e.g. malformed JSON → 400 JSON). Add a JSON 404 fallback **only** for paths not handled; check `rentalapi-tests` first for any assertion on unknown routes.
2. CORS: read `CORS_ORIGIN` (comma-separated, default `http://localhost:5173`) and pass it to `cors({ origin })`. Requests with no `Origin` (tests, curl) must still work.
3. Gate `POST /user/debugLogin` with `requireDebugRoutes` from `server/src/middleware/debugRouteMiddleware.js` (the test suite calls it, so tests still need `ENABLE_DEBUG_ROUTES=true`).
4. Rate limiter: return JSON `{ error: true, message }` for 429 instead of HTML **only if** no test asserts the HTML; keep the high default and document why in `.env.example`.
5. Move `nodemon` to `devDependencies`; remove the unused `https` npm package (the code uses Node's built-in `https`). Run `npm install`.
6. Update README env table if anything changed.

### T2 · Server password rules
**Owns:** `server/src/controllers/userController.js`, new `server/src/utils/passwordUtil.js`
- Port `client/src/utils/authValidation.js` rules (≥8 chars, ≥1 letter, ≥1 number) to `passwordUtil.js`. Enforce them **only in `register`**, after the existing "body incomplete" check and before the 409 check, returning `400 { error: true, message: <rule message> }`.
- Do not apply to login. Verify every password the test suite registers (`rentalapi-tests/lib/setup.js`, and grep `user/register` in `integration.test.js`) still passes. If any test registers a weak password, stop and report.

### T3 · Client API error handling
**Owns:** new `client/src/utils/apiFetch.js`, `client/src/contexts/AuthContext.jsx`, `client/src/pages/SearchRentals.jsx`, `client/src/pages/RentalDetail.jsx`, `client/src/pages/RatedRentals.jsx`, `client/src/components/search/RentalsTable.jsx`
- Create `apiFetch(path, { method, body, token, signal })`: prefixes `API_URL`, sets JSON headers and `Authorization: Bearer`, parses JSON, and on `!res.ok` throws `Error` with the API's `message` (fallback `Request failed (status)`) and `.status` attached. Network failures → "Could not reach the server."
- Replace the `HTTP error: ${status}` patterns (about 10) with `apiFetch`. Preserve existing behaviour (401 handling in login, AbortController in `RentalsTable`).

## Wave 2: Phase 4 AI (server) + Phase 3 server-side

### T4 · AI server module
**Owns:** new `server/src/services/aiService.js`, `server/src/services/openRouterClient.js`, `server/src/controllers/aiController.js`, `server/src/routes/aiRoute.js`, new `server/src/middleware/aiRateLimit.js`; edits to `server/src/index.js` (mount `/ai`) and `server/src/docs/rentals-openapi.json` (add `/ai/*` only)
- OpenRouter client: native `fetch` to `${OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1"}/chat/completions`, model `OPENROUTER_MODEL` (default `nvidia/nemotron-3-ultra-550b-a55b:free`), headers `Authorization: Bearer ${OPENROUTER_API}`, `HTTP-Referer: http://localhost:5173`, `X-Title: Aussie Rentals Demo`. 30s timeout. Request `response_format` JSON schema where filters are needed; **always** also parse and validate the JSON yourself (strip code fences; on invalid JSON → 502).
- If `OPENROUTER_API` is unset → return canned mock responses with `"mock": true` (offline demo).
- Errors: upstream 429 → `503 { error: true, message: "AI service is busy (free model rate-limited). Try again shortly." }`; other upstream failures → 502 JSON.
- Separate stricter rate limit for `/ai` (e.g. 20 requests / 10 min, env `AI_RATE_LIMIT_MAX`).
- Prompt safety: system prompt holds instructions; listing text goes in a clearly delimited user-data block labelled untrusted; truncate descriptions to ~1500 chars; strip `<br/>` tags.
- Load rentals via `rentalServices.getRentalById` (reuse; don't duplicate queries).
- **Endpoint contract** (T5 builds the UI against this; don't change it):
  - `POST /ai/parse-search` body `{ query: string (1–500) }` → `200 { filters: {...}, mock?: true }`. `filters` keys are only allow-listed `SEARCH_PARAM_KEYS` (import/export it from `rentalControllers.js`) **except** `page`; values coerced and validated (ints ≥0, postcode 0–9999, `state` must be in `getStates()`, `propertyTypes` ⊆ `getPropertyTypes()`, `sortBy` in `SORTABLE_FIELDS`). Invalid keys dropped silently.
  - `POST /ai/summarise-rental/:id` → `200 { id, bullets: string[3..6], mock?: true }`; 404 JSON if the rental is missing.
  - `POST /ai/compare-rentals` body `{ ids: number[] }` (2–3 unique ints, else 400) → `200 { listings: [{ id, title, bullets: string[] }], tradeOffs: string[], bestFor: [{ id, label }], mock?: true }`; 404 if any id is missing.
  - `POST /ai/draft-rating-comment/:id` (`requireAuth`) body `{ rating: int 1–5 }` → `200 { comment: string (≤2000) , mock?: true }`.
- Add a short "AI" section to `server/.env.example` for `AI_RATE_LIMIT_MAX`.

### T6 · Ratings: comments + delete (server)
**Owns:** `server/src/routes/ratingRoute.js`, `server/src/controllers/ratingControllers.js`, `server/src/services/ratingServices.js`
- Add `DELETE /ratings/rentals/:id` (`requireAuth`): 404 if no such rental, 404 `{ error: true, message: "No rating found for this rental." }` if the user hasn't rated it, else `200 { message: "Rating deleted." }`.
- Add `GET /ratings/with-rentals?page=` (`requireAuth`): same pagination as `GET /ratings` but each item includes a `rental` summary (id, title, suburb, state, rent, propertyType) via one Knex join, which removes the N+1 in `RatedRentals.jsx`. Don't alter `GET /ratings`.
- Do not touch the openapi file here (T4 owns it this wave); list the new endpoints in your report so they can be documented later.

### T7 · Favourites + similar listings (server)
**Owns:** new `server/migrations/001_favourites.sql`, new `server/src/routes/favouriteRoute.js`, `server/src/controllers/favouriteController.js`, `server/src/services/favouriteServices.js`, `server/src/routes/rentalRoute.js`, `server/src/controllers/rentalControllers.js`, `server/src/services/rentalServices.js`
- Note: `server/src/index.js` is owned by T4 this wave. Export the favourite router and report the one-line mount (`router.use("/favourites", favouriteRoute)`) for the merger to add.
- Table `favourites(id PK, userEmail varchar(255), rentalId int, createdAt datetime, UNIQUE(userEmail, rentalId))`. Plain SQL file plus README-ready instructions.
- Routes (all `requireAuth`): `GET /favourites` → `{ data: [rental search rows] }`; `PUT /favourites/:rentalId` (idempotent add, 404 if no rental); `DELETE /favourites/:rentalId`.
- `GET /rentals/:id/similar` → `{ data: [up to 6 search rows] }`: same suburb **or** state, bedrooms ±1, rent within ±25%, excluding itself, ordered by suburb match first then rent difference. Register the route **before** `/:id`. Do not change `getById` or `search` behaviour; if you touch `rentalControllers.js`, only add (and export `SEARCH_PARAM_KEYS` if T4 hasn't).
  - Coordinate: T4 also needs `SEARCH_PARAM_KEYS` exported. Whoever merges second resolves the trivial `export` conflict.

## Wave 3: Client features (each owns distinct UI)

### T5 · AI client UI
**Owns:** new `client/src/components/ai/*`, `client/src/pages/SearchRentals.jsx`, `client/src/pages/RentalDetail.jsx`, `client/src/components/ratings/RatingWidget.jsx`, new `client/src/pages/CompareRentals.jsx`, `client/src/App.jsx`
- Uses the T4 contract above via `apiFetch` (from T3).
- Search page: "Ask AI" text box → `parse-search` → merge returned filters into the filter state and run the search. Show what was applied.
- Detail page: "Summarise listing" button → bullets panel.
- Compare: a checkbox column or "Add to compare" (max 3, kept in `sessionStorage`) plus a `/compare` route rendering listings side by side with tradeOffs/bestFor.
- Rating widget: "Draft comment" button (logged-in users) fills an editable textarea; it never auto-submits.
- Each AI panel shows loading/error states and a small "AI-generated from demo data" note, and shows a "mock" badge when `mock: true`. AI failure must never break browsing.

### T8 · Ratings, favourites, similar, map UI
**Run after T5 merges** (it touches the same pages), or give it to the same agent as T5.
**Owns:** `client/src/pages/RentalDetail.jsx`, `client/src/pages/RatedRentals.jsx`, `client/src/components/ratings/*`, new `client/src/pages/Favourites.jsx`, new `client/src/components/rentals/SimilarListings.jsx`, new `client/src/components/search/ResultsMap.jsx`, `client/src/pages/SearchRentals.jsx`, `client/src/components/layout/NavBar.jsx`, `client/src/App.jsx`
- Rating comment textarea (1–2000 chars) wired to `POST /ratings/rentals/:id` `comment`; "Remove rating" → `DELETE`.
- `RatedRentals.jsx` switches to `GET /ratings/with-rentals`.
- Favourite toggle on the detail page; `/favourites` page (protected); NavBar link when logged in.
- `SimilarListings` on the detail page from `/rentals/:id/similar`.
- Search page: Table/Map toggle; `ResultsMap` plots the current page's rows with pigeon-maps (markers link to detail).

## Wave 4: Docs merge-up + Phase 5 + Phase 6 (parallel)

### T9 · OpenAPI + README sync
**Owns:** `server/src/docs/rentals-openapi.json`, `README.md`, `CLAUDE.md`
- Document every endpoint added in T1/T4/T6/T7, new env vars, the favourites migration and the AI mock mode. Keep existing CAB230 paths byte-identical.

### T10 · Light RAG semantic search
**Owns:** new `server/scripts/buildIndex.js`, new `server/src/services/embeddingService.js`, `server/src/services/semanticSearchService.js`, `aiController.js`/`aiRoute.js` (add only), new `client/src/components/ai/VibeSearch.jsx` (plus a single mount line in `SearchRentals.jsx`)
- Embeddings: local `@xenova/transformers` `all-MiniLM-L6-v2` (free, offline) unless the user chooses OpenRouter embeddings. Index title + suburb + cleaned description + amenities into `server/data/embeddings.json` (gitignored), built by `npm run build-index`.
- `POST /ai/semantic-search` `{ query, limit? ≤20 }` → embed, cosine top-k in memory → optional LLM re-rank/explain → `{ results: [{ id, score, reason? }] }`. 503 with a clear message if the index is missing.
- Out of scope: replacing `/rentals/search`, vector DBs, re-indexing on every request.

### T11 · Docker Compose
**Owns:** new `docker-compose.yml`, `server/Dockerfile`, `client/Dockerfile`, `client/nginx.conf`, `.dockerignore` files, plus a "Docker" README section (coordinate with T9: append only)
- Services: `db` (mysql:8, init from a bind-mounted `server/dump.sql` and `server/migrations/*.sql` via `/docker-entrypoint-initdb.d`, named volume, healthcheck), `server` (`depends_on: db: condition: service_healthy`, `env_file: server/.env`, DB_HOST=db, certs mounted read-only from host, not baked), `client` (multi-stage Vite build → nginx, `VITE_API_URL` build arg).
- No secrets in images. Ports: client 8080→80, API 3000, MySQL internal only.
- Verify `docker compose config` passes; if Docker is available, `docker compose up --build` and hit `/rentals/states`.

---

## Dependency graph

```
Wave 1: T1 ─┬─ T2 ─┬─ T3        (parallel)
Wave 2: T4 ─┬─ T6 ─┬─ T7        (parallel; needs T3 merged only for T5 later)
Wave 3: T5 → T8                 (sequential: shared pages)
Wave 4: T9 ─┬─ T10 ─┬─ T11      (parallel; T10 needs T4, T11 needs T7's migration)
```
