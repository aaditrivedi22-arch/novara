const ORDER_STATUSES = new Set([
  "pending_payment",
  "payment_processing",
  "paid",
  "processing",
  "assigned_to_supplier",
  "shipped",
  "delivered",
  "cancelled",
  "refund_pending",
  "refunded",
]);

async function getProduct(env: any, id: string) {
  return env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(id).first();
}

async function getVariant(env: any, id: string | null) {
  if (!id) return null;
  return env.DB.prepare("SELECT * FROM product_variants WHERE id = ?").bind(id).first();
}

function validateAddress(a: any): string[] {
  const errors: string[] = [];
  if (typeof a?.line1 !== "string" || !a.line1.trim()) errors.push("line1 is required");
  if (typeof a?.city !== "string" || !a.city.trim()) errors.push("city is required");
  if (typeof a?.region !== "string" || !a.region.trim()) errors.push("region is required");
  if (typeof a?.postalCode !== "string" || !a.postalCode.trim()) errors.push("postalCode is required");
  if (typeof a?.country !== "string" || !a.country.trim()) errors.push("country is required");
  return errors;
}

export async function createOrder(env: any, payload: any) {
  const errors: string[] = [];
  if (typeof payload.email !== "string" || !payload.email.includes("@")) errors.push("valid email is required");
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) errors.push("cart is empty");
  const addressErrors = validateAddress(payload.shippingAddress);
  errors.push(...addressErrors);
  if (errors.length) return { ok: false, errors };

  // Idempotency
  const idempotencyKey = payload.idempotencyKey || null;
  if (idempotencyKey) {
    const existing: any = await env.DB.prepare("SELECT order_id FROM idempotency_keys WHERE key = ?").bind(idempotencyKey).first();
    if (existing) {
      const order = await getOrder(env, existing.order_id, payload.userId || null);
      return { ok: true, order, duplicate: true };
    }
  }

  // Validate items and stock
  const validated: any[] = [];
  for (const item of items) {
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      return { ok: false, errors: ["invalid quantity"] };
    }
    if (qty > 10) return { ok: false, errors: ["quantity exceeds limit"] };

    const product: any = await getProduct(env, item.productId);
    if (!product) return { ok: false, errors: ["invalid product"] };
    if (product.in_stock !== 1) return { ok: false, errors: [`product unavailable: ${product.name}`] };

    const variant: any = await getVariant(env, item.variantId || null);
    if (item.variantId && !variant) return { ok: false, errors: ["invalid variant"] };
    if (variant) {
      if (variant.in_stock !== 1) return { ok: false, errors: [`variant unavailable: ${variant.name}`] };
      if (variant.stock_quantity < qty) return { ok: false, errors: [`insufficient stock: ${variant.name}`] };
    }

    // Inventory reservation check
    const inv: any = await env.DB.prepare(
      "SELECT quantity, reserved_quantity FROM inventory WHERE product_id = ? AND (variant_id IS ? OR variant_id = ?)",
    ).bind(item.productId, item.variantId || null, item.variantId || null).first();
    if (inv) {
      if (inv.quantity - inv.reserved_quantity < qty) {
        return { ok: false, errors: [`insufficient inventory: ${product.name}`] };
      }
    }

    validated.push({ productId: item.productId, variantId: item.variantId || null, quantity: qty, product, variant, price: product.price });
  }

  // Recalculate
  let subtotal = 0;
  for (const v of validated) subtotal += v.price * v.quantity;
  const shipping = subtotal > 0 ? 8 : 0;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const orderId = crypto.randomUUID();
  const number = `NV-${Math.floor(100000 + Math.random() * 900000)}`;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  try {
    await env.DB.exec("BEGIN");
    await env.DB.prepare(
      "INSERT INTO orders (id, number, user_id, email, status, subtotal, shipping, tax, total, shipping_address) VALUES (?, ?, ?, ?, 'pending_payment', ?, ?, ?, ?, ?)",
    ).bind(orderId, number, payload.userId || null, payload.email, subtotal, shipping, tax, total, JSON.stringify(payload.shippingAddress)).run();

    for (const v of validated) {
      await env.DB.prepare(
        "INSERT INTO order_items (id, order_id, product_id, variant_id, name, price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ).bind(crypto.randomUUID(), orderId, v.productId, v.variantId, v.product.name, v.price, v.quantity).run();
    }

    // Reserve stock
    for (const v of validated) {
      const inv: any = await env.DB.prepare(
        "SELECT id, quantity, reserved_quantity FROM inventory WHERE product_id = ? AND (variant_id IS ? OR variant_id = ?)",
      ).bind(v.productId, v.variantId, v.variantId).first();
      if (inv) {
        await env.DB.prepare("UPDATE inventory SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ? WHERE id = ?").bind(v.quantity, new Date().toISOString(), inv.id).run();
      }
      await env.DB.prepare(
        "INSERT INTO stock_reservations (id, order_id, product_id, variant_id, quantity, expires_at) VALUES (?, ?, ?, ?, ?, ?)",
      ).bind(crypto.randomUUID(), orderId, v.productId, v.variantId, v.quantity, expiresAt).run();
    }

    await env.DB.prepare("INSERT INTO order_status_history (id, order_id, status, note) VALUES (?, ?, 'pending_payment', 'Order created')").bind(crypto.randomUUID(), orderId).run();

    if (idempotencyKey) {
      await env.DB.prepare("INSERT INTO idempotency_keys (key, user_id, session_id, order_id) VALUES (?, ?, ?, ?)").bind(idempotencyKey, payload.userId || null, payload.sessionId || null, orderId).run();
    }

    await env.DB.exec("COMMIT");
  } catch (_e) {
    await env.DB.exec("ROLLBACK");
    return { ok: false, errors: ["order creation failed"] };
  }

  const order = await getOrder(env, orderId, payload.userId || null);
  return { ok: true, order };
}

export async function getOrder(env: any, orderId: string, userId: string | null) {
  const order: any = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
  if (!order) return null;
  if (userId && order.user_id && order.user_id !== userId) return null;
  const { results: items } = await env.DB.prepare(
    "SELECT oi.*, p.slug, p.images FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?",
  ).bind(orderId).all();
  const { results: history } = await env.DB.prepare(
    "SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC",
  ).bind(orderId).all();
  return { ...order, items: items || [], history: history || [] };
}

export async function listOrders(env: any, userId: string) {
  const { results } = await env.DB.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC").bind(userId).all();
  return results || [];
}

export async function updateOrderStatus(env: any, orderId: string, status: string, note?: string) {
  if (!ORDER_STATUSES.has(status)) return { ok: false, errors: ["invalid status"] };
  const order: any = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
  if (!order) return { ok: false, errors: ["order not found"] };
  // Never mark shipped unless shipment info confirmed: enforce note contains tracking? We'll require note for shipped.
  if (status === "shipped" && (!note || !note.includes("tracking"))) {
    return { ok: false, errors: ["shipment confirmation required"] };
  }
  await env.DB.prepare("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?").bind(status, new Date().toISOString(), orderId).run();
  await env.DB.prepare("INSERT INTO order_status_history (id, order_id, status, note) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), orderId, status, note || null).run();
  return { ok: true };
}

export async function releaseExpiredReservations(env: any) {
  const now = new Date().toISOString();
  const { results } = await env.DB.prepare("SELECT * FROM stock_reservations WHERE released_at IS NULL AND expires_at < ?").bind(now).all();
  for (const r of results || []) {
    const inv: any = await env.DB.prepare("SELECT id FROM inventory WHERE product_id = ? AND (variant_id IS ? OR variant_id = ?)").bind(r.product_id, r.variant_id, r.variant_id).first();
    if (inv) {
      await env.DB.prepare("UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), updated_at = ? WHERE id = ?").bind(r.quantity, now, inv.id).run();
    }
    await env.DB.prepare("UPDATE stock_reservations SET released_at = ? WHERE id = ?").bind(now, r.id).run();
  }
  return { released: (results || []).length };
}
