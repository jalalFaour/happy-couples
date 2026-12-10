# هابي كوبلز (Happy Couples)

Arabic-only, mobile-first lingerie catalog storefront with a cart and WhatsApp ordering.
No customer accounts, no online payment. Visitors browse, add to a cart, and send the order
via WhatsApp; the single admin manages the catalog, stock, orders, banners, presets and
settings.

- **Storefront:** banners carousel → category chips → product grid → product page (colors, sizes, qty) → cart → WhatsApp.
- **Admin:** dashboard analytics, products with a variant builder, categories, presets, banners, shipping companies, orders, settings.
- **Currency:** products store a single base price in USD; the admin sets a `usdToSypRate` and a global `displayCurrency` (SYP/USD). All display prices are computed server-side.

---

## Tech stack

- **API:** Node 20 · Express · Mongoose · MongoDB (single-node **replica set** for transactions) · zod · helmet · cors · rate-limit · bcryptjs · JWT (httpOnly cookie) · pino · swagger-ui-express · yaml · cloudinary · compression.
- **Web:** Vue 3 (`<script setup>`) · Vite · Pinia · Vue Router · Tailwind CSS 3 · `@fontsource/tajawal` (self-hosted) · `browser-image-compression` (admin) · Chart.js + vue-chartjs (dashboard).
- **Tests:** Vitest + supertest + `mongodb-memory-server`.

## Repository layout

```
store/api        Express API (config / models / routes / controllers / services / middleware / utils)
store/web        Vue 3 SPA (storefront + admin, RTL, single strings.js)
docs             core-doc.md + openapi.yaml (served at /api-docs)
deploy           Dockerfile.api, Dockerfile.web, nginx.conf
```

## Prerequisites

- Node.js ≥ 20 and npm.
- A MongoDB deployment that supports transactions. Atlas supports transactions on its
  replica-set clusters; for local MongoDB, configure a single-node replica set.

The easiest path is the built-in dev database script — it uses your local MongoDB install
and initiates the replica set automatically:

```bash
npm run db:dev     # starts mongod --replSet rs0 on 127.0.0.1:27017 (keep terminal open)
```

Or start MongoDB manually as a replica set:

```bash
mongod --replSet rs0 --dbpath ./data/db --port 27017
mongosh --eval "rs.initiate()"
```

For local development, set `MONGO_URI=mongodb://127.0.0.1:27017/happy_couples?replicaSet=rs0`
(see `.env.example`). For MongoDB Atlas, use the connection string supplied by Atlas; do
not add `replicaSet=rs0` to it manually.

## Local development

```bash
cp .env.example .env        # then fill in JWT_SECRET, ADMIN_PASSWORD, Cloudinary keys
npm install
npm run db:dev              # terminal 1: single-node replica set (if not already running)
npm run seed                # creates admin + defaults + demo data
npm run dev:api             # terminal 2: API on :4000 (also serves /api-docs)
npm run dev:web             # terminal 3: Vite dev server on :5173 (proxies /api → :4000)
```

Storefront: http://localhost:5173 — Admin: http://localhost:5173/admin
Swagger: http://localhost:4000/api-docs

## Production (local run, no Docker)

Build and serve the compiled frontend; the API proxy is configured so the `/api` calls work.

```bash
npm run db:dev       # terminal 1: single-node MongoDB replica set
npm run start:api    # terminal 2: run the API on :4000 (no --watch)
npm run build        # build the frontend into store/web/dist
npm run start:web    # serve dist via `vite preview` on :4173 (SPA fallback + /api proxy)
```

Alternatively serve the static build with `http-server` (proxies `/api`, but has no SPA
deep-link fallback for `/cart` / `/p/:slug` on hard refresh):

```bash
npm run serve:web    # npx http-server store/web/dist -p 8080 -P http://localhost:4000 -c-1
```

For real production, `docker compose up -d --build` (Nginx serves the build + proxies `/api`),
or point any static host at `store/web/dist` and proxy `/api`, `/api-docs`, `/share` to the API.
The production frontend build uses `/happy_couples_store/` as its base path for the
Alwaysdata deployment. Set the Alwaysdata static site root to `store/web/dist`, rebuild
with `npm run build`, and upload the contents of `dist`. The included `.htaccess` provides
the SPA fallback needed when refreshing routes such as `/p/example` or `/admin`. The
production API URL defaults to `/happy_couples/api`; override it at build time with
`VITE_API_BASE` if the API is mounted at a different URL.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string. Local MongoDB must use a replica set; use the URI supplied by Atlas for Atlas deployments. |
| `JWT_SECRET` | Secret for signing admin JWTs |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seeded once by `npm run seed` |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Direct admin image uploads |
| `SITE_URL` | Public origin (used in WhatsApp links, sitemap, share tags) |
| `NODE_ENV`, `PORT` | Runtime env / port |

If Atlas reports that it cannot connect to any servers, check **Atlas → Network Access**
and allow the public IP address of the machine running the API (your computer for local
development, or the hosting provider's outbound IP in production). Do not use
`0.0.0.0/0` as a permanent allowlist rule.

## Cloudinary setup

1. Create a Cloudinary account and copy the cloud name + API key/secret into `.env`.
2. Admin uploads are signed server-side (`GET /api/admin/uploads/signature`) and uploaded
   **directly** from the browser after client-side compression via `browser-image-compression`.
3. Delivery uses `f_auto,q_auto,c_fill` transformation URLs with responsive `srcset`.

Without Cloudinary keys, the admin image uploader falls back to local object URLs for
development (store restart invalidates them).

## Running tests

```bash
npm test      # Vitest + supertest + mongodb-memory-server (replica set)
```

Tests cover: home/products listing, cart create/edit/persistence flags, WhatsApp message,
admin auth, atomic stock deduction on order creation, insufficient-stock 409, order
status flow and single stock revert on return.

The test suite needs a MongoDB binary: it looks for a locally-installed `mongod` first
(`HC_MONGOD_BINARY` / `MONGOMS_SYSTEM_BINARY` env, common install paths, then `PATH`).
If none is found it falls back to `mongodb-memory-server`, which downloads its own binary
once. You can pre-warm that download with `npm run prepare-mongo`.

## Deployment (VPS)

`docker-compose.yml` brings up the full stack: MongoDB (single-node replica set + volume),
one-shot replica-set init, one-shot seed, the API, and Nginx serving the built Vue app.

```bash
cp .env.example .env   # set JWT_SECRET, ADMIN_PASSWORD, SITE_URL, Cloudinary keys
docker compose up -d --build
```

- Web: port `80` (Nginx proxies `/api`, `/api-docs`, `/share` to the API).
- Social crawlers (WhatsApp/Facebook/Telegram/Twitter/…) hitting `/p/*` are proxied to
  `GET /share/p/:slug` which returns Open Graph/Twitter meta and redirects.
- A `certbot` service is commented in `docker-compose.yml` for Let's Encrypt HTTPS.

## Daily backup (mongodump cron example)

On the host, add a cron job (e.g. 03:00) that dumps the MongoDB volume and prunes old files:

```cron
0 3 * * * docker compose -f /opt/happy-couples/docker-compose.yml exec -T mongo \
  mongodump --uri="mongodb://localhost:27017/happy_couples" --archive=/backup/happy-couples-$(date +\%F).gz \
  && find /backup -name '*.gz' -mtime +14 -delete
```

## API documentation

- Interactive OpenAPI/Swagger UI: `GET /api-docs`.
- Source of truth: `docs/openapi.yaml`. Keep it in sync with `src`.
- Error shape everywhere: `{ "error": { "code", "message", "details?" } }` with Arabic messages.

## Documentation

- `docs/core-doc.md` — architecture, data models, business rules, sequence diagrams, stock algorithm.
- `docs/openapi.yaml` — full REST API spec.

## License

Private project. Configure your own license as needed.
