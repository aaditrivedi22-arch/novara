import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { formatPrice, formatDate } from "../lib/format";
import { Badge } from "../components/ui/Badge";
import { LoadingState } from "../components/ui/LoadingState";
import { ErrorState } from "../components/ui/ErrorState";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    fetch(`${API_BASE}/api/orders/${encodeURIComponent(id)}`, { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load order");
        return r.json();
      })
      .then((d) => {
        if (!active) return;
        setOrder(d.order);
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
  }, [id]);

  if (loading) return <div className="container"><LoadingState label="Loading order…" /></div>;
  if (error || !order) return <div className="container"><ErrorState message={error || "Order not found"} /></div>;

  return (
    <div className="container orders-page">
      <div className="page-header">
        <h1 className="page-header__title">Order {order.number}</h1>
        <p className="page-header__subtitle">{formatDate(order.created_at || order.createdAt)}</p>
      </div>

      <div className="order-card">
        <div className="order-card__header">
          <div>
            <p className="order-card__number">{order.number}</p>
            <p className="order-card__date">{order.status}</p>
          </div>
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            <Badge variant="demo">Demo</Badge>
            <Badge variant="accent">{order.status}</Badge>
          </div>
        </div>

        <div className="cart-list" style={{ marginTop: "var(--space-4)" }}>
          {(order.items || []).map((item: any) => (
            <div className="cart-item" key={item.id}>
              <div className="cart-item__info">
                <p className="cart-item__name">{item.name}</p>
                <p className="cart-item__price">{formatPrice(item.price)} × {item.quantity}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="order-card__total">
          <span>Total</span>
          <span>{formatPrice(order.total)}</span>
        </div>
      </div>

      <div style={{ marginTop: "var(--space-4)" }}>
        <Link to="/account/orders" className="btn btn--secondary">Back to orders</Link>
      </div>
    </div>
  );
}
