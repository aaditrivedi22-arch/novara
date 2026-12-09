# NOVARA — Database Schema

Database: Cloudflare D1 (`novara-db`). Migration: `worker/migrations/0001_init.sql`.

## categories

- id TEXT PRIMARY KEY
- slug TEXT NOT NULL UNIQUE
- name TEXT NOT NULL
- description TEXT
- created_at TEXT NOT NULL DEFAULT now

## products

- id TEXT PRIMARY KEY
- slug TEXT NOT NULL UNIQUE
- name TEXT NOT NULL
- brand TEXT NOT NULL
- category_id TEXT NOT NULL REFERENCES categories(id)
- price REAL NOT NULL
- compare_at_price REAL
- currency TEXT NOT NULL DEFAULT 'USD'
- rating REAL NOT NULL DEFAULT 0
- review_count INTEGER NOT NULL DEFAULT 0
- in_stock INTEGER NOT NULL DEFAULT 1
- is_new INTEGER NOT NULL DEFAULT 0
- is_best_seller INTEGER NOT NULL DEFAULT 0
- is_sale INTEGER NOT NULL DEFAULT 0
- short_description TEXT NOT NULL
- description TEXT NOT NULL
- features TEXT NOT NULL DEFAULT '[]' (JSON array)
- images TEXT NOT NULL DEFAULT '[]' (JSON array)
- variants TEXT NOT NULL DEFAULT '[]' (JSON array)
- tags TEXT NOT NULL DEFAULT '[]' (JSON array)
- created_at TEXT NOT NULL DEFAULT now

## users

- id TEXT PRIMARY KEY
- email TEXT NOT NULL UNIQUE
- password_hash TEXT NOT NULL
- first_name TEXT NOT NULL
- last_name TEXT NOT NULL
- created_at TEXT NOT NULL DEFAULT now

## orders

- id TEXT PRIMARY KEY
- number TEXT NOT NULL UNIQUE
- user_id TEXT REFERENCES users(id)
- email TEXT NOT NULL
- status TEXT NOT NULL DEFAULT 'pending'
- subtotal REAL NOT NULL
- shipping REAL NOT NULL
- tax REAL NOT NULL
- total REAL NOT NULL
- shipping_address TEXT NOT NULL (JSON)
- created_at TEXT NOT NULL DEFAULT now

## order_items

- id TEXT PRIMARY KEY
- order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE
- product_id TEXT NOT NULL
- variant_id TEXT
- name TEXT NOT NULL
- price REAL NOT NULL
- quantity INTEGER NOT NULL

## Notes

- No seed data migration exists yet.
- JSON columns store arrays/objects as text.
- Foreign keys are defined; enforce with `PRAGMA foreign_keys = ON`.
- Append new migrations as `0002_*.sql`, etc. Do not edit `0001_init.sql` after deploy.

## Foundation tables (migration 0004)

- users: id PK, email unique, password_hash, names, role, status, timestamps.
- addresses: id PK, user_id FK users, label, line1, line2, city, region, postal_code, country, is_default, timestamps.
- products: existing table plus status, sku, stock_quantity, is_demo, updated_at.
- categories: existing table plus updated_at.
- product_images: id PK, product_id FK products, src, alt, sort_order, created_at.
- product_variants: id PK, product_id FK products, sku unique, name, value, price_override_cents, stock_quantity, in_stock, sort_order, timestamps.
- inventory: id PK, product_id FK, variant_id FK product_variants, quantity, reserved_quantity, version, updated_at; unique(product_id, variant_id).
- carts: id PK, user_id FK users (nullable), session_id, status, timestamps.
- cart_items: id PK, cart_id FK carts, product_id FK products, variant_id FK product_variants, quantity > 0, unit_price_cents, timestamps; unique(cart_id, product_id, variant_id).
- wishlists: id PK, user_id FK users, name, timestamps.
- wishlist_items: id PK, wishlist_id FK wishlists, product_id FK products, variant_id FK product_variants, created_at; unique(wishlist_id, product_id, variant_id).
- orders: existing table plus payment_status, coupon_id, shipping_address_id, billing_address_id, updated_at.
- order_items: existing table plus updated_at.
- payments: id PK, order_id FK orders, provider, provider_payment_id unique per provider, amount_cents, currency, status, timestamps.
- suppliers: id PK, name, contact_email, status, timestamps.
- supplier_products: id PK, supplier_id FK suppliers, product_id FK products, supplier_sku, cost_cents, lead_time_days, timestamps; unique(supplier_id, product_id).
- shipments: id PK, order_id FK orders, carrier, tracking_number, status, shipped_at, delivered_at, timestamps.
- shipment_events: id PK, shipment_id FK shipments, status, message, event_at, created_at.
- coupons: id PK, code unique, type (percent/fixed), value, min_order_cents, usage_limit, starts_at, ends_at, status, timestamps.
- coupon_redemptions: id PK, coupon_id FK coupons, user_id FK users, order_id FK orders, redeemed_at; unique(coupon_id, order_id).
- returns: id PK, order_id FK orders, order_item_id FK order_items, reason, status, refund_amount_cents, timestamps.
- reviews: id PK, product_id FK products, user_id FK users, rating 1-5, title, body, status, timestamps.
- audit_logs: id PK, actor_id, action, entity_type, entity_id, metadata JSON, created_at.

Relationships:
- users 1..* addresses, carts, wishlists, orders, reviews, coupon_redemptions, audit_logs.
- products 1..* product_images, product_variants, inventory rows, cart_items, wishlist_items, order_items, reviews, supplier_products.
- orders 1..* order_items, payments, shipments, returns, coupon_redemptions.
- shipments 1..* shipment_events.
- coupons 1..* coupon_redemptions.
- suppliers 1..* supplier_products.

Money values in new tables use integer cents. Payment card data is never stored.

## Auth and account tables (migration 0005)

- sessions: id PK, user_id FK users, token_hash unique, expires_at, created_at, last_seen_at.
- auth_tokens: id PK, user_id FK users, type (password_reset/email_verification), token_hash unique, expires_at, used_at, created_at.
- rate_limits: id PK, key, count, window_start; unique(key, window_start).
- users gains email_verified.

Passwords are stored only as PBKDF2 hashes. Session tokens are stored only as SHA-256 hashes. Reset and verification tokens are stored only as SHA-256 hashes.
Concurrent stock updates use inventory.quantity checks and version increments.
Migrations are forward-only; production changes require new migration files.

## Catalogue additions (migration 0002)

Products table gains:
- status TEXT NOT NULL DEFAULT 'draft' (draft, active, archived)
- sku TEXT (unique)
- stock_quantity INTEGER NOT NULL DEFAULT 0
- is_demo INTEGER NOT NULL DEFAULT 0

Indexes added:
- idx_products_sku (unique)
- idx_products_status
- idx_products_category
- idx_products_created_at
- idx_products_price
- idx_products_name
- idx_categories_slug

Seed data (migration 0003) inserts 4 categories and 10 clearly labelled demo products.
