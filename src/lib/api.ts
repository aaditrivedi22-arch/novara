import type { Product } from "../types/product";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export type ApiProduct = {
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

export type ProductListResponse = {
  products: ApiProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type ApiCategory = {
  id: string;
  slug: string;
  name: string;
  description: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as any)?.error || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function fetchProducts(params: {
  category?: string;
  q?: string;
  sort?: string;
  page?: number;
  limit?: number;
  status?: string;
} = {}): Promise<ProductListResponse> {
  const search = new URLSearchParams();
  if (params.category) search.set("category", params.category);
  if (params.q) search.set("q", params.q);
  if (params.sort) search.set("sort", params.sort);
  if (params.page) search.set("page", String(params.page));
  if (params.limit) search.set("limit", String(params.limit));
  if (params.status) search.set("status", params.status);
  const qs = search.toString();
  return request<ProductListResponse>(`/api/products${qs ? `?${qs}` : ""}`);
}

export function fetchProduct(slug: string): Promise<{ product: ApiProduct }> {
  return request<{ product: ApiProduct }>(`/api/products/${encodeURIComponent(slug)}`);
}

export function toProduct(api: ApiProduct): Product {
  return {
    id: api.id,
    slug: api.slug,
    name: api.name,
    brand: api.brand,
    category: api.category,
    categorySlug: api.categorySlug,
    price: api.price,
    compareAtPrice: api.compareAtPrice,
    currency: api.currency,
    rating: api.rating,
    reviewCount: api.reviewCount,
    inStock: api.inStock,
    isNew: api.isNew,
    isBestSeller: api.isBestSeller,
    isSale: api.isSale,
    isDemo: api.isDemo,
    shortDescription: api.shortDescription,
    description: api.description,
    features: api.features,
    images: api.images,
    variants: api.variants,
    tags: api.tags,
  };
}

export function fetchCategories(): Promise<{ categories: ApiCategory[] }> {
  return request<{ categories: ApiCategory[] }>("/api/categories");
}
