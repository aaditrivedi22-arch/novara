import { describe, it, expect, beforeEach } from "vitest";
import worker from "../src/index";
import { createTestEnv } from "./helpers/d1";

function cookieFrom(res: Response): string | null {
  const set = res.headers.get("Set-Cookie");
  if (!set) return null;
  const m = set.match(/novara_session=([^;]+)/);
  return m ? `novara_session=${m[1]}` : null;
}

async function req(env: any, path: string, init: RequestInit = {}, cookie?: string | null, sessionId?: string) {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(init.headers as any) };
  if (cookie) headers.Cookie = cookie;
  const qs = sessionId ? `?sessionId=${sessionId}` : "";
  return worker.fetch(new Request(`https://example.com${path}${qs}`, { ...init, headers }), env);
}

describe("NOVARA cart", () => {
  let env: any;
  beforeEach(() => {
    env = createTestEnv().env;
  });

  it("adds an item and calculates totals server-side", async () => {
    const sid = "guest-1";
    const res = await req(env, "/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001", quantity: 2, sessionId: sid }),
    });
    expect(res.status).toBe(200);
    const cart: any = await res.json();
    expect(cart.items.length).toBe(1);
    expect(cart.items[0].quantity).toBe(2);
    expect(cart.subtotal).toBeGreaterThan(0);
    expect(cart.total).toBe(cart.subtotal + cart.shipping + cart.tax);
  });

  it("rejects invalid quantity", async () => {
    const res = await req(env, "/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001", quantity: 0, sessionId: "g" }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects quantity over limit", async () => {
    const res = await req(env, "/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001", quantity: 11, sessionId: "g" }),
    });
    expect(res.status).toBe(400);
  });

  it("rejects unavailable products", async () => {
    await env.DB.prepare("UPDATE products SET in_stock = 0 WHERE id = ?").bind("p-001").run();
    const res = await req(env, "/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001", quantity: 1, sessionId: "g" }),
    });
    expect(res.status).toBe(400);
  });

  it("updates quantity", async () => {
    const sid = "g";
    const add = await req(env, "/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001", quantity: 1, sessionId: sid }),
    });
    const cart: any = await add.json();
    const itemId = cart.items[0].id;
    const upd = await req(env, `/api/cart/items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity: 3, sessionId: sid }),
    });
    expect(upd.status).toBe(200);
    const cart2: any = await upd.json();
    expect(cart2.items[0].quantity).toBe(3);
  });

  it("removes item", async () => {
    const sid = "g";
    const add = await req(env, "/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001", quantity: 1, sessionId: sid }),
    });
    const cart: any = await add.json();
    const itemId = cart.items[0].id;
    const del = await req(env, `/api/cart/items/${itemId}`, { method: "DELETE" }, undefined, sid);
    expect(del.status).toBe(200);
    const cart2: any = await del.json();
    expect(cart2.items.length).toBe(0);
  });

  it("detects price changes", async () => {
    const sid = "g";
    await req(env, "/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001", quantity: 1, sessionId: sid }),
    });
    await env.DB.prepare("UPDATE products SET price = price + 5 WHERE id = ?").bind("p-001").run();
    const val = await req(env, "/api/cart/validate", {}, undefined, sid);
    expect(val.status).toBe(200);
    const data: any = await val.json();
    expect(data.priceChanges.length).toBe(1);
  });

  it("merges guest cart into user cart on login", async () => {
    const sid = "guest-merge";
    await req(env, "/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001", quantity: 2, sessionId: sid }),
    });

    const reg = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "u@test.com", password: "password123", firstName: "U", lastName: "V" }),
    });
    const cookie = cookieFrom(reg)!;

    const merge = await req(env, "/api/cart/merge", {
      method: "POST",
      body: JSON.stringify({ sessionId: sid }),
    }, cookie);
    expect(merge.status).toBe(200);
    const cart: any = await merge.json();
    expect(cart.items.length).toBe(1);
    expect(cart.items[0].quantity).toBe(2);
  });

  it("persists cart for authenticated users", async () => {
    const reg = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "u@test.com", password: "password123", firstName: "U", lastName: "V" }),
    });
    const cookie = cookieFrom(reg)!;
    await req(env, "/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001", quantity: 1 }),
    }, cookie);
    const cart: any = await (await req(env, "/api/cart", {}, cookie)).json();
    expect(cart.items.length).toBe(1);
  });
});
