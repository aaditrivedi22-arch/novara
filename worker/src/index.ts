import {
  listProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  listCategories,
  mapProduct,
} from "./services/productService";
import {
  getCart,
  addItem,
  updateItem,
  removeItem,
  mergeGuestCart,
  validateCart,
} from "./services/cartService";
import {
  createOrder,
  getOrder,
  listOrders,
  updateOrderStatus,
  releaseExpiredReservations,
} from "./services/orderService";
import { getAdminUser, audit, overview, listTable } from "./services/adminService";
import { initiatePayment } from "./services/paymentService";
import {
  register,
  login,
  createSession,
  getSessionUser,
  deleteSession,
  requestPasswordReset,
  confirmPasswordReset,
  requestEmailVerification,
  confirmEmailVerification,
  checkRateLimit,
} from "./services/authService";

export interface Env {
  DB: D1Database;
  IMAGES: R2Bucket;
  ADMIN_TOKEN?: string;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Admin-Token",
  "Access-Control-Allow-Credentials": "true",
};

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS, ...headers },
  });
}

function getCookie(request: Request, name: string): string | null {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function setSessionCookie(token: string, secure: boolean): string {
  return `novara_session=${encodeURIComponent(token)}; Path=/; HttpOnly; ${secure ? "Secure; " : ""}SameSite=Strict; Max-Age=604800`;
}

function clearSessionCookie(secure: boolean): string {
  return `novara_session=; Path=/; HttpOnly; ${secure ? "Secure; " : ""}SameSite=Strict; Max-Age=0`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const secure = url.protocol === "https:";

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS_HEADERS });
    }

    try {
      if (path === "/api/health") {
        return json({ ok: true, service: "novara-api" });
      }

      if (path === "/api/categories") {
        const categories = await listCategories(env);
        return json({ categories });
      }

      if (path === "/api/products") {
        if (request.method === "POST") {
          if (env.ADMIN_TOKEN && request.headers.get("X-Admin-Token") !== env.ADMIN_TOKEN) {
            return json({ error: "Unauthorized" }, 401);
          }
          const input = await request.json();
          const result = await (await import("./services/productService")).createProduct(env, input);
          if (!result.ok) return json({ error: "Validation failed", errors: result.errors }, 400);
          return json({ product: result.product }, 201);
        }

        const filters = {
          category: url.searchParams.get("category") || undefined,
          q: url.searchParams.get("q") || undefined,
          sort: url.searchParams.get("sort") || undefined,
          page: Number(url.searchParams.get("page") || "1"),
          limit: Number(url.searchParams.get("limit") || "12"),
          status: url.searchParams.get("status") || undefined,
        };
        const result = await listProducts(env, filters);
        return json(result);
      }

      const productMatch = path.match(/^\/api\/products\/([^/]+)$/);
      if (productMatch) {
        const slugOrId = decodeURIComponent(productMatch[1]);
        if (request.method === "GET") {
          const product = await getProductBySlug(env, slugOrId);
          if (!product) return json({ error: "Product not found" }, 404);
          return json({ product });
        }
        if (request.method === "PUT" || request.method === "PATCH") {
          if (env.ADMIN_TOKEN && request.headers.get("X-Admin-Token") !== env.ADMIN_TOKEN) {
            return json({ error: "Unauthorized" }, 401);
          }
          const input = await request.json();
          const result = await updateProduct(env, slugOrId, input);
          if (!result.ok) return json({ error: "Validation failed", errors: result.errors }, 400);
          return json({ product: result.product });
        }
      }

      // Auth routes
      if (path === "/api/auth/register" && request.method === "POST") {
        const ip = request.headers.get("CF-Connecting-IP") || "unknown";
        if (!(await checkRateLimit(env, `register:${ip}`, 10, 3600))) {
          return json({ error: "Too many requests" }, 429);
        }
        const input = await request.json();
        const result = await register(env, input);
        if (!result.ok) return json({ error: "Registration failed", errors: result.errors }, 400);
        const token = await createSession(env, result.user!.id);
        await requestEmailVerification(env, result.user!.id);
        return json({ user: result.user }, 201, { "Set-Cookie": setSessionCookie(token, secure) });
      }

      if (path === "/api/auth/login" && request.method === "POST") {
        const ip = request.headers.get("CF-Connecting-IP") || "unknown";
        if (!(await checkRateLimit(env, `login:${ip}`, 20, 3600))) {
          return json({ error: "Too many requests" }, 429);
        }
        const input: any = await request.json();
        const result = await login(env, input.email, input.password);
        if (!result.ok) return json({ error: "Login failed", errors: result.errors }, 401);
        const token = await createSession(env, result.user!.id);
        return json({ user: result.user }, 200, { "Set-Cookie": setSessionCookie(token, secure) });
      }

      if (path === "/api/auth/logout" && request.method === "POST") {
        const token = getCookie(request, "novara_session");
        await deleteSession(env, token);
        return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie(secure) });
      }

      if (path === "/api/auth/me" && request.method === "GET") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        return json({ user });
      }

      if (path === "/api/auth/password-reset/request" && request.method === "POST") {
        const ip = request.headers.get("CF-Connecting-IP") || "unknown";
        if (!(await checkRateLimit(env, `reset:${ip}`, 5, 3600))) {
          return json({ error: "Too many requests" }, 429);
        }
        const input: any = await request.json();
        await requestPasswordReset(env, input.email);
        return json({ ok: true });
      }

      if (path === "/api/auth/password-reset/confirm" && request.method === "POST") {
        const input: any = await request.json();
        const result = await confirmPasswordReset(env, input.token, input.password);
        if (!result.ok) return json({ error: "Reset failed", errors: result.errors }, 400);
        return json({ ok: true });
      }

      if (path === "/api/auth/verify-email/request" && request.method === "POST") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        await requestEmailVerification(env, user.id);
        return json({ ok: true });
      }

      if (path === "/api/auth/verify-email/confirm" && request.method === "POST") {
        const input: any = await request.json();
        const result = await confirmEmailVerification(env, input.token);
        if (!result.ok) return json({ error: "Verification failed", errors: result.errors }, 400);
        return json({ ok: true });
      }

      // Profile
      if (path === "/api/profile" && request.method === "GET") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        return json({ user });
      }

      if (path === "/api/profile" && (request.method === "PUT" || request.method === "PATCH")) {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        const input: any = await request.json();
        const fields: string[] = [];
        const params: any[] = [];
        if (input.firstName) { fields.push("first_name = ?"); params.push(String(input.firstName)); }
        if (input.lastName) { fields.push("last_name = ?"); params.push(String(input.lastName)); }
        if (fields.length) {
          params.push(user.id);
          await env.DB.prepare(`UPDATE users SET ${fields.join(", ")}, updated_at = ? WHERE id = ?`).bind(...params.slice(0, -1), new Date().toISOString(), user.id).run();
        }
        const updated = await getSessionUser(env, token);
        return json({ user: updated });
      }

      // Addresses
      if (path === "/api/addresses" && request.method === "GET") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        const { results } = await env.DB.prepare("SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at").bind(user.id).all();
        return json({ addresses: results || [] });
      }

      if (path === "/api/addresses" && request.method === "POST") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        const input: any = await request.json();
        const id = crypto.randomUUID();
        await env.DB.prepare(
          "INSERT INTO addresses (id, user_id, label, line1, line2, city, region, postal_code, country, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        ).bind(id, user.id, input.label || null, input.line1, input.line2 || null, input.city, input.region, input.postalCode, input.country, input.isDefault ? 1 : 0).run();
        return json({ id }, 201);
      }

      const addressMatch = path.match(/^\/api\/addresses\/([^/]+)$/);
      if (addressMatch) {
        const id = decodeURIComponent(addressMatch[1]);
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        const row: any = await env.DB.prepare("SELECT * FROM addresses WHERE id = ? AND user_id = ?").bind(id, user.id).first();
        if (!row) return json({ error: "Not found" }, 404);

        if (request.method === "PUT" || request.method === "PATCH") {
          const input: any = await request.json();
          await env.DB.prepare(
            "UPDATE addresses SET label=?, line1=?, line2=?, city=?, region=?, postal_code=?, country=?, is_default=?, updated_at=? WHERE id=? AND user_id=?",
          ).bind(input.label || null, input.line1, input.line2 || null, input.city, input.region, input.postalCode, input.country, input.isDefault ? 1 : 0, new Date().toISOString(), id, user.id).run();
          return json({ ok: true });
        }
        if (request.method === "DELETE") {
          await env.DB.prepare("DELETE FROM addresses WHERE id = ? AND user_id = ?").bind(id, user.id).run();
          return json({ ok: true });
        }
      }

      // Orders for current user
      if (path === "/api/orders" && request.method === "GET") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        const { results } = await env.DB.prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC").bind(user.id).all();
        return json({ orders: results || [] });
      }

      if (path === "/api/orders" && request.method === "POST") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        const input: any = await request.json();
        const result = await createOrder(env, {
          userId: user?.id || null,
          email: input.email,
          items: input.items,
          shippingAddress: input.shippingAddress,
          sessionId: input.sessionId || null,
          idempotencyKey: request.headers.get("Idempotency-Key") || input.idempotencyKey || null,
        });
        if (!result.ok) return json({ error: "Checkout failed", errors: result.errors }, 400);
        return json({ order: result.order, duplicate: result.duplicate || false }, 201);
      }

      const orderDetailMatch = path.match(/^\/api\/orders\/([^/]+)$/);
      if (orderDetailMatch && request.method === "GET") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        const order = await getOrder(env, decodeURIComponent(orderDetailMatch[1]), user?.id || null);
        if (!order) return json({ error: "Not found" }, 404);
        return json({ order });
      }

      const orderStatusMatch = path.match(/^\/api\/orders\/([^/]+)\/status$/);
      if (orderStatusMatch && request.method === "PUT") {
        if (env.ADMIN_TOKEN && request.headers.get("X-Admin-Token") !== env.ADMIN_TOKEN) {
          return json({ error: "Unauthorized" }, 401);
        }
        const input: any = await request.json();
        const result = await updateOrderStatus(env, decodeURIComponent(orderStatusMatch[1]), input.status, input.note);
        if (!result.ok) return json({ error: "Status update failed", errors: result.errors }, 400);
        return json({ ok: true });
      }

      const paymentInitMatch = path.match(/^\/api\/orders\/([^/]+)\/payment\/initiate$/);
      if (paymentInitMatch && request.method === "POST") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        const order = await getOrder(env, decodeURIComponent(paymentInitMatch[1]), user?.id || null);
        if (!order) return json({ error: "Not found" }, 404);
        const result = await initiatePayment(env, decodeURIComponent(paymentInitMatch[1]));
        if (!result.ok) return json({ error: "Payment initiation failed", errors: result.errors }, 400);
        return json(result);
      }

      if (path === "/api/orders/release-expired" && request.method === "POST") {
        if (env.ADMIN_TOKEN && request.headers.get("X-Admin-Token") !== env.ADMIN_TOKEN) {
          return json({ error: "Unauthorized" }, 401);
        }
        const result = await releaseExpiredReservations(env);
        return json(result);
      }

      // Wishlist (server-backed for logged-in users)
      if (path === "/api/wishlist" && request.method === "GET") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        const { results: wishlists } = await env.DB.prepare("SELECT id FROM wishlists WHERE user_id = ?").bind(user.id).all();
        let wishlistId = wishlists?.[0]?.id;
        if (!wishlistId) {
          wishlistId = crypto.randomUUID();
          await env.DB.prepare("INSERT INTO wishlists (id, user_id, name) VALUES (?, ?, 'Default')").bind(wishlistId, user.id).run();
        }
        const { results: rows } = await env.DB.prepare(
          "SELECT p.*, c.name as category_name, c.slug as category_slug FROM wishlist_items wi JOIN products p ON p.id = wi.product_id LEFT JOIN categories c ON c.id = p.category_id WHERE wi.wishlist_id = ?",
        ).bind(wishlistId).all();
        const items = (rows || []).map((r: any) => mapProduct(r));
        return json({ wishlistId, items });
      }

      if (path === "/api/wishlist/items" && request.method === "POST") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        const input: any = await request.json();
        const { results: wishlists } = await env.DB.prepare("SELECT id FROM wishlists WHERE user_id = ?").bind(user.id).all();
        let wishlistId = wishlists?.[0]?.id;
        if (!wishlistId) {
          wishlistId = crypto.randomUUID();
          await env.DB.prepare("INSERT INTO wishlists (id, user_id, name) VALUES (?, ?, 'Default')").bind(wishlistId, user.id).run();
        }
        await env.DB.prepare("INSERT OR IGNORE INTO wishlist_items (id, wishlist_id, product_id, variant_id) VALUES (?, ?, ?, ?)").bind(crypto.randomUUID(), wishlistId, input.productId, input.variantId || null).run();
        return json({ ok: true });
      }

      const wishlistItemMatch = path.match(/^\/api\/wishlist\/items\/([^/]+)$/);
      if (wishlistItemMatch && request.method === "DELETE") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        const productId = decodeURIComponent(wishlistItemMatch[1]);
        const { results: wishlists } = await env.DB.prepare("SELECT id FROM wishlists WHERE user_id = ?").bind(user.id).all();
        const wishlistId = wishlists?.[0]?.id;
        if (wishlistId) {
          await env.DB.prepare("DELETE FROM wishlist_items WHERE wishlist_id = ? AND product_id = ?").bind(wishlistId, productId).run();
        }
        return json({ ok: true });
      }

      // Cart routes
      if (path === "/api/cart" && request.method === "GET") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        const sessionId = url.searchParams.get("sessionId");
        const cart = await getCart(env, user?.id || null, sessionId);
        return json(cart);
      }

      if (path === "/api/cart/items" && request.method === "POST") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        const input: any = await request.json();
        const result = await addItem(env, user?.id || null, input.sessionId || null, input);
        if (!result.ok) return json({ error: "Cart error", errors: result.errors }, 400);
        const cart = await getCart(env, user?.id || null, input.sessionId || null);
        return json(cart);
      }

      const cartItemMatch = path.match(/^\/api\/cart\/items\/([^/]+)$/);
      if (cartItemMatch && request.method === "PATCH") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        const input: any = await request.json();
        const sessionId = input.sessionId || url.searchParams.get("sessionId");
        const result = await updateItem(env, user?.id || null, sessionId, decodeURIComponent(cartItemMatch[1]), Number(input.quantity));
        if (!result.ok) return json({ error: "Cart error", errors: result.errors }, 400);
        const cart = await getCart(env, user?.id || null, sessionId);
        return json(cart);
      }
      if (cartItemMatch && request.method === "DELETE") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        const sessionId = url.searchParams.get("sessionId");
        await removeItem(env, user?.id || null, sessionId, decodeURIComponent(cartItemMatch[1]));
        const cart = await getCart(env, user?.id || null, sessionId);
        return json(cart);
      }

      if (path === "/api/cart/merge" && request.method === "POST") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        if (!user) return json({ error: "Unauthorized" }, 401);
        const input: any = await request.json();
        await mergeGuestCart(env, user.id, input.sessionId);
        const cart = await getCart(env, user.id, null);
        return json(cart);
      }

      if (path === "/api/cart/validate" && request.method === "GET") {
        const token = getCookie(request, "novara_session");
        const user = await getSessionUser(env, token);
        const sessionId = url.searchParams.get("sessionId");
        const result = await validateCart(env, user?.id || null, sessionId);
        return json(result);
      }

      // Admin routes
      if (path.startsWith("/api/admin/")) {
        const token = getCookie(request, "novara_session");
        const admin = await getAdminUser(env, token);
        if (!admin) return json({ error: "Unauthorized" }, 401);

        if (path === "/api/admin/overview" && request.method === "GET") {
          const data = await overview(env);
          return json(data);
        }

        const adminResourceMatch = path.match(/^\/api\/admin\/([a-z_]+)$/);
        if (adminResourceMatch && request.method === "GET") {
          const resource = adminResourceMatch[1];
          const tableMap: Record<string, { table: string; search?: string }> = {
            orders: { table: "orders", search: "number" },
            products: { table: "products", search: "name" },
            categories: { table: "categories", search: "name" },
            variants: { table: "product_variants", search: "name" },
            inventory: { table: "inventory" },
            customers: { table: "users", search: "email" },
            suppliers: { table: "suppliers", search: "name" },
            payments: { table: "payments" },
            shipments: { table: "shipments" },
            coupons: { table: "coupons", search: "code" },
            returns: { table: "returns" },
            reviews: { table: "reviews" },
            audit: { table: "audit_logs" },
          };
          const cfg = tableMap[resource];
          if (!cfg) return json({ error: "Not found" }, 404);
          const page = Number(url.searchParams.get("page") || "1");
          const limit = Number(url.searchParams.get("limit") || "20");
          const q = url.searchParams.get("q") || undefined;
          const data = await listTable(env, cfg.table, page, limit, q, cfg.search);
          return json(data);
        }

        const adminOrderStatusMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/status$/);
        if (adminOrderStatusMatch && request.method === "PATCH") {
          const input: any = await request.json();
          const result = await updateOrderStatus(env, decodeURIComponent(adminOrderStatusMatch[1]), input.status, input.note);
          if (!result.ok) return json({ error: "Status update failed", errors: result.errors }, 400);
          await audit(env, admin.id, "update_order_status", "order", adminOrderStatusMatch[1], { status: input.status });
          return json({ ok: true });
        }

        if (path === "/api/admin/products" && request.method === "POST") {
          const input = await request.json();
          const result = await createProduct(env, input);
          if (!result.ok) return json({ error: "Validation failed", errors: result.errors }, 400);
          await audit(env, admin.id, "create_product", "product", result.product?.id, input);
          return json({ product: result.product }, 201);
        }

        const adminProductMatch = path.match(/^\/api\/admin\/products\/([^/]+)$/);
        if (adminProductMatch && (request.method === "PUT" || request.method === "PATCH")) {
          const input = await request.json();
          const result = await updateProduct(env, decodeURIComponent(adminProductMatch[1]), input);
          if (!result.ok) return json({ error: "Validation failed", errors: result.errors }, 400);
          await audit(env, admin.id, "update_product", "product", adminProductMatch[1], input);
          return json({ product: result.product });
        }
        if (adminProductMatch && request.method === "DELETE") {
          await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(decodeURIComponent(adminProductMatch[1])).run();
          await audit(env, admin.id, "delete_product", "product", adminProductMatch[1], {});
          return json({ ok: true });
        }

        if (path === "/api/admin/inventory" && request.method === "PATCH") {
          const input: any = await request.json();
          await env.DB.prepare("UPDATE inventory SET quantity = ?, reserved_quantity = ?, updated_at = ? WHERE id = ?").bind(input.quantity, input.reservedQuantity ?? 0, new Date().toISOString(), input.id).run();
          await audit(env, admin.id, "update_inventory", "inventory", input.id, input);
          return json({ ok: true });
        }

        if (path === "/api/admin/categories" && request.method === "POST") {
          const input: any = await request.json();
          const id = crypto.randomUUID();
          await env.DB.prepare("INSERT INTO categories (id, slug, name, description) VALUES (?, ?, ?, ?)").bind(id, input.slug, input.name, input.description || null).run();
          await audit(env, admin.id, "create_category", "category", id, input);
          return json({ id }, 201);
        }

        const adminCategoryMatch = path.match(/^\/api\/admin\/categories\/([^/]+)$/);
        if (adminCategoryMatch && (request.method === "PUT" || request.method === "PATCH")) {
          const input: any = await request.json();
          await env.DB.prepare("UPDATE categories SET slug = ?, name = ?, description = ? WHERE id = ?").bind(input.slug, input.name, input.description || null, decodeURIComponent(adminCategoryMatch[1])).run();
          await audit(env, admin.id, "update_category", "category", adminCategoryMatch[1], input);
          return json({ ok: true });
        }
        if (adminCategoryMatch && request.method === "DELETE") {
          await env.DB.prepare("DELETE FROM categories WHERE id = ?").bind(decodeURIComponent(adminCategoryMatch[1])).run();
          await audit(env, admin.id, "delete_category", "category", adminCategoryMatch[1], {});
          return json({ ok: true });
        }

        const adminUserRoleMatch = path.match(/^\/api\/admin\/users\/([^/]+)\/role$/);
        if (adminUserRoleMatch && request.method === "PATCH") {
          const input: any = await request.json();
          await env.DB.prepare("UPDATE users SET role = ?, updated_at = ? WHERE id = ?").bind(input.role, new Date().toISOString(), decodeURIComponent(adminUserRoleMatch[1])).run();
          await audit(env, admin.id, "update_user_role", "user", adminUserRoleMatch[1], { role: input.role });
          return json({ ok: true });
        }

        return json({ error: "Not found" }, 404);
      }

      return json({ error: "Not found" }, 404);
    } catch (err) {
      return json({ error: "Server error", detail: String(err) }, 500);
    }
  },
  async scheduled(event: any, env: Env, ctx: any) {
    ctx.waitUntil(releaseExpiredReservations(env));
  },
};
