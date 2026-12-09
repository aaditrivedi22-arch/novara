import { describe, it, expect, beforeEach } from "vitest";
import worker from "../src/index";
import { createTestEnv } from "./helpers/d1";
import { hashToken } from "../src/lib/crypto";

function cookieFrom(res: Response): string | null {
  const set = res.headers.get("Set-Cookie");
  if (!set) return null;
  const m = set.match(/novara_session=([^;]+)/);
  return m ? `novara_session=${m[1]}` : null;
}

async function req(env: any, path: string, init: RequestInit = {}, cookie?: string | null) {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(init.headers as any) };
  if (cookie) headers.Cookie = cookie;
  return worker.fetch(new Request(`https://example.com${path}`, { ...init, headers }), env);
}

describe("NOVARA auth", () => {
  let env: any;
  beforeEach(() => {
    env = createTestEnv().env;
  });

  it("registers a customer and sets a session cookie", async () => {
    const res = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    expect(res.status).toBe(201);
    const body: any = await res.json();
    expect(body.user.email).toBe("a@test.com");
    expect(body.user.emailVerified).toBe(false);
    const cookie = cookieFrom(res);
    expect(cookie).toBeTruthy();
    expect(res.headers.get("Set-Cookie")).toContain("HttpOnly");
    expect(res.headers.get("Set-Cookie")).toContain("SameSite=Strict");
  });

  it("rejects registration with short password", async () => {
    const res = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "short", firstName: "A", lastName: "B" }),
    });
    expect(res.status).toBe(400);
  });

  it("logs in and reads profile", async () => {
    await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    const loginRes = await req(env, "/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123" }),
    });
    expect(loginRes.status).toBe(200);
    const cookie = cookieFrom(loginRes)!;
    const meRes = await req(env, "/api/auth/me", {}, cookie);
    expect(meRes.status).toBe(200);
    const me: any = await meRes.json();
    expect(me.user.email).toBe("a@test.com");
  });

  it("rejects bad login", async () => {
    await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    const res = await req(env, "/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "wrong" }),
    });
    expect(res.status).toBe(401);
  });

  it("rejects unauthenticated /api/auth/me", async () => {
    const res = await req(env, "/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("logs out and clears session", async () => {
    const reg = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    const cookie = cookieFrom(reg)!;
    const logoutRes = await req(env, "/api/auth/logout", { method: "POST" }, cookie);
    expect(logoutRes.status).toBe(200);
    const meRes = await req(env, "/api/auth/me", {}, cookie);
    expect(meRes.status).toBe(401);
  });

  it("rate limits login", async () => {
    await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    for (let i = 0; i < 20; i++) {
      await req(env, "/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "a@test.com", password: "wrong" }),
      });
    }
    const res = await req(env, "/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "wrong" }),
    });
    expect(res.status).toBe(429);
  });

  it("updates profile", async () => {
    const reg = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    const cookie = cookieFrom(reg)!;
    const res = await req(env, "/api/profile", {
      method: "PUT",
      body: JSON.stringify({ firstName: "Alice", lastName: "Smith" }),
    }, cookie);
    expect(res.status).toBe(200);
    const body: any = await res.json();
    expect(body.user.firstName).toBe("Alice");
  });

  it("manages addresses with ownership", async () => {
    const regA = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    const cookieA = cookieFrom(regA)!;
    const regB = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "b@test.com", password: "password123", firstName: "B", lastName: "C" }),
    });
    const cookieB = cookieFrom(regB)!;

    const createRes = await req(env, "/api/addresses", {
      method: "POST",
      body: JSON.stringify({ line1: "1 St", city: "NY", region: "NY", postalCode: "10001", country: "US" }),
    }, cookieA);
    expect(createRes.status).toBe(201);
    const { id } = await createRes.json();

    // B cannot read/update/delete A's address
    const getB = await req(env, `/api/addresses/${id}`, {}, cookieB);
    expect(getB.status).toBe(404);
    const putB = await req(env, `/api/addresses/${id}`, { method: "PUT", body: JSON.stringify({ line1: "2 St", city: "NY", region: "NY", postalCode: "10001", country: "US" }) }, cookieB);
    expect(putB.status).toBe(404);
    const delB = await req(env, `/api/addresses/${id}`, { method: "DELETE" }, cookieB);
    expect(delB.status).toBe(404);

    // A can update and delete
    const putA = await req(env, `/api/addresses/${id}`, { method: "PUT", body: JSON.stringify({ line1: "2 St", city: "NY", region: "NY", postalCode: "10001", country: "US" }) }, cookieA);
    expect(putA.status).toBe(200);
    const delA = await req(env, `/api/addresses/${id}`, { method: "DELETE" }, cookieA);
    expect(delA.status).toBe(200);
  });

  it("scopes order history to the authenticated user", async () => {
    const regA = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    const cookieA = cookieFrom(regA)!;
    const regB = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "b@test.com", password: "password123", firstName: "B", lastName: "C" }),
    });
    const cookieB = cookieFrom(regB)!;

    // create order for A
    await req(env, "/api/orders", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", items: [{ productId: "p-001", quantity: 1 }], shippingAddress: { line1: "1 St", city: "NY", region: "NY", postalCode: "10001", country: "US" } }),
    }, cookieA);

    const ordersA: any = await (await req(env, "/api/orders", {}, cookieA)).json();
    const ordersB: any = await (await req(env, "/api/orders", {}, cookieB)).json();
    expect(ordersA.orders.length).toBe(1);
    expect(ordersB.orders.length).toBe(0);

    const unauth = await req(env, "/api/orders");
    expect(unauth.status).toBe(401);
  });

  it("validates order quantities and prices server-side", async () => {
    const reg = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    const cookie = cookieFrom(reg)!;
    const badQty = await req(env, "/api/orders", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", items: [{ productId: "p-001", quantity: 0 }], shippingAddress: {} }),
    }, cookie);
    expect(badQty.status).toBe(400);

    const badProduct = await req(env, "/api/orders", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", items: [{ productId: "nope", quantity: 1 }], shippingAddress: {} }),
    }, cookie);
    expect(badProduct.status).toBe(400);
  });

  it("persists wishlist for authenticated users", async () => {
    const reg = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    const cookie = cookieFrom(reg)!;
    const add = await req(env, "/api/wishlist/items", {
      method: "POST",
      body: JSON.stringify({ productId: "p-001" }),
    }, cookie);
    expect(add.status).toBe(200);
    const list: any = await (await req(env, "/api/wishlist", {}, cookie)).json();
    expect(list.items.length).toBe(1);
    const del = await req(env, "/api/wishlist/items/p-001", { method: "DELETE" }, cookie);
    expect(del.status).toBe(200);
    const list2: any = await (await req(env, "/api/wishlist", {}, cookie)).json();
    expect(list2.items.length).toBe(0);
  });

  it("rejects unauthenticated wishlist access", async () => {
    const res = await req(env, "/api/wishlist");
    expect(res.status).toBe(401);
  });

  it("password reset token validation works", async () => {
    const { createTestEnv } = await import("./helpers/d1");
    const { env } = createTestEnv();
    await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    const resetReq = await req(env, "/api/auth/password-reset/request", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com" }),
    });
    expect(resetReq.status).toBe(200);

    // Insert a known token directly to test validation without email delivery.
    const user: any = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind("a@test.com").first();
    const token = "test-reset-token";
    const hash = await hashToken(token);
    const expires = new Date(Date.now() + 60000).toISOString();
    await env.DB.prepare("INSERT INTO auth_tokens (id, user_id, type, token_hash, expires_at) VALUES (?, ?, 'password_reset', ?, ?)").bind(crypto.randomUUID(), user.id, hash, expires).run();

    const confirm = await req(env, "/api/auth/password-reset/confirm", {
      method: "POST",
      body: JSON.stringify({ token, password: "newpassword123" }),
    });
    expect(confirm.status).toBe(200);

    const loginRes = await req(env, "/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "newpassword123" }),
    });
    expect(loginRes.status).toBe(200);
  });

  it("email verification token flow works", async () => {
    const reg = await req(env, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email: "a@test.com", password: "password123", firstName: "A", lastName: "B" }),
    });
    // request verification (requires auth)
    const cookie = cookieFrom(reg)!;
    const reqVer = await req(env, "/api/auth/verify-email/request", { method: "POST" }, cookie);
    expect(reqVer.status).toBe(200);

    const user: any = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind("a@test.com").first();
    const token = "test-verify-token";
    const hash = await hashToken(token);
    const expires = new Date(Date.now() + 60000).toISOString();
    await env.DB.prepare("INSERT INTO auth_tokens (id, user_id, type, token_hash, expires_at) VALUES (?, ?, 'email_verification', ?, ?)").bind(crypto.randomUUID(), user.id, hash, expires).run();

    const confirm = await req(env, "/api/auth/verify-email/confirm", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
    expect(confirm.status).toBe(200);

    const me: any = await (await req(env, "/api/auth/me", {}, cookie)).json();
    expect(me.user.emailVerified).toBe(true);
  });
});
