# Happy Couples — Web

Vue 3 / Vite / Tailwind storefront + admin SPA (RTL, Arabic). Static build, deployable anywhere.

## Setup

```bash
npm install
npm run dev     # dev server on :5173 (proxies /api → :4000 for development)
```

## Build for production

```bash
npm run build   # outputs static files to dist/
npm run preview # local preview of the build
```

## API URL (set this before you build/deploy)

The API base URL is a single hard-coded constant at the top of:

```
src/api/client.js
```

Change that one line whenever you change hosts (examples are in the file):

```js
// 'http://localhost:4000/api'    → local API
// 'https://api.example.com/api'  → API on its own domain
// '/api'                         → same origin (behind a reverse proxy)
export const API_BASE = 'http://localhost:4000/api';
```

## Deploy

`npm run build` produces a static `dist/` folder — upload it to any static host.

- If the API is on the **same origin**, keep `API_BASE = '/api'` and proxy `/api` to the API.
- If the API is on its **own host/domain**, set `API_BASE` to that full URL.
- `public/.htaccess` provides the SPA deep-link fallback on Apache (e.g. Alwaysdata).
- `nginx.conf` + `Dockerfile` are an optional Nginx/Docker packaging example.