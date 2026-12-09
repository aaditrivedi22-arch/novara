import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchProducts, toProduct } from "../lib/api";
import { ProductGrid } from "../components/product/ProductGrid";
import { LoadingState } from "../components/ui/LoadingState";
import { ErrorState } from "../components/ui/ErrorState";

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [input, setInput] = useState(params.get("q") ?? "");
  const term = params.get("q") ?? "";

  const [products, setProducts] = useState<ReturnType<typeof toProduct>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const value = term.trim();
    if (!value) {
      setProducts([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    fetchProducts({ q: value, limit: 24 })
      .then((res) => {
        if (!active) return;
        setProducts(res.products.map(toProduct));
      })
      .catch((e) => {
        if (!active) return;
        setError(e.message || "Search failed.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [term]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    if (input.trim()) next.set("q", input.trim());
    else next.delete("q");
    setParams(next, { replace: true });
  };

  return (
    <div className="container search-page">
      <div className="page-header">
        <h1 className="page-header__title">Search</h1>
      </div>
      <form onSubmit={submit}>
        <input
          className="search-input"
          type="search"
          placeholder="Search products, categories, tags…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Search"
        />
      </form>
      {term.trim() ? (
        <>
          {loading && <LoadingState label="Searching…" />}
          {error && <ErrorState message={error} />}
          {!loading && !error && (
            <>
              <p style={{ color: "var(--color-muted)", marginBottom: "var(--space-4)" }}>
                {products.length} result{products.length === 1 ? "" : "s"} for “{term}”
              </p>
              <ProductGrid products={products} emptyMessage="No products match your search." />
            </>
          )}
        </>
      ) : (
        <p style={{ color: "var(--color-muted)" }}>Start typing to search the demo catalog.</p>
      )}
    </div>
  );
}
