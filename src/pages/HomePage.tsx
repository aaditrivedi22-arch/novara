import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProducts, fetchCategories, toProduct } from "../lib/api";
import { ProductGrid } from "../components/product/ProductGrid";
import { Badge } from "../components/ui/Badge";
import { LoadingState } from "../components/ui/LoadingState";
import { ErrorState } from "../components/ui/ErrorState";
import type { Product } from "../types/product";

const heroImg = "https://picsum.photos/seed/novara-hero/900/1100";

export function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ slug: string; name: string; description: string; imageSeed?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchProducts({ limit: 50 }), fetchCategories()])
      .then(([prodRes, catRes]) => {
        if (!active) return;
        setProducts(prodRes.products.map(toProduct));
        setCategories(catRes.categories.map((c) => ({ slug: c.slug, name: c.name, description: c.description })));
      })
      .catch((e) => {
        if (!active) return;
        setError(e.message || "Failed to load storefront.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNew).slice(0, 4);

  return (
    <div>
      <section className="hero">
        <div className="container hero__grid">
          <div>
            <div className="hero__badge-row">
              <Badge variant="demo">Demo storefront</Badge>
            </div>
            <p className="hero__eyebrow">NOVARA — Considered objects</p>
            <h1 className="hero__title">Everyday essentials, quietly refined.</h1>
            <p className="hero__subtitle">
              A curated edit of clothing, footwear, accessories and home objects designed to last.
              Crafted materials, honest construction, timeless silhouettes.
            </p>
            <div className="hero__actions">
              <Link to="/products" className="btn btn--primary btn--lg">Shop all</Link>
              <Link to="/category/clothing" className="btn btn--secondary btn--lg">New arrivals</Link>
            </div>
          </div>
          <div className="hero__media">
            <img src={heroImg} alt="NOVARA hero" loading="eager" width="900" height="1100" />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="features">
            <div className="feature">
              <div className="feature__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></svg>
              </div>
              <div>
                <p className="feature__title">Considered materials</p>
                <p className="feature__text">Natural fibers and durable finishes chosen to age well.</p>
              </div>
            </div>
            <div className="feature">
              <div className="feature__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
              </div>
              <div>
                <p className="feature__title">Fast, careful delivery</p>
                <p className="feature__text">Orders ship within 24 hours with tracked delivery.</p>
              </div>
            </div>
            <div className="feature">
              <div className="feature__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
              </div>
              <div>
                <p className="feature__title">30-day returns</p>
                <p className="feature__text">Easy returns on unworn items in original condition.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__header">
            <h2 className="section__title">Shop by category</h2>
            <Link to="/products" className="section__link">View all →</Link>
          </div>
          <div className="category-grid">
            {categories.map((c) => (
              <Link key={c.slug} to={`/category/${c.slug}`} className="category-tile">
                <img src={`https://picsum.photos/seed/cat-${c.slug}/600/800`} alt={c.name} loading="lazy" />
                <div className="category-tile__overlay">
                  <span className="category-tile__name">{c.name}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {loading && (
        <section className="section">
          <div className="container">
            <LoadingState />
          </div>
        </section>
      )}
      {error && (
        <section className="section">
          <div className="container">
            <ErrorState message={error} />
          </div>
        </section>
      )}

      {!loading && !error && (
        <>
          <section className="section">
            <div className="container">
              <div className="section__header">
                <h2 className="section__title">Best sellers</h2>
                <Link to="/products" className="section__link">Shop all →</Link>
              </div>
              <ProductGrid products={bestSellers} />
            </div>
          </section>

          <section className="section">
            <div className="container">
              <div className="section__header">
                <h2 className="section__title">New arrivals</h2>
                <Link to="/products?sort=newest" className="section__link">Shop all →</Link>
              </div>
              <ProductGrid products={newArrivals} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
