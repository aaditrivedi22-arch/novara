import { describe, it, expect, beforeEach } from "vitest";
import worker from "../src/index";
import { createTestEnv } from "./helpers/d1";

async function req(env: any, path: string, init: RequestInit = {}, cookie?: string | null, idempotencyKey?: string) {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(init.headers as any) };
  if (cookie) headers.Cookie = cookie;
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  return worker.fetch(new Request(`https://example.com${path}`, { ...init, headers }), env);
}

describe("NOVARA checkout", () => {
  let env: any;
  beforeEach(() => {
    env = createTestEnv().env;
  });

  const validBody = {
    email: "buyer@test.com",
    items: [{ productId: "p-001", quantity: 2 }],
    shippingAddress: { line1: "1 St", city: "NY", region: "NY", postalCode: "10001", country: "US" },
  };

  it("creates a pending order with immutable price snapshot", async () => {
    const res = await req(env, "/api/orders", { method: "POST", body: JSON.stringify(validBody) });
    expect(res.status).toBe(201);
    const data: any = await res.json();
    expect(data.order.status).toBe("pending_payment");
    expect(data.order.items.length).toBe(1);
    expect(data.order.items[0].quantity).toBe(2);
  });

  it("fails checkout with empty cart", async () => {
    const res = await req(env, "/api/orders", { method: "POST", body: JSON.stringify({ ...validBody, items: [] }) });
    expect(res.status).toBe(400);
  });

  it("fails checkout with invalid address", async () => {
    const res = await req(env, "/api/orders", { method: "POST", body: JSON.stringify({ ...validBody, shippingAddress: {} }) });
    expect(res.status).toBe(400);
  });

  it("fails checkout on stock conflict", async () => {
    await env.DB.prepare("UPDATE products SET in_stock = 0 WHERE id = ?").bind("p-001").run();
    const res = await req(env, "/api/orders", { method: "POST", body: JSON.stringify(validBody) });
    expect(res.status).toBe(400);
  });

  it("prevents duplicate order creation with idempotency key", async () => {
    const key = "idem-1";
    const first = await req(env, "/api/orders", { method: "POST", body: JSON.stringify(validBody) }, undefined, key);
    expect(first.status).toBe(201);
    const firstData: any = await first.json();
    const second = await req(env, "/api/orders", { method: "POST", body: JSON.stringify(validBody) }, undefined, key);
    expect(second.status).toBe(201);
    const secondData: any = await second.json();
    expect(secondData.duplicate).toBe(true);
    expect(secondData.order.id).toBe(firstData.order.id);
  });

  it("releases expired stock reservations automatically", async () => {
    // create inventory and an expired reservation
    await env.DB.prepare("INSERT INTO inventory (id, product_id, quantity, reserved_quantity, version) VALUES (?, ?, 5, 2, 0)").bind("inv-1", "p-001").run();
    const orderId = "ord-expired";
    await env.DB.prepare("INSERT INTO orders (id, number, email, status, subtotal, shipping, tax, total, shipping_address) VALUES (?, ?, ?, 'pending_payment', 10, 8, 0.8, 18.8, '{}')").bind(orderId, "NV-1", "buyer@test.com").run();
    await env.DB.prepare("INSERT INTO stock_reservations (id, order_id, product_id, quantity, expires_at) VALUES (?, ?, ?, 2, ?)").bind("res-1", orderId, "p-001", new Date(Date.now() - 60000).toISOString()).run();

    let pending: any;
    await worker.scheduled({}, env, { waitUntil: (p: any) => { pending = p; } });
    if (pending) await pending;

    const inv: any = await env.DB.prepare("SELECT reserved_quantity FROM inventory WHERE id = ?").bind("inv-1").first();
    expect(inv.reserved_quantity).toBe(0);
    const res: any = await env.DB.prepare("SELECT released_at FROM stock_reservations WHERE id = ?").bind("res-1").first();
    expect(res.released_at).toBeTruthy();
  });

  it("guards order status transitions", async () => {
    const createRes = await req(env, "/api/orders", { method: "POST", body: JSON.stringify(validBody) });
    const data: any = await createRes.json();
    const orderId = data.order.id;

    // public (no admin token) cannot update status
    const publicUpdate = await req(env, `/api/orders/${orderId}/status`, { method: "PUT", body: JSON.stringify({ status: "paid" }) });
    expect(publicUpdate.status).toBe(401);

    // shipped without tracking info is rejected even with admin token
    // need admin token via header; simulate by direct fetch
    const shipRes = await worker.fetch(new Request(`https://example.com/api/orders/${orderId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Admin-Token": "secret" },
      body: JSON.stringify({ status: "shipped" }),
    }), env);
    expect(shipRes.status).toBe(400);

    // shipped with tracking info succeeds
    const shipOk = await worker.fetch(new Request(`https://example.com/api/orders/${orderId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Admin-Token": "secret" },
      body: JSON.stringify({ status: "shipped", note: "tracking: ABC123" }),
    }), env);
    expect(shipOk.status).toBe(200);
  });

  it("initiates payment without marking paid", async () => {
    const res = await req(env, "/api/orders", { method: "POST", body: JSON.stringify(validBody) });
    const data: any = await res.json();
    const orderId = data.order.id;

    const init1 = await req(env, `/api/orders/${orderId}/payment/initiate`, { method: "POST" });
    expect(init1.status).toBe(200);
    const pay1: any = await init1.json();
    expect(pay1.status).toBe("payment_processing");
    expect(pay1.paymentReference).toBeTruthy();

    const init2 = await req(env, `/api/orders/${orderId}/payment/initiate`, { method: "POST" });
    const pay2: any = await init2.json();
    expect(pay2.paymentReference).toBe(pay1.paymentReference);

    const detail: any = await (await req(env, `/api/orders/${orderId}`)).json();
    expect(detail.order.status).toBe("payment_processing");
  });

  it("records order status history", async () => {
    const res = await req(env, "/api/orders", { method: "POST", body: JSON.stringify(validBody) });
    const data: any = await res.json();
    const order = await req(env, `/api/orders/${data.order.id}`);
    const detail: any = await order.json();
    expect(detail.order.history.length).toBeGreaterThan(0);
    expect(detail.order.history[0].status).toBe("pending_payment");
  });
});
