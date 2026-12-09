import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export function createTestEnv() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");

  const migrations = [
    "worker/migrations/0001_init.sql",
    "worker/migrations/0002_product_catalogue.sql",
    "worker/migrations/0003_seed_demo_products.sql",
    "worker/migrations/0004_database_foundation.sql",
    "worker/migrations/0005_auth_and_account.sql",
    "worker/migrations/0006_checkout_orders.sql",
  ];
  for (const file of migrations) {
    sqlite.exec(fs.readFileSync(path.resolve(process.cwd(), file), "utf8"));
  }

  const db = {
    exec(sql: string) {
      sqlite.exec(sql);
      return { success: true };
    },
    prepare(sql: string) {
      const stmt = sqlite.prepare(sql);
      let bound: any[] = [];
      const api = {
        bind(...args: any[]) {
          bound = args;
          return api;
        },
        async first() {
          return stmt.get(...bound) ?? null;
        },
        async all() {
          return { results: stmt.all(...bound) };
        },
        async run() {
          const info = stmt.run(...bound);
          return { success: true, meta: { changes: info.changes, last_row_id: info.lastInsertRowid } };
        },
      };
      return api;
    },
  };

  return { env: { DB: db, IMAGES: {} as any, ADMIN_TOKEN: "secret" }, sqlite };
}
