# NOVARA — Database Schema

Database: Cloudflare D1 (`novara-db`). Migration: `worker/migrations/0001_init.sql`.

## categories

- id TEXT PRIMARY KEY
- slug TEXT NOT NULL UNIQUE
- name TEXT NOT NULL
- description TEXT
- created_at TEXT NOT NULL DEFAULT now
