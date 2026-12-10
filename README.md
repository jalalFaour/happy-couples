# هابي كوبلز (Happy Couples)

Arabic-only, mobile-first lingerie catalog storefront with cart and WhatsApp ordering.

This repository contains two independent, self-contained apps:

| Folder | What it is |
| --- | --- |
| [`api/`](api/) | Node 20 / Express / MongoDB backend (public API + admin). |
| [`web/`](web/) | Vue 3 / Vite / Tailwind storefront + admin SPA. |

There is **no root `package.json` and no root `.env`** — each app has its own.

- **Backend:** see [`api/README.md`](api/README.md)
- **Frontend:** see [`web/README.md`](web/README.md)

## Quick start

```bash
# 1) API
cd api
cp .env.example .env      # then set MONGO_URI, JWT_SECRET, ADMIN_PASSWORD, Cloudinary keys
npm install
npm run db:dev            # terminal 1: local MongoDB replica set
npm run seed              # terminal 2: admin + demo data
npm start                 # terminal 3: API on :4000

# 2) Web
cd web
npm install
npm run dev               # Vite on :5173
```

Before building/deploying the web app, set the API URL at the top of `web/src/api/client.js`.