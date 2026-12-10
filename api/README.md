# Happy Couples — API

Node 20 / Express / Mongoose backend: public store endpoints, the cart + WhatsApp flow,
and the admin API. This project is fully self-contained and deployable on its own.

## Prerequisites
- Node.js ≥ 20
- MongoDB running as a single-node replica set (order transactions require it).

## Setup

```bash
cp .env.example .env      # then set MONGO_URI, JWT_SECRET, ADMIN_PASSWORD (and Cloudinary keys)
npm install
npm run db:dev            # terminal 1: local single-node replica set on :27017
npm run seed              # terminal 2: admin + settings + demo data
npm start                 # terminal 3: API on :4000 (also serves /api-docs)
```

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | `node --watch src/server.js` |
| `npm start` | run the API |
| `npm run seed` | seed admin + demo data |
| `npm run db:dev` | local MongoDB replica set (data stored in `./.mongodb-data`) |
| `npm run prepare-mongo` | pre-warm the mongodb-memory-server binary for tests |
| `npm test` | Vitest + supertest integration suite |
| `npm run lint` | ESLint |

## Environment variables

Copy `.env.example` to `.env` (in this folder) and fill the values. See the example file
for documentation. Key variables: `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`,
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SITE_URL`, `NODE_ENV`, `PORT`.

## Deploy

The included `Dockerfile` and `docker-compose.yml` run MongoDB and the API together:

```bash
docker compose up -d --build
```

For a non-Docker host: `npm install --omit=dev`, set the environment variables, then `npm start`.