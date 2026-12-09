export function ReturnsPage() {
  return (
    <div className="container policy-page">
      <div className="page-header">
        <h1 className="page-header__title">Returns &amp; exchanges</h1>
        <p className="page-header__subtitle">Demo policy. Real return terms will replace this text.</p>
      </div>

      <section style={{ maxWidth: 720, lineHeight: 1.7, color: "var(--color-ink-2)" }}>
        <h2 style={{ color: "var(--color-ink)", fontSize: 20, marginTop: "var(--space-4)" }}>Eligibility</h2>
        <p>Items may be returned within 30 days of delivery in original condition and packaging.</p>
        <h2 style={{ color: "var(--color-ink)", fontSize: 20, marginTop: "var(--space-4)" }}>Process</h2>
        <p>Contact support to start a return. A prepaid label is provided for eligible items.</p>
        <h2 style={{ color: "var(--color-ink)", fontSize: 20, marginTop: "var(--space-4)" }}>Refunds</h2>
        <p>Refunds are issued to the original payment method after inspection.</p>
        <h2 style={{ color: "var(--color-ink)", fontSize: 20, marginTop: "var(--space-4)" }}>Non-returnable</h2>
        <p>Final sale items and worn or altered goods cannot be returned.</p>
      </section>
    </div>
  );
}
