# NOVARA — Architecture

Last updated: 2026-12-09. This document describes the actual project state, not only the intended design.

## Overview

NOVARA is a single-brand, mobile-first dropshipping e-commerce platform.
Frontend: React 19 + TypeScript + Vite.
Backend: Cloudflare Workers + D1 + R2.

## Actual folder structure

```
/
├── src/
│   ├── components/   # Reusable UI, layout, product, cart components
│   ├── context/      # React contexts: cart, wishlist, auth (demo)
│   ├── data/         # DEMO sample data, clearly marked
│   ├── lib/          # Pure helpers (format, storage)
│   ├── pages/        # Route-level page components
│   ├── styles/       # Design tokens + global + component CSS
│   └── types/        # Shared domain types
├── worker/           # Cloudflare Worker API
│   ├── src/
│   └── wrangler.toml
├── docs/             # Project documentation
├── public/
└── index.html
```

Planned but not yet created: `src/app`, `src/features`, `src/hooks`, and `tests`. These are documented here and will be added only when needed.

## Data flow (current)

- Demo catalog data lives in `src/data/*` and is marked DEMO.
- Cart and wishlist persist to localStorage via context providers.
- Auth is a client-side demo session (no real auth yet).
- Checkout collects details but performs no real payment, shipment, or supplier calls.
- All prices are in USD.

## Routes

- `/` Home
- `/products` Product listing
- `/products/:slug` Product details
- `/category/:slug` Category
- `/search?q=` Search
- `/cart` Cart
- `/wishlist` Wishlist
- `/login`, `/register` Auth
- `/checkout` Checkout
- `/account` Account dashboard
- `/account/orders` Order history
- `/contact` Contact
- `*` Not found

## Backend (Cloudflare)

- Worker exposes `/api/*` (health, products, categories; demo/empty).
- D1 stores products, categories, users, orders, order_items.
- R2 stores product images (binding present, no uploads yet).
- No fake payment, shipment, or supplier integrations are implemented.

## Naming conventions

- Components: PascalCase files and exports (`ProductCard.tsx`).
- Hooks: `useX` prefix, camelCase files (`useCart.ts`).
- Contexts: `XContext.tsx`, provider `XProvider`, hook `useX`.
- Pages: `XPage.tsx`.
- Types: domain types in `src/types/*.ts`, one file per domain.
- CSS: tokens in `tokens.css`, globals in `global.css`, components in `components.css`.
- Worker endpoints: `/api/<resource>` with plural nouns.

## Reusable component conventions

- Primitives live in `src/components/ui/`.
- Layout components live in `src/components/layout/`.
- Domain components live in `src/components/<domain>/`.
- Components accept props typed with interfaces; avoid `any`.
- Prefer composition over prop drilling; use context for cross-cutting state.
- Keep components small; split when a file exceeds ~200 lines.

## API and error-handling conventions

- All API routes are under `/api/`.
- Responses use JSON with a consistent shape:
  - Success: `{ data, ... }` or resource-specific payload.
  - Error: `{ error: string, code?: string }` with proper HTTP status.
- CORS is restricted to known origins in production (currently wildcard for local dev).
- Client API calls go through a single client module (`src/lib/api.ts`, to be added).
- Errors are surfaced to the user; no silent failures.

## Accessibility

- Semantic HTML, keyboard navigation, focus rings, ARIA labels, reduced-motion support.

## Scaling notes

- Add React Query when wiring real API.
- Move cart/wishlist to server once auth exists.
- Image optimization via Cloudflare Image Resizing / R2.
- Add pagination and server-side search.
