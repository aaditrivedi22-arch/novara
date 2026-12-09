import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

import { formatPrice } from "../lib/format";

export function AccountPage() {
  const { user, isAuthenticated, logout } = useAuth();
  const { count } = useCart();
  const { items: wishlist } = useWishlist();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<{ total: number }[]>([]);

  useEffect(() => {
    if (!isAuthenticated) navigate("/login");
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";
    fetch(`${API_BASE}/api/orders`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .catch(() => setOrders([]));
  }, [isAuthenticated]);

  if (!user) return null;

  const totalSpent = orders.reduce((n: any, o: any) => n + (o.total || 0), 0);

  return (
    <div className="container account-page">
      <div className="page-header">
        <h1 className="page-header__title">My account</h1>
        <p className="page-header__subtitle">Welcome back, {user.firstName}.</p>
      </div>

      <div className="account-grid">
        <nav className="account-nav" aria-label="Account">
          <Link to="/account">Overview</Link>
          <Link to="/account/orders">Order history</Link>
          <Link to="/wishlist">Wishlist</Link>
          <Link to="/cart">Cart</Link>
          <button onClick={logout} style={{ textAlign: "left", width: "100%", padding: "var(--space-2) var(--space-3)", borderRadius: "var(--radius-sm)", color: "var(--color-sale)" }}>
            Log out
          </button>
        </nav>

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          <div className="account-card">
            <h2>Profile</h2>
            <div className="account-card__row">
              <span className="account-card__label">Name</span>
              <span>{user.firstName} {user.lastName}</span>
            </div>
            <div className="account-card__row">
              <span className="account-card__label">Email</span>
              <span>{user.email}</span>
            </div>
            <div className="account-card__row">
              <span className="account-card__label">Member since</span>
              <span>{new Date(user.createdAt).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="account-card">
            <h2>Overview</h2>
            <div className="account-card__row">
              <span className="account-card__label">Orders</span>
              <span>{orders.length}</span>
            </div>
            <div className="account-card__row">
              <span className="account-card__label">Total spent (demo)</span>
              <span>{formatPrice(totalSpent)}</span>
            </div>
            <div className="account-card__row">
              <span className="account-card__label">Wishlist items</span>
              <span>{wishlist.length}</span>
            </div>
            <div className="account-card__row">
              <span className="account-card__label">Cart items</span>
              <span>{count}</span>
            </div>
          </div>

          <div className="account-card">
            <h2>Quick links</h2>
            <div style={{ display: "flex", gap: "var(--space-3)", flexWrap: "wrap" }}>
              <Link to="/account/orders" className="btn btn--secondary">View orders</Link>
              <Link to="/products" className="btn btn--secondary">Continue shopping</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
