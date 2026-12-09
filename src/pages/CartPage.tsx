import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { CartItemRow } from "../components/cart/CartItem";
import { formatPrice } from "../lib/format";

export function CartPage() {
  const { items, subtotal, clear } = useCart();
  const { isAuthenticated } = useAuth();
  const [warnings, setWarnings] = useState<string[]>([]);
  const shipping = items.length ? 8 : 0;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  useEffect(() => {
    if (!isAuthenticated) return;
    const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";
    fetch(`${API_BASE}/api/cart/validate`, { credentials: "include" })
      .then((r) => r.json())
      .then((d: any) => {
        const w: string[] = [];
        if (d.unavailable?.length) w.push("Some items are no longer available.");
        if (d.priceChanges?.length) w.push("Some item prices changed.");
        setWarnings(w);
      })
      .catch(() => setWarnings([]));
  }, [isAuthenticated, items.length]);

  if (items.length === 0) {
    return (
      <div className="container cart-page">
        <div className="page-header">
          <h1 className="page-header__title">Your cart</h1>
        </div>
        <p style={{ color: "var(--color-muted)" }}>Your cart is empty.</p>
        <Link to="/products" className="btn btn--primary" style={{ marginTop: "var(--space-4)" }}>Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="container cart-page">
      <div className="page-header">
        <h1 className="page-header__title">Your cart</h1>
        <p className="page-header__subtitle">{items.length} item{items.length === 1 ? "" : "s"}</p>
      </div>
      {warnings.length > 0 && (
        <div className="checkout-demo-banner" style={{ marginBottom: "var(--space-4)" }}>
          {warnings.join(" ")}
        </div>
      )}
      <div className="cart-page__grid">
        <div className="cart-list">
          {items.map((item) => (
            <CartItemRow key={`${item.product.id}-${item.variantId ?? "default"}`} item={item} />
          ))}
          <button className="btn btn--ghost" onClick={clear} style={{ alignSelf: "flex-start" }}>Clear cart</button>
        </div>
        <aside className="cart-summary">
          <h2>Order summary</h2>
          <div className="cart-summary__row">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="cart-summary__row">
            <span>Shipping</span>
            <span>{formatPrice(shipping)}</span>
          </div>
          <div className="cart-summary__row">
            <span>Tax (est.)</span>
            <span>{formatPrice(tax)}</span>
          </div>
          <div className="cart-summary__row cart-summary__row--total">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
          <Link to="/checkout" className="btn btn--primary btn--full" style={{ marginTop: "var(--space-4)" }}>
            Proceed to checkout
          </Link>
          <p className="cart-summary__note">
            Demo store: no real payment or fulfillment occurs.
          </p>
        </aside>
      </div>
    </div>
  );
}
