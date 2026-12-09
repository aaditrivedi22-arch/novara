import { describe, it, expect, beforeEach } from "vitest";
import worker from "../src/index";
import { createTestEnv } from "./helpers/d1";
import { hashPassword } from "../src/lib/crypto";

async function req(env: any, path: string, init: RequestInit = {}, cookie?: string | null) {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(init.headers as any) };
  if (cookie) headers.Cookie = cookie;
  return worker.fetch(new Request(`https://example.com${path}`, { ...init, headers }), env);
}

describe("NOVARA admin", () => {
  let env: any;
  beforeEach(async () => {
    env = createTestEnv().env;
    // create admin user
    const hash = await hashPassword("adminpass123");
    await env.DB.prepare("INSERT INTO users (id, email, password_hash, first_name, last_name, role, status, email_verified) VALUES (?, ?, ?, ?, ?, 'admin', 'active', 1)").bind("admin-1", "admin@test.com", hash, "Admin", "User").run();
  });

  it("rejects non-admin access", async () => {
    const reg = await req(env, "/api/auth/register", { method: "POST", body: JSON.stringify({ email: "u@test.com", password: "password123", firstName: "U", lastName: "V" }) });
    const cookie = reg.headers.get("Set-Cookie")!.match(/novara_session=([^;]+)/)![0];
    const res = await req(env, "/api/admin/overview", {}, cookie);
    expect(res.status).toBe(401);
  });

  it("allows admin access and records audit on status update", async () => {
    const loginRes = await req(env, "/api/auth/login", { method: "POST", body: JSON.stringify({ email: "admin@test.com", password: "adminpass123" }) });
    const cookie = loginRes.headers.get("Set-Cookie")!.match(/novara_session=([^;]+)/)![0];

    const overviewRes = await req(env, "/api/admin/overview", {}, cookie);
    expect(overviewRes.status).toBe(200);

    // create an order as guest
    const orderRes = await req(env, "/api/orders", { method: "POST", body: JSON.stringify({ email: "buyer@test.com", items: [{ productId: "p-001", quantity: 1 }], shippingAddress: { line1: "1", city: "NY", region: "NY", postalCode: "1", country: "US" } }) });
    const orderData: any = await orderRes.json();
    const orderId = orderData.order.id;

    const statusRes = await req(env, `/api/admin/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status: "processing", note: "start" }) }, cookie);
    expect(statusRes.status).toBe(200);

    const auditRes = await req(env, "/api/admin/audit", {}, cookie);
    const auditData: any = await auditRes.json();
    expect(auditData.rows.length).toBeGreaterThan(0);
  });

  it("admin can create category and change user role", async () => {
    const loginRes = await req(env, "/api/auth/login", { method: "POST", body: JSON.stringify({ email: "admin@test.com", password: "adminpass123" }) });
    const cookie = loginRes.headers.get("Set-Cookie")!.match(/novara_session=([^;]+)/)![0];

    const catRes = await req(env, "/api/admin/categories", { method: "POST", body: JSON.stringify({ slug: "test-cat", name: "Test Cat" }) }, cookie);
    expect(catRes.status).toBe(201);

    // create a normal user and promote
    const reg = await req(env, "/api/auth/register", { method: "POST", body: JSON.stringify({ email: "u2@test.com", password: "password123", firstName: "U", lastName: "V" }) });
    const userRow: any = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind("u2@test.com").first();
    const roleRes = await req(env, `/api/admin/users/${userRow.id}/role`, { method: "PATCH", body: JSON.stringify({ role: "admin" }) }, cookie);
    expect(roleRes.status).toBe(200);
  });
});
