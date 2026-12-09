const MAX_QTY = 10;

function cents(n: number): number {
  return Math.round(n * 100);
}

async function getProduct(env: any, productId: string) {
  return env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(productId).first();
}

async function getVariant(env: any, variantId: string | null) {
  if (!variantId) return null;
  return env.DB.prepare("SELECT * FROM product_variants WHERE id = ?").bind(variantId).first();
}

async function getOrCreateCart(env: any, userId: string | null, sessionId: string | null) {
  if (userId) {
    let row: any = await env.DB.prepare("SELECT * FROM carts WHERE user_id = ? AND status = 'active'").bind(userId).first();
    if (row) return row;
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO carts (id, user_id, status) VALUES (?, ?, 'active')").bind(id, userId).run();
    return env.DB.prepare("SELECT * FROM carts WHERE id = ?").bind(id).first();
  }
  if (sessionId) {
    let row: any = await env.DB.prepare("SELECT * FROM carts WHERE session_id = ? AND status = 'active'").bind(sessionId).first();
    if (row) return row;
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO carts (id, session_id, status) VALUES (?, ?, 'active')").bind(id, sessionId).run();
    return env.DB.prepare("SELECT * FROM carts WHERE id = ?").bind(id).first();
  }
  const id = crypto.randomUUID();
  await env.DB.prepare("INSERT INTO carts (id, status) VALUES (?, 'active')").bind(id).run();
  return env.DB.prepare("SELECT * FROM carts WHERE id = ?").bind(id).first();
}

export async function getCart(env: any, userId: string | null, sessionId: string | null) {
  const cart: any = await getOrCreateCart(env, userId, sessionId);
  const { results } = await env.DB.prepare(
    "SELECT ci.*, p.name, p.price, p.compare_at_price, p.in_stock as product_in_stock, p.currency FROM cart_items ci JOIN products p ON p.id = ci.product_id WHERE ci.cart_id = ?",
  ).bind(cart.id).all();

  const items = (results || []).map((r: any) => {
    const currentUnit = r.price_override_cents != null ? r.price_override_cents : cents(r.price);
    // price_override not stored in cart_items join; recompute from variant if needed
    return {
      id: r.id,
      productId: r.product_id,
      variantId: r.variant_id,
      name: r.name,
      quantity: r.quantity,
      unitPriceCents: r.unit_price_cents,
      currentPriceCents: currentUnit,
      inStock: r.product_in_stock === 1,
      priceChanged: r.unit_price_cents !== currentUnit,
    };
  });

  // Recalculate totals server-side using current product prices.
  let subtotal = 0;
  for (const item of items) {
    subtotal += item.currentPriceCents * item.quantity;
  }
  const shipping = subtotal > 0 ? 800 : 0;
  const tax = Math.round(subtotal * 0.08);
  const total = subtotal + shipping + tax;

  return {
    cartId: cart.id,
    items,
    subtotal,
    discount: 0,
    shipping,
    tax,
    total,
    currency: "USD",
  };
}

export async function addItem(env: any, userId: string | null, sessionId: string | null, input: any) {
  const errors: string[] = [];
  const productId = input.productId;
  const quantity = Number(input.quantity);
  if (!Number.isInteger(quantity) || quantity <= 0) errors.push("quantity must be a positive integer");
  if (quantity > MAX_QTY) errors.push(`quantity cannot exceed ${MAX_QTY}`);
  if (errors.length) return { ok: false, errors };

  const product: any = await getProduct(env, productId);
  if (!product) return { ok: false, errors: ["product not found"] };
  if (product.in_stock !== 1) return { ok: false, errors: ["product unavailable"] };

  const variant: any = await getVariant(env, input.variantId || null);
  if (input.variantId && !variant) return { ok: false, errors: ["variant not found"] };
  if (variant && (variant.in_stock !== 1 || variant.stock_quantity < quantity)) {
    return { ok: false, errors: ["variant unavailable or insufficient stock"] };
  }

  const cart: any = await getOrCreateCart(env, userId, sessionId);
  const unitPrice = variant?.price_override_cents != null ? variant.price_override_cents : cents(product.price);

  const existing: any = await env.DB.prepare(
    "SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ? AND (variant_id IS ? OR variant_id = ?)",
  ).bind(cart.id, productId, input.variantId || null, input.variantId || null).first();

  if (existing) {
    const newQty = existing.quantity + quantity;
    if (newQty > MAX_QTY) return { ok: false, errors: [`quantity cannot exceed ${MAX_QTY}`] };
    await env.DB.prepare(
      "UPDATE cart_items SET quantity = ?, unit_price_cents = ?, updated_at = ? WHERE id = ?",
    ).bind(newQty, unitPrice, new Date().toISOString(), existing.id).run();
  } else {
    await env.DB.prepare(
      "INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity, unit_price_cents) VALUES (?, ?, ?, ?, ?, ?)",
    ).bind(crypto.randomUUID(), cart.id, productId, input.variantId || null, quantity, unitPrice).run();
  }
  return { ok: true };
}

export async function updateItem(env: any, userId: string | null, sessionId: string | null, itemId: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity <= 0) return { ok: false, errors: ["quantity must be a positive integer"] };
  if (quantity > MAX_QTY) return { ok: false, errors: [`quantity cannot exceed ${MAX_QTY}`] };

  const cart: any = await getOrCreateCart(env, userId, sessionId);
  const item: any = await env.DB.prepare("SELECT * FROM cart_items WHERE id = ? AND cart_id = ?").bind(itemId, cart.id).first();
  if (!item) return { ok: false, errors: ["item not found"] };

  const product: any = await getProduct(env, item.product_id);
  if (!product || product.in_stock !== 1) return { ok: false, errors: ["product unavailable"] };

  await env.DB.prepare("UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?").bind(quantity, new Date().toISOString(), itemId).run();
  return { ok: true };
}

export async function removeItem(env: any, userId: string | null, sessionId: string | null, itemId: string) {
  const cart: any = await getOrCreateCart(env, userId, sessionId);
  await env.DB.prepare("DELETE FROM cart_items WHERE id = ? AND cart_id = ?").bind(itemId, cart.id).run();
  return { ok: true };
}

export async function mergeGuestCart(env: any, userId: string, sessionId: string) {
  if (!sessionId) return { ok: true };
  const guestCart: any = await env.DB.prepare("SELECT * FROM carts WHERE session_id = ? AND status = 'active'").bind(sessionId).first();
  if (!guestCart) return { ok: true };
  const userCart: any = await getOrCreateCart(env, userId, null);

  const { results } = await env.DB.prepare("SELECT * FROM cart_items WHERE cart_id = ?").bind(guestCart.id).all();
  for (const item of results || []) {
    const existing: any = await env.DB.prepare(
      "SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ? AND (variant_id IS ? OR variant_id = ?)",
    ).bind(userCart.id, item.product_id, item.variant_id, item.variant_id).first();
    if (existing) {
      const newQty = Math.min(MAX_QTY, existing.quantity + item.quantity);
      await env.DB.prepare("UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?").bind(newQty, new Date().toISOString(), existing.id).run();
    } else {
      await env.DB.prepare(
        "INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity, unit_price_cents) VALUES (?, ?, ?, ?, ?, ?)",
      ).bind(crypto.randomUUID(), userCart.id, item.product_id, item.variant_id, item.quantity, item.unit_price_cents).run();
    }
  }
  await env.DB.prepare("UPDATE carts SET status = 'merged', updated_at = ? WHERE id = ?").bind(new Date().toISOString(), guestCart.id).run();
  return { ok: true };
}

export async function validateCart(env: any, userId: string | null, sessionId: string | null) {
  const cartData: any = await getCart(env, userId, sessionId);
  const unavailable: string[] = [];
  const priceChanges: { productId: string; old: number; new: number }[] = [];
  for (const item of cartData.items) {
    if (!item.inStock) unavailable.push(item.productId);
    if (item.priceChanged) priceChanges.push({ productId: item.productId, old: item.unitPriceCents, new: item.currentPriceCents });
  }
  return { ...cartData, unavailable, priceChanges };
}
