export async function getAdminUser(env: any, token: string | null) {
  if (!token) return null;
  const { hashToken } = await import("../lib/crypto");
  const hash = await hashToken(token);
  const row: any = await env.DB.prepare(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
  ).bind(hash, new Date().toISOString()).first();
  if (!row || row.role !== "admin") return null;
  return row;
}

export async function audit(env: any, actorId: string | null, action: string, entityType: string, entityId: string | null, metadata: any = {}) {
  await env.DB.prepare(
    "INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata) VALUES (?, ?, ?, ?, ?, ?)",
  ).bind(crypto.randomUUID(), actorId, action, entityType, entityId, JSON.stringify(metadata)).run();
}

export async function overview(env: any) {
  const orders: any = await env.DB.prepare("SELECT COUNT(*) as c, COALESCE(SUM(total),0) as gross FROM orders").first();
  const paid: any = await env.DB.prepare("SELECT COALESCE(SUM(total),0) as net FROM orders WHERE status IN ('paid','processing','assigned_to_supplier','shipped','delivered')").first();
  const pending: any = await env.DB.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'pending_payment'").first();
  const delivered: any = await env.DB.prepare("SELECT COUNT(*) as c FROM orders WHERE status = 'delivered'").first();
  const refunds: any = await env.DB.prepare("SELECT COALESCE(SUM(total),0) as r FROM orders WHERE status IN ('refund_pending','refunded')").first();
  const aov = orders.c ? orders.gross / orders.c : 0;

  const { results: bestSellers } = await env.DB.prepare(
    "SELECT oi.name, SUM(oi.quantity) as qty FROM order_items oi GROUP BY oi.name ORDER BY qty DESC LIMIT 5",
  ).all();
  const { results: lowStock } = await env.DB.prepare(
    "SELECT p.name, p.in_stock FROM products p WHERE p.in_stock = 0 LIMIT 10",
  ).all();

  return {
    grossSales: orders.gross,
    netSales: paid.net,
    orderCount: orders.c,
    averageOrderValue: aov,
    pendingOrders: pending.c,
    deliveredOrders: delivered.c,
    refundTotals: refunds.r,
    bestSellingProducts: bestSellers || [],
    lowStockProducts: lowStock || [],
  };
}

export async function listTable(env: any, table: string, page = 1, limit = 20, q?: string, searchColumn?: string) {
  const safeTables = new Set(["orders","products","categories","product_variants","inventory","users","suppliers","payments","shipments","coupons","returns","reviews","audit_logs"]);
  if (!safeTables.has(table)) return { rows: [], total: 0, page, limit };
  const offset = (page - 1) * limit;
  let where = "";
  const params: any[] = [];
  if (q && searchColumn) {
    where = `WHERE ${searchColumn} LIKE ?`;
    params.push(`%${q}%`);
  }
  const totalRow: any = await env.DB.prepare(`SELECT COUNT(*) as c FROM ${table} ${where}`).bind(...params).first();
  const { results } = await env.DB.prepare(`SELECT * FROM ${table} ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...params, limit, offset).all();
  return { rows: results || [], total: totalRow?.c || 0, page, limit };
}
