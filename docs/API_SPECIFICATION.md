# NOVARA — API Specification

Base URL: Worker URL (local dev via wrangler). All routes under `/api/`.

## Current endpoints (demo)

### GET /api/health
Response 200:
```json
{ "ok": true, "service": "novara-api", "demo": true }
```

### GET /api/products
Response 200:
```json
{ "products": [], "total": 0, "demo": true }
```

### GET /api/categories
Response 200:
```json
{ "categories": [], "demo": true }
```

### OPTIONS /*
CORS preflight. Currently allows all origins (dev only).

## Planned endpoints (not implemented)

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- GET /api/products/:slug
- GET /api/categories/:slug
- POST /api/cart (server cart for logged-in users)
- POST /api/orders
- GET /api/orders
- GET /api/orders/:id

## Catalogue endpoints

### GET /api/products
Query params: category, q, sort (price-asc, price-desc, newest, popular), page, limit, status.
Response 200:
```json
{ "products": [], "total": 0, "page": 1, "limit": 12, "totalPages": 0 }
```

### GET /api/products/:slug
Response 200: `{ "product": { ... } }` or 404.

### GET /api/categories
Response 200: `{ "categories": [] }`

### POST /api/products (admin token required if ADMIN_TOKEN set)
Validates price, stock, status. Generates SKU if missing. Response 201.

### PUT/PATCH /api/products/:id (admin token required if ADMIN_TOKEN set)
Partial update with validation.

## Auth and account endpoints

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/password-reset/request
- POST /api/auth/password-reset/confirm
- POST /api/auth/verify-email/request
- POST /api/auth/verify-email/confirm
- GET/PUT /api/profile
- GET/POST/PUT/DELETE /api/addresses
- GET/POST /api/orders
- GET /api/wishlist
- POST/DELETE /api/wishlist/items/:productId

Sessions use HTTP-only, Secure (in production), SameSite=Strict cookies. Rate limits apply to login, registration, and password reset.

## Error format (convention)

```json
{ "error": "Human-readable message", "code": "OPTIONAL_CODE" }
```

Status codes: 400 (bad request), 401 (unauth), 403 (forbidden), 404 (not found), 500 (server error).

## Rules

- No fake payment, shipment, or supplier integrations.
- Real integrations are added only when configured.
- Secrets are stored in Cloudflare environment variables, never in code.
