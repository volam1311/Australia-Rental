# Post-CAB230 Improvement Roadmap

This is a **phased roadmap**, not a single big-bang rewrite. Existing CAB230 API contracts and `rentalapi-tests` stay intact; new work is additive.

**AI decision (locked in):** OpenRouter via `OPENROUTER_API` in [`server/.env`](server/.env), model `nvidia/nemotron-3-ultra-550b-a55b:free`, called only from the server. Never expose the key to the client. Do not commit `.env` or paste the key into this file.

---

## Phase 0 — Hygiene and honesty

- Add a short **demo-data disclaimer** on [`client/src/components/about/AboutMission.jsx`](client/src/components/about/AboutMission.jsx) and [`client/src/components/layout/Footer.jsx`](client/src/components/layout/Footer.jsx).
- Soften “trusted platform / thousands of renters” marketing copy so it matches a student demo.
- Keep this root [`PLAN.md`](PLAN.md) as the living roadmap and add a short root README covering client/server/tests and env vars (including `OPENROUTER_API`, `OPENROUTER_MODEL`).
- Add [`server/.env.example`](server/.env.example) with placeholder names only (no secrets).
- **Security note:** the OpenRouter key lives in local `.env`; treat it as sensitive, keep gitignored, and rotate on OpenRouter if it was ever shared.

---

## Phase 1 — Bug fixes (do first)

| Issue | Where | Fix |
|--------|--------|-----|
| Title search can 400 | [`SearchRentals.jsx`](client/src/pages/SearchRentals.jsx), [`RentalsTable.jsx`](client/src/components/search/RentalsTable.jsx) vs [`rentalControllers.js`](server/src/controllers/rentalControllers.js) | Strip `title` before API call; keep client-only filter, or stop claiming full-dataset title search |
| Sort ignored by API | `normalizeFiltersToParams` deletes `sortBy`/`sortOrder` | Pass sort params through; refetch when sort changes |
| Unprotected wipe | [`ratingRoute.js`](server/src/routes/ratingRoute.js) `POST /ratings/debugEraseRatings` | Gate with `NODE_ENV` / `ENABLE_DEBUG_ROUTES` (or require a debug secret) |
| Hardcoded API host | Five client files use `http://4.237.58.241:3000` | Single `VITE_API_URL` (e.g. `client/src/config/api.js`) aligned with HTTPS local server |
| Duplicate token keys | [`AuthContext.jsx`](client/src/contexts/AuthContext.jsx) | Keep one storage key |

---

## Phase 2 — API / client quality

- Global JSON error middleware in [`server/app.js`](server/app.js).
- Server-side password rules matching [`client/src/utils/authValidation.js`](client/src/utils/authValidation.js).
- Tighten CORS to the Vite origin; lower demo `RATE_LIMIT_MAX` or document why it is high for tests.
- Client: parse API `{ message }` instead of bare `HTTP error: status`.
- Move `nodemon` to `devDependencies`; remove unused `https` npm package from [`server/package.json`](server/package.json).
- Optional: joined ratings+rentals endpoint to kill N+1 in [`RatedRentals.jsx`](client/src/pages/RatedRentals.jsx).

---

## Phase 3 — Product features (non-AI)

Priority order:

1. **Rating comments** — wire UI to existing `comment` on ratings API; real clear/delete if you add `DELETE /ratings/rentals/:id`.
2. **Favourites / saved listings** — new table + auth-only routes + simple UI.
3. **Similar listings** on detail page (same suburb / beds / rent band via Knex).
4. **Map results view** — plot current search page with pigeon-maps.

---

## Phase 4 — AI integration (OpenRouter)

**What Phase 4 AI is for:** not only summarise/compare. It is a small set of server-side helpers:

| Use | Role |
|-----|------|
| Parse search | NL → structured filters (existing Knex search still does the query) |
| Summarise listing | Short bullets for one rental loaded by id |
| Compare listings | Side-by-side pros/cons for 2–3 rentals fetched by id |
| Draft rating comment | Suggested comment text the user can edit |

No embeddings or vector DB in this phase — each request loads the needed rows from MySQL, then calls OpenRouter.

```mermaid
flowchart LR
  UI[React_AI_UI] -->|Bearer_optional| AiRoutes["/ai/*"]
  AiRoutes --> OpenRouter[OpenRouter_Chat_API]
  AiRoutes --> Tools[rentalServices_Knex]
  OpenRouter --> AiRoutes
  Tools --> AiRoutes
  AiRoutes --> UI
```

### Server

- New module layout: `server/src/services/aiService.js`, `controllers/aiController.js`, `routes/aiRoute.js`, mounted in [`server/src/index.js`](server/src/index.js) as `/ai`.
- Env: `OPENROUTER_API` (already present), plus `OPENROUTER_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free`, optional `OPENROUTER_BASE_URL=https://openrouter.ai/api/v1`.
- HTTP: OpenAI-compatible `POST /chat/completions` with `Authorization: Bearer ${OPENROUTER_API}` and required OpenRouter headers (`HTTP-Referer`, `X-Title` for app identity).
- **Structured outputs only** where filters are needed (JSON schema / strict parse); never execute model-generated SQL.
- Rate-limit `/ai` harder than public search; fail with clear JSON if key/model missing or free-model rate-limited.
- Mock/fallback path that returns canned JSON when `OPENROUTER_API` is unset (local offline demo).

### Endpoints (first ship)

1. **`POST /ai/parse-search`** — natural language → allowlisted filter object matching `SEARCH_PARAM_KEYS` in [`rentalControllers.js`](server/src/controllers/rentalControllers.js). Client fills SearchFilters / runs existing `GET /rentals`.
2. **`POST /ai/summarise-rental/:id`** — load rental via `rentalServices`, prompt model with title/description/amenities/facts, return short bullet summary for detail page.
3. **`POST /ai/compare-rentals`** — implemented in `aiService.compareRentals(ids)`:
   - Body: `{ ids: number[] }` with **2–3** rental ids (400 if outside that range).
   - Load each rental via `rentalServices` (404 if any id missing).
   - Prompt OpenRouter with structured facts (title, suburb, rent, beds/baths/parking, amenities, rating) — not raw unbounded dumps.
   - Response JSON: short per-listing summary bullets + a trade-offs / “best for” section the compare UI can render.
4. **`POST /ai/draft-rating-comment`** (auth) — draft comment from stars + listing facts; user edits before submit.

Later (still non-RAG): recommend-from-ratings using `GET /ratings` history (Phase 3 data).

### Client

- Search: “Ask AI” box on [`SearchRentals.jsx`](client/src/pages/SearchRentals.jsx) → parse-search → apply filters.
- Detail: “Summarise listing” on [`RentalDetail.jsx`](client/src/pages/RentalDetail.jsx).
- Compare: select 2–3 listings (e.g. from search or favourites) → compare panel.
- Rating: optional “Draft comment” beside [`RatingWidget.jsx`](client/src/components/ratings/RatingWidget.jsx).
- Loading / error / “demo data” note near AI panels; never block core browse if AI is down.

### Safety

- Prompt injection: treat listing text as untrusted data; instructions stay in system prompt.
- Cap input size (description truncation).
- Log usage lightly; no secrets in client bundles.

---

## Phase 5 — Light RAG (semantic / “vibe” search)

Add only after Phase 4 works. Structured filters (beds, rent, postcode) stay on Knex; RAG covers fuzzy natural-language matching over listing **text**.

**Fit:** “quiet near a park”, “good for students with a study nook”, “pet-friendly with outdoor space” — queries SQL filters cannot express well.

### Approach

```mermaid
flowchart LR
  IndexJob[Index_descriptions_amenities] --> VectorStore[Embeddings_store]
  Query[User_vibe_query] --> EmbedQ[Embed_query]
  EmbedQ --> VectorStore
  VectorStore --> TopK[Top_k_rental_chunks]
  TopK --> OpenRouter
  OpenRouter --> Answer[Ranked_matches_or_answer]
```

- Chunk/embed listing `description` + `amenities` (and maybe title/suburb) offline or via a one-off index script.
- Store vectors in a simple local store (e.g. SQLite/JSON + in-memory, or a small vector DB) — keep ops light for a portfolio demo.
- **`POST /ai/semantic-search`**: embed query → retrieve top‑k chunks → optional LLM step to rank/explain why they match → return rental ids the client can open.
- Reuse OpenRouter for embeddings **or** a free/local embedding model; generation still uses `nvidia/nemotron-3-ultra-550b-a55b:free`.
- Optional: RAG-backed Q&A over search results (“which of these have parking and a balcony?”) using only the retrieved set as context.

### Out of scope for Phase 5

- Replacing `/rentals/search` with vectors  
- Fine-tuning or multi-agent RAG pipelines  
- Indexing the entire dump on every request (index once, refresh on demand)

---

## Phase 6 — Dockerize (run on any machine)

The full stack should be **containerised** so anyone with Docker can run the project without manually installing MySQL, Node, or matching local OS quirks.

### Target layout

- Root [`docker-compose.yml`](docker-compose.yml) with services:
  - **`db`** — MySQL, initialise from [`server/dump.sql`](server/dump.sql) (or a trimmed init script) via `/docker-entrypoint-initdb.d`
  - **`server`** — Express API (HTTPS or HTTP-in-container behind a simple proxy; document the chosen approach)
  - **`client`** — Vite/React build served by nginx (prod) and/or a `client-dev` profile for hot reload
- [`server/Dockerfile`](server/Dockerfile) and [`client/Dockerfile`](client/Dockerfile)
- Compose reads env from `.env` / `server/.env` via `env_file` — **never bake `OPENROUTER_API` or DB passwords into images**
- Client `VITE_API_URL` pointed at the compose-published API URL
- Optional one-command docs in root README: `docker compose up --build`

### Requirements

- Works on macOS, Windows (Docker Desktop), and Linux with the same compose file  
- Persistent DB volume so data survives restarts  
- Healthchecks so `server` waits for MySQL ready  
- `.dockerignore` for `node_modules`, `.git`, large local artefacts  
- Document ports (e.g. client `5173`/`80`, API `3000`, MySQL `3306` internal)

### Notes

- Can be started **early** (after Phase 0/1) so later AI/RAG work is developed against a portable stack; listed as Phase 6 so the roadmap stays feature-first, but treat Docker as parallel infrastructure when useful.
- Keep `rentalapi-tests` runnable against the compose API (`https://localhost:3000` or the documented URL).

---

## Suggested build order

1. Disclaimer + `.env.example` / README stubs  
2. Phase 1 bugs (title, sort, debug gate, `VITE_API_URL`)  
3. Phase 2 error middleware + password parity  
4. Phase 4 AI skeleton + `parse-search` + `summarise-rental` + `compare-rentals`  
5. Phase 3 comments / favourites / similar as time allows  
6. Phase 5 light RAG semantic search  
7. Phase 6 Docker Compose (or earlier in parallel once the API URL is centralised)  

---

## Out of scope for this roadmap

- Changing official CAB230 test expectations in a breaking way  
- Multi-agent swarms, fine-tuning, or scraping new listing data  
- Putting the OpenRouter key in the frontend  
- Kubernetes / cloud orchestration beyond single-host Docker Compose
