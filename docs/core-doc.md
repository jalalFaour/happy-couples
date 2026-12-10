# هابي كوبلز (Happy Couples) — Core Documentation

Arabic-only, mobile-first lingerie catalog storefront with cart and WhatsApp ordering.
Single admin manages catalog, stock, orders, banners, presets and settings. Visitors browse,
add to cart, and send an order by WhatsApp. No customer accounts, no online payment.

- **Storefront flow:** banners carousel → category chips → product grid → product page (colors, sizes, qty) → cart → WhatsApp.
- **Currency:** products store a single base price in **USD**; the admin sets a `usdToSypRate`
  and a global `displayCurrency` (SYP or USD). The API always returns USD amounts plus a
  server-computed `displayPrice`/`displayCurrency` so clients never do math.

---

## 1. Architecture overview

```
                      ┌─────────────────────────────┐
   Browser (Vue 3)    │  Nginx (deploy/web)         │
   storefront /admin  │  SPA fallback + /api proxy  │
   ────────────────►  └──────────┬──────────────────┘
                                 ▼
                     ┌─────────────────────────────────────────┐
                     │  Express API  (Node 20, ES modules)      │
                     │  helmet · cors · rate-limit · zod · jwt  │
                     │  routes → controllers → services → models│
                     └──────────┬──────────────────────────────┘
                                ▼
                     ┌─────────────────────────────────────────┐
                     │  MongoDB (single-node replica set)       │
                     │  transactions for stock · TTL indexes    │
                     └─────────────────────────────────────────┘
                                │
                                ▼
                     Cloudinary (admin uploads only, signed)
```

The API is layered: **routes** (middleware + controller wiring only), **controllers** (thin,
zod validation, auth scoping, call services), **services** (all business logic), **models**
(schema + indexes only). No business logic lives in routes.

## 2. Repository layout

```
/store/api            Express + Mongoose API
  src/config          env, db, cloudinary, jwt
  src/models          Mongoose schemas + indexes
  src/routes          router wiring
  src/controllers     thin route handlers
  src/services        business logic (stock, cart, order, product, analytics, upload)
  src/middleware      auth, error, validate, rate-limit
  src/utils           ApiError, send, currency, slug, asyncHandler, nanoid
  src/app.js          app bootstrap (no listen)
  src/server.js       connect + listen
  scripts/seed.js     admin + defaults + demo data
  tests/              vitest + supertest + mongodb-memory-server
/store/web            Vue 3 + Vite + Tailwind (storefront + admin)
  src/api             API client (no mocks)
  src/stores          Pinia stores
  src/views/store     storefront pages
  src/views/admin     admin panel pages
  src/components       shared components
  src/composables      composables
  src/strings.js      ALL Arabic UI strings in one file
/docs                 core-doc.md, openapi.yaml
/deploy               Dockerfile.api, Dockerfile.web, nginx.conf
```

## 3. Data models (field meanings)

All models use `timestamps: true`.

| Model | Key fields | Notes |
| --- | --- | --- |
| Category | `name, slug(unique), image, sortOrder, isActive` | slug auto-generated from Arabic name via latin transliteration fallback |
| ColorPreset | `name(unique), hex` | preset library for variant colors |
| SizePreset | `label(unique), sortOrder` | e.g. S, M, L, XL, Free Size |
| Product | `name, slug, description, categoryId, priceUSD, compareAtPriceUSD?, images[], hasVariants, stock, variants[], totalStock, isActive, isPinnedBestSeller, stats{}` | see product rules below |
| Banner | `image{publicId,url,width,height}, alt, linkPath, sortOrder, isActive, startsAt?, endsAt?` | `linkPath` must start with `/` |
| ShippingCompany | `name, phone, notes, isActive` | |
| Settings | singleton `{usdToSypRate, displayCurrency, whatsappNumber, storeName, bestSellerMode, bestSellerLimit, cartExpiryDays}` | |
| Admin | `email, passwordHash` | single document, seeded from env |
| Cart | `token, editKey, items[], status, orderId?, expiresAt, lastActivityAt` | references only, no prices |
| Order | `orderNumber, cartId, customer*, shippingCompany*, items[], totalUSD, usdToSypRateAtOrder, totalSYP, status, stockDeducted, stockReverted, statusHistory[]` | price snapshots |
| VisitorDay | `date(YYYY-MM-DD), visitorId` | unique index + 400-day TTL |
| DailyStat | `date(unique), visits, uniqueVisitors, productViews, addToCart` | |

**Product invariants**
- `hasVariants=true` ⇒ at least one variant, each with ≥1 size; `stock` unused.
- `hasVariants=false` ⇒ `variants: []` and `stock` is authoritative.
- `totalStock` is **always** server-computed: `hasVariants ? Σ(size.stock) : stock`.
- `compareAtPriceUSD` must be `> priceUSD` (discount badge); otherwise treated as absent.
- Indexes: `name_text` + `description_text`, `{categoryId,isActive}`, `{isPinnedBestSeller}`, `{totalStock}`.

## 4. Business rules

### 4.1 Stock
- Browsing/adding to cart never reserves or deducts stock.
- `PUT /carts/:token/items` validates requested qty against the **current** available stock for
  that exact color+size (or product stock) and rejects with a clear Arabic message when exceeded
  (the UI clamps to max as a pre-check, the server is authoritative).
- Stock is deducted **only** when the admin creates an order from a cart, atomically and race-safe:
  - Run inside a MongoDB transaction.
  - For each line use a guarded conditional update (array filters for variants, plain stock otherwise)
    and verify `modifiedCount===1`; if `0` the line has insufficient stock → abort.
  - After all lines deduct, recompute `totalStock` and increment `stats.sold`.
- If any line has insufficient stock, the API returns **409** with the list of problem lines;
  the admin UI lowers/removes the line and resubmits. Never partially deduct.

### 4.2 Cart lifecycle
- First add creates a cart via `POST /api/carts` returning `{ token, editKey }`; the web app
  stores both in localStorage with a cached copy of the cart for instant render/offline tolerance.
- Every change refreshes `expiresAt = now + cartExpiryDays`. A TTL index
  `{ expiresAt: 1, expireAfterSeconds: 0, partialFilterExpression: { status: 'active' } }`
  removes untouched carts after expiry. Ordered carts never auto-delete.
- If the server returns 404/410 for a stored cart, the client silently clears it and starts fresh.
- `SITE_URL/cart/:token` is read-only unless the request carries the editKey (`X-Cart-Key` header or
  localStorage). Cart items store product references only; prices are read live.
- Cart GET enriches each line with live product data (name, image by selected color, unit price,
  line total, `available` stock) and flags `isOutOfStock`/`exceedsStock`/`isUnavailable`.

### 4.3 Orders and statuses
- Admin pastes a **cart token or full link** (server parses either) into the "new order" screen.
  A preview with stock warnings is shown; then collects customer name/phone, active shipping
  company (dropdown), optional notes, and confirms.
- Confirming creates the order with price snapshots, deducts stock, sets
  `cart.status='ordered'` + `cart.orderId`, `stockDeducted=true`. A cart can become an order only
  once (guarded condition on cart status).
- Status flow: `placed → shipped → delivered_paid`. `returned` is allowed from any non-`returned`
  status; it reverts the deduction exactly once (guard `stockDeducted && !stockReverted`),
  decrements `stats.sold`, sets `stockReverted=true`. `returned` is terminal.
  Every change appends to `statusHistory`.

### 4.4 Currency & pricing
- Base price `priceUSD` (optional `compareAtPriceUSD`), SYP rate + `displayCurrency` in Settings.
- `GET /settings/public` returns rate + currency + whatsappNumber + storeName.
- API returns `priceUSD` plus `displayPrice` and `displayCurrency`; SYP is rounded to nearest
  **500**, thousands-separated, labeled "ل.س"; USD is two decimals with `$`. Western digits only.
- Compare-at shows struck-through with `-N%` badge: `round((1 - price/compareAt) * 100)`.

### 4.5 Sold-out products
- Grid: greyed out, "نفذت الكمية" overlay, disabled add button.
- Product page: sold-out sizes disabled with strikethrough, sold-out colors dimmed.
- Low stock (≤ 3 at selected size) shows "بقي X قطع فقط".

### 4.6 Best sellers
- `bestSellerMode='auto'`: top N by `stats.sold`.
- `'manual'`: `isPinnedBestSeller=true`, ordered by pin order.

## 5. Cart & order sequence diagrams

```mermaid
sequenceDiagram
  participant V as Visitor (Vue)
  participant A as API
  participant D as MongoDB
  V->>A: POST /api/carts (first add)
  A->>D: insert Cart(token, editKey, items)
  A-->>V: {token, editKey, cart}
  V->>V: localStorage.set(token, editKey, cart)
  V->>A: PUT /api/carts/:token/items (X-Cart-Key)
  A->>D: upsert line, refresh expiresAt
  A-->>V: enriched cart
  V->>A: GET /api/carts/:token/whatsapp
  A-->>V: {url, message}
  V->>V: location.href = wa.me/<whatsappNumber>?text=...
```

```mermaid
sequenceDiagram
  participant M as Admin (Vue)
  participant A as API
  participant D as MongoDB
  M->>A: GET /api/admin/carts/preview?ref=token-or-link
  A-->>M: cart + stock warnings
  M->>A: POST /api/admin/orders {ref, customer*, adjustments}
  A->>D: transaction: deduct stock, create Order, set cart.ordered
  alt any line insufficient
    A-->>M: 409 {problemLines}
  else success
    A-->>M: order
  end
```

## 6. Stock deduction algorithm (order create)

1. Load cart, reject if not `active` or already ordered.
2. For each line, load the product; snapshot name/price/image/color/size.
3. Open `mongoose.startSession()` transaction.
4. For each line call the guarded `$inc` update with array filters / plain stock; assert
   `modifiedCount===1`. On failure collect problem line and abort.
5. Recompute `totalStock` on affected products, `$inc` `stats.sold`.
6. Insert `Order` (snapshots + `orderNumber` from a counter), update cart → `status:ordered, orderId`.
7. Commit. On any error, abort → no partial deduction.

## 7. Caching & performance
- Memory cache (60s) for `GET /store/home` and `GET /categories`.
- Cloudinary transformation URLs (`f_auto,q_auto,c_fill`) + responsive `srcset` (320/480/640/960).
- `loading=lazy`, `decoding=async`, explicit width/height, blur-up placeholders.
- Route-level code splitting; admin bundle never ships to customers.
- Nginx gzip + immutable cache for hashed assets; Express `compression`.
- Products list/grid use pagination (`page`/`limit`, max 48).

## 8. Environment variables
`MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SITE_URL`, `NODE_ENV`, `PORT`.

## 9. Assumptions
- **Language:** project implemented in **JavaScript (ES modules)**, not TypeScript (per master spec).
- Order creation uses MongoDB transactions. Local MongoDB and Docker Compose use a
  single-node replica set named `rs0`; for Atlas, use the connection string Atlas provides
  (Atlas manages replica-set discovery).
- Demo/product placeholder images may use placeholder URLs (`picsum.photos`).
- `displayCurrency` default `SYP`; `usdToSypRate` default `15000` (configurable in Settings/seed).
- SYP rounding constant `500` defined in `src/utils/currency.js`.
- Public analytics events are best-effort (beacon), rate-limited, bot-filtered, and skip admin-authed requests.
- `orderNumber` uses a dedicated counter document to stay sequential and human-friendly.

## 10. Changelog
- 1.0.0 — initial full implementation (models, API, storefront, admin, docs, deploy).
