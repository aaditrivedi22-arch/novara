import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchProduct, toProduct } from "../lib/api";
import { PriceTag } from "../components/product/PriceTag";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { Badge } from "../components/ui/Badge";
import { LoadingState } from "../components/ui/LoadingState";
import type { Product } from "../types/product";

export function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [variantId, setVariantId] = useState<string | undefined>();
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  const { addItem } = useCart();
  const { has, toggle } = useWishlist();

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    fetchProduct(slug)
      .then((res) => {
        if (!active) return;
        const p = toProduct(res.product);
        setProduct(p);
        setVariantId(p.variants?.[0]?.id);
        setQty(1);
        setActiveImage(0);
      })
      .catch((e) => {
        if (!active) return;
        setError(e.message || "Product not found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const selectedVariant = useMemo(
    () => product?.variants?.find((v) => v.id === variantId),
    [product, variantId],
  );

  if (loading) {
    return (
      <div className="container">
        <LoadingState label="Loading product…" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container">
        <div className="notfound">
          <h1>404</h1>
          <p>{error || "Product not found."}</p>
          <Link to="/products" className="btn btn--primary">Back to shop</Link>
        </div>
      </div>
    );
  }

  const wished = has(product.id);

  return (
    <div className="container pd">
      <nav aria-label="Breadcrumb" style={{ fontSize: 13, color: "var(--color-muted)", marginBottom: "var(--space-4)" }}>
        <Link to="/">Home</Link> / <Link to="/products">Shop</Link> / <span>{product.name}</span>
      </nav>

      <div className="pd__grid">
        <div className="pd__gallery">
          <div className="pd__main">
            <img
              src={product.images[activeImage]?.src ?? product.images[0]?.src}
              alt={product.images[activeImage]?.alt ?? product.name}
            />
          </div>
          {product.images.length > 1 && (
            <div className="pd__thumbs" role="tablist" aria-label="Product images">
              {product.images.map((img, i) => (
                <button
                  key={img.src}
                  type="button"
                  className={`pd__thumb ${i === activeImage ? "is-active" : ""}`}
                  onClick={() => setActiveImage(i)}
                  aria-pressed={i === activeImage}
                  aria-label={`View image ${i + 1}`}
                >
                  <img src={img.src} alt={img.alt ?? `${product.name} ${i + 1}`} loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pd__info">
          <p className="product-card__category">{product.category}</p>
          <h1>{product.name}</h1>
          <div className="pd__meta">
            <span aria-label={`Rated ${product.rating} out of 5`}>★ {product.rating.toFixed(1)}</span>
            <span>({product.reviewCount} reviews)</span>
            {product.isDemo && <Badge variant="demo">Demo data</Badge>}
          </div>

          <div className="pd__price-row">
            <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} currency={product.currency} />
            {!product.inStock && <Badge variant="sale">Out of stock</Badge>}
          </div>

          <p className="pd__desc">{product.description}</p>

          {product.variants && product.variants.length > 0 && (
            <div className="pd__variants">
              <h3>{product.variants[0].name}</h3>
              <div className="pd__variant-list">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    className={`pd__variant ${v.id === variantId ? "is-selected" : ""}`}
                    disabled={!v.inStock}
                    onClick={() => setVariantId(v.id)}
                    aria-pressed={v.id === variantId}
                  >
                    {v.value}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pd__actions">
            <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid var(--color-border)", borderRadius: "var(--radius-pill)", padding: "4px 8px" }}>
              <button aria-label="Decrease" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span style={{ minWidth: 24, textAlign: "center" }}>{qty}</span>
              <button aria-label="Increase" onClick={() => setQty((q) => Math.min(10, q + 1))}>+</button>
            </div>
            <button
              className="btn btn--primary"
              disabled={!product.inStock || (selectedVariant && !selectedVariant.inStock)}
              onClick={() => addItem(product, qty, variantId)}
            >
              Add to cart
            </button>
            <button
              className={`btn btn--secondary ${wished ? "is-wished" : ""}`}
              onClick={() => toggle(product)}
              aria-pressed={wished}
            >
              {wished ? "♥ Saved" : "♡ Wishlist"}
            </button>
          </div>

          <div className="pd__features">
            <h3>Details</h3>
            <ul>
              {product.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p style={{ fontSize: 13, color: "var(--color-muted)", marginTop: "var(--space-4)" }}>
              Short description: {product.shortDescription}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
