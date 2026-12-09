export function ShippingPage() {
  return (
    <div className="container policy-page">
      <div className="page-header">
        <h1 className="page-header__title">Shipping policy</h1>
        <p className="page-header__subtitle">Demo policy. Real shipping terms will replace this text.</p>
      </div>

      <section style={{ maxWidth: 720, lineHeight: 1.7, color: "var(--color-ink-2)" }}>
        <h2 style={{ color: "var(--color-ink)", fontSize: 20, marginTop: "var(--space-4)" }}>Processing</h2>
        <p>Orders are processed within 1 business day in this demo. Real processing times depend on fulfillment partners.</p>
        <h2 style={{ color: "var(--color-ink)", fontSize: 20, marginTop: "var(--space-4)" }}>Delivery</h2>
        <p>Standard delivery is estimated at 3–7 business days. Express options may be available at checkout.</p>
        <h2 style={{ color: "var(--color-ink)", fontSize: 20, marginTop: "var(--space-4)" }}>Tracking</h2>
        <p>Tracking numbers are provided when an order ships. Tracking is not active in the demo.</p>
        <h2 style={{ color: "var(--color-ink)", fontSize: 20, marginTop: "var(--space-4)" }}>International</h2>
        <p>International shipping availability and duties vary by destination and will be confirmed at checkout.</p>
      </section>
    </div>
  );
}
