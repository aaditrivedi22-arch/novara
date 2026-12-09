export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  price: number;
  compare_at_price: number | null;
  currency: string;
  rating: number;
  review_count: number;
  in_stock: number;
  stock_quantity: number;
  is_new: number;
  is_best_seller: number;
  is_sale: number;
  status: string;
  sku: string | null;
  is_demo: number;
  short_description: string;
  description: string;
  features: string;
  images: string;
  variants: string;
  tags: string;
  created_at: string;
};

export type ProductApi = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  categorySlug: string;
  price: number;
  compareAtPrice?: number;
  currency: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockQuantity: number;
  isNew: boolean;
  isBestSeller: boolean;
  isSale: boolean;
  status: string;
  sku?: string;
  isDemo: boolean;
  shortDescription: string;
  description: string;
  features: string[];
  images: { src: string; alt: string }[];
  variants: { id: string; name: string; value: string; inStock: boolean; stockQuantity?: number }[];
  tags: string[];
  createdAt: string;
};

export type ListFilters = {
  category?: string;
  q?: string;
  sort?: string;
  page?: number;
  limit?: number;
  status?: string;
};

export type ListResult = {
  products: ProductApi[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

const PLACEHOLDER_IMAGE = "/placeholder.svg";

function parseJson(value: string, fallback: any) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function mapProduct(row: ProductRow): ProductApi {
  const images = parseJson(row.images, []);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    category: row.category_name || "",
    categorySlug: row.category_slug || "",
    price: row.price,
    compareAtPrice: row.compare_at_price ?? undefined,
    currency: row.currency,
    rating: row.rating,
    reviewCount: row.review_count,
    inStock: row.stock_quantity > 0,
    stockQuantity: row.stock_quantity,
    isNew: row.is_new === 1,
    isBestSeller: row.is_best_seller === 1,
    isSale: row.is_sale === 1,
    status: row.status,
    sku: row.sku ?? undefined,
    isDemo: row.is_demo === 1,
    shortDescription: row.short_description,
    description: row.description,
    features: parseJson(row.features, []),
    images: images.length ? images : [{ src: PLACEHOLDER_IMAGE, alt: row.name }],
    variants: parseJson(row.variants, []),
    tags: parseJson(row.tags, []),
    createdAt: row.created_at,
  };
}

export function validateProductInput(input: any, partial = false): { ok: boolean; errors: string[]; data: any } {
  const errors: string[] = [];
  const data: any = {};

  if (!partial || input.name !== undefined) {
    if (typeof input.name !== "string" || !input.name.trim()) errors.push("name is required");
    else data.name = input.name.trim();
  }
  if (!partial || input.slug !== undefined) {
    if (typeof input.slug !== "string" || !input.slug.trim()) errors.push("slug is required");
    else data.slug = input.slug.trim();
  }
  if (!partial || input.brand !== undefined) {
    if (typeof input.brand !== "string" || !input.brand.trim()) errors.push("brand is required");
    else data.brand = input.brand.trim();
  }
  if (!partial || input.categoryId !== undefined) {
    if (typeof input.categoryId !== "string" || !input.categoryId.trim()) errors.push("categoryId is required");
    else data.category_id = input.categoryId.trim();
  }
  if (!partial || input.price !== undefined) {
    const price = Number(input.price);
    if (!Number.isFinite(price) || price <= 0) errors.push("price must be a positive number");
    else data.price = price;
  }
  if (input.compareAtPrice !== undefined) {
    const compare = Number(input.compareAtPrice);
    if (!Number.isFinite(compare) || compare < 0) errors.push("compareAtPrice must be a non-negative number");
    else data.compare_at_price = compare;
  }
  if (input.stockQuantity !== undefined) {
    const stock = Number(input.stockQuantity);
    if (!Number.isInteger(stock) || stock < 0) errors.push("stockQuantity must be a non-negative integer");
    else data.stock_quantity = stock;
  }
  if (input.currency !== undefined) data.currency = String(input.currency);
  if (input.rating !== undefined) data.rating = Number(input.rating);
  if (input.reviewCount !== undefined) data.review_count = Number(input.reviewCount);
  if (input.shortDescription !== undefined) data.short_description = String(input.shortDescription);
  if (input.description !== undefined) data.description = String(input.description);
  if (input.features !== undefined) data.features = JSON.stringify(input.features);
  if (input.images !== undefined) data.images = JSON.stringify(input.images);
  if (input.variants !== undefined) data.variants = JSON.stringify(input.variants);
  if (input.tags !== undefined) data.tags = JSON.stringify(input.tags);
  if (input.status !== undefined) {
    if (!["draft", "active", "archived"].includes(input.status)) errors.push("status must be draft, active, or archived");
    else data.status = input.status;
  }
  if (input.sku !== undefined) data.sku = String(input.sku);

  if (!partial) {
    if (data.stock_quantity === undefined) data.stock_quantity = 0;
    if (data.status === undefined) data.status = "draft";
    if (data.currency === undefined) data.currency = "USD";
    if (data.compare_at_price === undefined) data.compare_at_price = null;
    if (data.features === undefined) data.features = "[]";
    if (data.images === undefined) data.images = "[]";
    if (data.variants === undefined) data.variants = "[]";
    if (data.tags === undefined) data.tags = "[]";
    if (data.short_description === undefined) data.short_description = "";
    if (data.description === undefined) data.description = "";
    if (data.rating === undefined) data.rating = 0;
    if (data.review_count === undefined) data.review_count = 0;
    if (data.is_new === undefined) data.is_new = 0;
    if (data.is_best_seller === undefined) data.is_best_seller = 0;
    if (data.is_sale === undefined) data.is_sale = 0;
  }

  return { ok: errors.length === 0, errors, data };
}

export function generateSku(slug: string): string {
  const base = slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `NV-${base}-${rand}`;
}

export async function listProducts(env: any, filters: ListFilters = {}): Promise<ListResult> {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(filters.limit) || 12));
  const offset = (page - 1) * limit;
  const status = filters.status || "active";

  const conditions: string[] = ["p.status = ?"];
  const params: any[] = [status];

  if (filters.category) {
    conditions.push("c.slug = ?");
    params.push(filters.category);
  }
  if (filters.q) {
    const term = `%${filters.q}%`;
    conditions.push("(p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ? OR p.tags LIKE ?)");
    params.push(term, term, term, term);
  }

  const where = "WHERE " + conditions.join(" AND ");

  const sortMap: Record<string, string> = {
    "price-asc": "p.price ASC",
    "price-desc": "p.price DESC",
    newest: "p.created_at DESC",
    popular: "p.review_count DESC, p.rating DESC",
  };
  const orderBy = sortMap[filters.sort || ""] || "p.created_at DESC";

  const countStmt = env.DB.prepare(`SELECT COUNT(*) as total FROM products p LEFT JOIN categories c ON c.id = p.category_id ${where}`);
  const countRow: any = await countStmt.bind(...params).first();
  const total = countRow?.total || 0;

  const listStmt = env.DB.prepare(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
  );
  const { results } = await listStmt.bind(...params, limit, offset).all();
  const products = (results || []).map((r: any) => mapProduct(r as ProductRow));

  return { products, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getProductBySlug(env: any, slug: string, status = "active"): Promise<ProductApi | null> {
  const stmt = env.DB.prepare(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ? AND p.status = ?`,
  );
  const row: any = await stmt.bind(slug, status).first();
  if (!row) return null;
  return mapProduct(row as ProductRow);
}

export async function createProduct(env: any, input: any): Promise<{ ok: boolean; errors?: string[]; product?: ProductApi }> {
  const validation = validateProductInput(input, false);
  if (!validation.ok) return { ok: false, errors: validation.errors };

  const id = input.id || `p-${Date.now()}`;
  const sku = input.sku || generateSku(validation.data.slug);
  const stmt = env.DB.prepare(
    `INSERT INTO products (
      id, slug, name, brand, category_id, price, compare_at_price, currency, rating, review_count,
      in_stock, is_new, is_best_seller, is_sale, short_description, description, features, images,
      variants, tags, status, sku, stock_quantity, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  await stmt.bind(
    id,
    validation.data.slug,
    validation.data.name,
    validation.data.brand,
    validation.data.category_id,
    validation.data.price,
    validation.data.compare_at_price,
    validation.data.currency,
    validation.data.rating,
    validation.data.review_count,
    validation.data.stock_quantity > 0 ? 1 : 0,
    validation.data.is_new || 0,
    validation.data.is_best_seller || 0,
    validation.data.is_sale || 0,
    validation.data.short_description,
    validation.data.description,
    validation.data.features,
    validation.data.images,
    validation.data.variants,
    validation.data.tags,
    validation.data.status,
    sku,
    validation.data.stock_quantity,
    input.isDemo ? 1 : 0,
  ).run();

  const product = await getProductBySlug(env, validation.data.slug, validation.data.status);
  return { ok: true, product: product || undefined };
}

export async function updateProduct(env: any, id: string, input: any): Promise<{ ok: boolean; errors?: string[]; product?: ProductApi }> {
  const validation = validateProductInput(input, true);
  if (!validation.ok) return { ok: false, errors: validation.errors };

  const fields = Object.keys(validation.data);
  if (fields.length === 0 && input.sku === undefined) {
    const existing = await getProductById(env, id);
    return { ok: true, product: existing || undefined };
  }

  const sets: string[] = [];
  const params: any[] = [];
  for (const field of fields) {
    sets.push(`${field} = ?`);
    params.push(validation.data[field]);
  }
  if (input.sku !== undefined) {
    sets.push("sku = ?");
    params.push(String(input.sku));
  }
  if (validation.data.stock_quantity !== undefined) {
    sets.push("in_stock = ?");
    params.push(validation.data.stock_quantity > 0 ? 1 : 0);
  }
  params.push(id);

  await env.DB.prepare(`UPDATE products SET ${sets.join(", ")} WHERE id = ?`).bind(...params).run();
  const product = await getProductById(env, id);
  return { ok: true, product: product || undefined };
}

export async function getProductById(env: any, id: string): Promise<ProductApi | null> {
  const stmt = env.DB.prepare(
    `SELECT p.*, c.name as category_name, c.slug as category_slug
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.id = ?`,
  );
  const row: any = await stmt.bind(id).first();
  if (!row) return null;
  return mapProduct(row as ProductRow);
}

export async function listCategories(env: any) {
  const { results } = await env.DB.prepare("SELECT id, slug, name, description FROM categories ORDER BY name").all();
  return results || [];
}
