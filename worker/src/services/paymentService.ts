export async function initiatePayment(env: any, orderId: string) {
  const order: any = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
  if (!order) return { ok: false, errors: ["order not found"] };

  const existing: any = await env.DB.prepare("SELECT * FROM payments WHERE order_id = ?").bind(orderId).first();
  if (existing) {
    return { ok: true, paymentReference: existing.provider_payment_id, status: order.status };
  }

  if (order.status !== "pending_payment") {
    return { ok: false, errors: ["order is not payable"] };
  }

  const reference = `PAY-${crypto.randomUUID()}`;
  await env.DB.prepare(
    "INSERT INTO payments (id, order_id, provider, provider_payment_id, amount_cents, currency, status) VALUES (?, ?, 'internal', ?, ?, ?, 'pending')",
  ).bind(crypto.randomUUID(), orderId, reference, Math.round(order.total * 100), order.currency || "USD").run();

  await env.DB.prepare("UPDATE orders SET status = 'payment_processing', updated_at = ? WHERE id = ?").bind(new Date().toISOString(), orderId).run();
  await env.DB.prepare("INSERT INTO order_status_history (id, order_id, status, note) VALUES (?, ?, 'payment_processing', 'Payment initiated')").bind(crypto.randomUUID(), orderId).run();

  return { ok: true, paymentReference: reference, status: "payment_processing" };
}
