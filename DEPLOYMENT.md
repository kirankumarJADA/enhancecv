# Deployment

- Frontend → Vercel
- Backend → Render
- Database → Supabase PostgreSQL

## 1. Database (Supabase)

1. Create a Supabase project.
2. Copy the session-pooler connection string (Project Settings → Database → Connection string → URI).
3. Tables are created automatically on server start (`initializeDatabase()` runs `CREATE TABLE IF NOT EXISTS …`), so no manual migration step is required.

## 2. Backend (Render)

- **Build command:** `cd server && npm install && npm run build`
- **Start command:** `cd server && node dist/index.js`
- **Environment variables:**
  - `DATABASE_URL` — Supabase connection string (secret)
  - `JWT_SECRET` — long random string (secret), **required in production**: at least 32 characters, and not the built-in development fallback. The server refuses to start otherwise. Generate with `openssl rand -hex 32`.
  - `APP_URL` — public URL of the frontend (used in verification/reset email links). **Required in production**: must be a valid `https://` URL pointing at the live frontend, not localhost — the server refuses to start otherwise, and reset emails fail closed (no token is created) if it becomes invalid at runtime. For this deployment: `APP_URL=https://enhancecv-orpin.vercel.app` on the **backend** service (the value lives with the API that builds the links, not on the frontend service).
  - `NODE_ENV=production`
  - optional AI agent: `AI_PROVIDER=openai`, `AI_API_KEY` (secret), `AI_MODEL`, `AI_TIMEOUT_MS`, `AI_MAX_RETRIES`, `AI_MAX_ITERATIONS`
  - optional billing: `STRIPE_SECRET_KEY` (secret), `STRIPE_PRICE_PRO`, `STRIPE_PRICE_PREMIUM`, `STRIPE_WEBHOOK_SECRET` (secret)
  - optional email: `EMAIL_PROVIDER` (`resend`|`sendgrid`|`brevo`), `EMAIL_API_KEY` (secret), `EMAIL_FROM`
    - For Brevo (domain `curevo.dpdns.org` already authenticated in Brevo):
      - `EMAIL_PROVIDER=brevo`
      - `EMAIL_API_KEY=<your Brevo API key>` — add it as a Render **secret environment variable** (never in code, docs or logs)
      - `EMAIL_FROM=noreply@curevo.dpdns.org` — must be a sender authenticated in Brevo (Senders, or the domain itself)
      - Brevo sender name is set by the code to `Curevo AI`; verification links use `APP_URL`
  - optional job discovery: `JOBS_API_URL`, `JOBS_API_KEY` (secret)
  - optional company research: `RESEARCH_SEARCH_API_URL`, `RESEARCH_SEARCH_API_KEY` (secret)
  - optional monitoring: `SENTRY_DSN` (secret)
  - optional admin bootstrap: `ADMIN_EMAILS` (comma-separated)
  - optional: `WEB_DIST` if you serve the frontend from the same service
- Every optional integration degrades gracefully: the app boots and all core resume features work without them.
- Add the webhook endpoint `https://YOUR-RENDER-SERVICE.onrender.com/api/billing/webhook` in the Stripe dashboard (subscription events) when billing is enabled.
- TLS to Supabase is enabled automatically for non-localhost hosts (`src/db/db.ts`).

## 3. Frontend (Vercel)

- **Root directory:** `web`
- Build command `npm run build` (default framework detection: Vite).
- **Environment variable (required):** `VITE_API_URL=https://curevo-ai.onrender.com` — baked into the bundle at build time; the frontend sends every request to `${VITE_API_URL}/api/...` with `credentials: 'include'`. Without it, the frontend falls back to same-origin `/api/...` (local dev via the Vite proxy).

### Cross-origin connection (Vercel → Render)

The deployed frontend and backend are on different origins, so:

1. **CORS:** the backend allow-lists the frontend origin — set `FRONTEND_URL=https://enhancecv-orpin.vercel.app` on Render. Local dev origins (`http://localhost:5173` etc.) are always allowed. There is no wildcard; requests without an Origin header (Stripe webhooks, server-to-server) pass through.
2. **Cookies:** in production the session cookie is `HttpOnly; Secure; SameSite=None` — required for cross-site requests. Local development keeps `SameSite=Lax`. Never relax this to a wildcard-origin policy.
3. Preflight (`OPTIONS`) requests are answered automatically for all routes with `Content-Type` and `Authorization` allowed.

No Vercel rewrite is required: the browser calls the Render origin directly.

## 4. Local development

```bash
# database
docker compose up -d

# server
cd server
cp .env.example .env   # set DATABASE_URL=postgres://postgres:ecvlocal@localhost:5434/enhancecv
npm run dev            # http://localhost:4000

# web (separate shell)
cd web
npm run dev            # http://localhost:5173 (proxies /api → :4000)
```

## 5. Tests

The integration suite runs against a real PostgreSQL database:

```bash
# start the test database (same container is reused; DB name differs)
docker run -d --name ecv-pg -e POSTGRES_PASSWORD=ecvlocal \
  -e POSTGRES_DB=enhancecv_test -p 5434:5432 postgres:15-alpine

cd server
npm test               # uses TEST_DATABASE_URL or the default above
```

`TEST_DATABASE_URL` overrides the target database. Tables are truncated between runs; never point the test suite at a database holding real data.

## Optional LinkedIn public previews

Set `BRAVE_SEARCH_API_KEY` on the Render backend and redeploy it. Get the key from the [Brave Search API dashboard](https://api-dashboard.search.brave.com/). Keep it out of Vercel frontend variables. An existing `RESEARCH_SEARCH_API_URL` provider is used when no Brave key is set. The NVIDIA key is separate.

Check `GET /api/public/linkedin/status` for `profileLookupAvailable`. This reports configuration only. To verify retrieval, use your own indexed public LinkedIn profile in the optimizer. Confirm the preview matches before importing a headline. The search provider receives a site-restricted query containing the profile slug after consent. Results are limited to the matching public title and search excerpt. Full profile access and private sections are outside this integration.

Without a search provider or an exact result, users can paste their headline, About and skills for a local quick review. Submitting the full optimizer separately sends the form and available CV to the backend.

### AI routing

Set credentials only on the API server. Use `AI_PROVIDER=nvidia` with `NVIDIA_API_KEY`, or `AI_PROVIDER=openai-compatible` with `AI_API_KEY`. Set `AI_MODEL` and, for a custom endpoint, `AI_BASE_URL` including its API version path. Keep the endpoint and credential paired when switching providers.

Set `AI_FALLBACK_MODEL` to another model available with the same endpoint and credentials to enable one fallback attempt after throttling, timeouts or server errors. Leave it empty to disable fallback. The server retries 429s with exponential backoff and jitter within the configured retry budget. Each server instance allows three concurrent provider calls, with up to eight waiting for up to three seconds. The public route's per-IP and global limits still apply. Redeploy the API after changing variables.
