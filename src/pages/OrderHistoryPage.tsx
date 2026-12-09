import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatPrice, formatDate } from "../lib/format";
import { Badge } from "../components/ui/Badge";
import { LoadingState } from "../components/ui/LoadingState";
import { ErrorState } from "../components/ui/ErrorState";

// helper added below
async function fetchApi(path: string) {
  const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";
  const res = await fetch(`${API_BASE}${path}`, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to load orders");
  return res.json();
}

type Order = {
  id: string;
  number: string;
  createdAt?: string;
  created_at?: string;
  status: string;
  total: number;
  items?: { product: { name: string; images: { src: string }[]; price: number; currency: string }; quantity: number }[];
};

export function OrderHistoryPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const location = useLocation();
  const placed = (location.state as { placed?: string } | null)?.placed;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetchApi("/api/orders")
      .then((data: any) => {
        if (!active) return;
        setOrders(data.orders || []);
      })
      .catch((e) => {
        if (!active) return;
        setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  if (authLoading) return <div className="container"><LoadingState /></div>;

  if (!isAuthenticated) {
    return (
      <div className="container orders-page">
        <div className="page-header"><h1 className="page-header__title">Order history</h1></div>
        <p style={{ color: "var(--color-muted)" }}>
          Please <Link to="/login" style={{ color: "var(--color-accent)", fontWeight: 600 }}>log in</Link> to view orders.
        </p>
      </div>
    );
  }

  return (
    <div className="container orders-page">
      <div className="page-header">
        <h1 className="page-header__title">Order history</h1>
        <p className="page-header__subtitle">Orders stored on the server. No real fulfillment occurs.</p>
      </div>

      {placed && (
        <div className="checkout-demo-banner" style={{ marginBottom: "var(--space-6)" }}>
          Order {placed} placed successfully (demo). No payment was charged.
        </div>
      )}

      {loading && <LoadingState />}
      {error && <ErrorState message={error} />}
      {!loading && !error && orders.length === 0 && (
        <p style={{ color: "var(--color-muted)" }}>
          No orders yet. <Link to="/products" style={{ color: "var(--color-accent)", fontWeight: 600 }}>Start shopping</Link>
        </p>
      )}
      {!loading && !error && orders.map((order) => (
        <Link to={`/account/orders/${order.id}`} className="order-card" key={order.id} style={{ textDecoration: "none", color: "inherit" }}>
          <div className="order-card__header">
            <div>
              <p className="order-card__number">{order.number}</p>
              <p className="order-card__date">{formatDate(order.createdAt || order.created_at || new Date().toISOString())}</p>
            </div>
            <div style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
              <Badge variant="demo">Demo</Badge>
              <Badge variant="accent">{order.status}</Badge>
            </div>
          </div>
          <div className="order-card__total">
            <span>Total</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
