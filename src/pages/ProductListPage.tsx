import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchProducts, fetchCategories, toProduct } from "../lib/api";
import { ProductGrid } from "../components/product/ProductGrid";
import { LoadingState } from "../components/ui/LoadingState";
import { ErrorState } from "../components/ui/ErrorState";

export function ProductListPage() {
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = useState(params.get("sort") ?? "featured");
  const [category, setCategory] = useState(params.get("category") ?? "all");
  const [page, setPage] = useState(Number(params.get("page") ?? "1"));

  const [categories, setCategories] = useState<{ slug: string; name: string }[]>([]);
  const [products, setProducts] = useState<ReturnType<typeof toProduct>[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories()
      .then((res) => setCategories(res.categories))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchProducts({
      category: category === "all" ? undefined : category,
      sort: sort === "featured" ? undefined : sort,
      page,
      limit: 12,
    })
      .then((res) => {
        if (!active) return;
        setProducts(res.products.map(toProduct));
        setTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .catch((e) => {
        if (!active) return;
        setError(e.message || "Failed to load products.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, sort, page]);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value === "all" || value === "featured") next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-header__title">All products</h1>
          <p className="page-header__subtitle">
            {total} {total === 1 ? "product" : "products"} · Demo catalog
          </p>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar__left">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
              update("category", e.target.value);
            }}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="toolbar__right">
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
              update("sort", e.target.value);
            }}
            aria-label="Sort products"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="popular">Top rated</option>
          </select>
        </div>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} />}
      {!loading && !error && <ProductGrid products={products} emptyMessage="No products found." />}

      {totalPages > 1 && (
        <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: "var(--space-6)" }}>
          <button className="btn btn--secondary" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </button>
          <span style={{ alignSelf: "center" }}>
            Page {page} of {totalPages}
          </span>
          <button className="btn btn--secondary" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
