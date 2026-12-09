import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

import { formatPrice } from "../lib/format";
import { Input } from "../components/ui/Input";
import { Button } from "../components/ui/Button";


export function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState(user?.email ?? "");
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [postal, setPostal] = useState("");
  const [country, setCountry] = useState("United States");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const shipping = items.length ? 8 : 0;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }
    if (!email || !firstName || !lastName || !line1 || !city || !region || !postal || !cardName || !cardNumber || !expiry || !cvc) {
      setError("Please fill in all required fields.");
      return;
    }
    setSubmitting(true);
    const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";
    const address = { line1, line2: line2 || undefined, city, region, postalCode: postal, country };
    try {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          email,
          items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity, variantId: i.variantId })),
          shippingAddress: address,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError((body as any)?.error || "Checkout failed.");
        setSubmitting(false);
        return;
      }
      const orderId = (body as any).order?.id;
      if (orderId) {
        await fetch(`${API_BASE}/api/orders/${encodeURIComponent(orderId)}/payment/initiate`, {
          method: "POST",
          credentials: "include",
        }).catch(() => {});
      }
      clear();
      setSubmitting(false);
      navigate("/account/orders", { state: { placed: (body as any).order?.number } });
    } catch {
      setError("Checkout failed.");
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container checkout-page">
        <div className="page-header"><h1 className="page-header__title">Checkout</h1></div>
        <p style={{ color: "var(--color-muted)" }}>Your cart is empty.</p>
        <Link to="/products" className="btn btn--primary" style={{ marginTop: "var(--space-4)" }}>Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="container checkout-page">
      <div className="page-header">
        <h1 className="page-header__title">Checkout</h1>
      </div>
      <div className="checkout-demo-banner">
        Demo checkout: no real payment is charged and no order is fulfilled. This stores a local demo order record.
      </div>
      {error && <div className="auth-error" style={{ marginBottom: "var(--space-4)" }}>{error}</div>}

      <form onSubmit={submit}>
        <div className="checkout-page__grid">
          <div>
            <div className="checkout-section">
              <h2>Contact</h2>
              <div className="checkout-section__form">
                <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <div className="checkout-row">
                  <Input label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                  <Input label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                </div>
              </div>
            </div>

            <div className="checkout-section">
              <h2>Shipping address</h2>
              <div className="checkout-section__form">
                <Input label="Address line 1" value={line1} onChange={(e) => setLine1(e.target.value)} required />
                <Input label="Address line 2 (optional)" value={line2} onChange={(e) => setLine2(e.target.value)} />
                <div className="checkout-row">
                  <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} required />
                  <Input label="State / Region" value={region} onChange={(e) => setRegion(e.target.value)} required />
                </div>
                <div className="checkout-row">
                  <Input label="Postal code" value={postal} onChange={(e) => setPostal(e.target.value)} required />
                  <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} required />
                </div>
              </div>
            </div>

            <div className="checkout-section">
              <h2>Payment</h2>
              <p className="checkout-note">
                Payment details are collected for demo purposes only and are not processed or stored securely. Do not enter real card data.
              </p>
              <div className="checkout-section__form">
                <Input label="Name on card" value={cardName} onChange={(e) => setCardName(e.target.value)} required />
                <Input label="Card number" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} required inputMode="numeric" />
                <div className="checkout-row">
                  <Input label="Expiry (MM/YY)" value={expiry} onChange={(e) => setExpiry(e.target.value)} required />
                  <Input label="CVC" value={cvc} onChange={(e) => setCvc(e.target.value)} required inputMode="numeric" />
                </div>
              </div>
            </div>
          </div>

          <aside className="cart-summary">
            <h2>Order summary</h2>
            {items.map((item) => (
              <div className="cart-summary__row" key={`${item.product.id}-${item.variantId ?? "default"}`}>
                <span>{item.product.name} × {item.quantity}</span>
                <span>{formatPrice(item.product.price * item.quantity, item.product.currency)}</span>
              </div>
            ))}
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
            <Button type="submit" fullWidth disabled={submitting} style={{ marginTop: "var(--space-4)" }}>
              {submitting ? "Placing order…" : `Place order · ${formatPrice(total)}`}
            </Button>
          </aside>
        </div>
      </form>
    </div>
  );
}
