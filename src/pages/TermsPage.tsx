export function TermsPage() {
  return (
    <div className="container policy-page">
      <div className="page-header">
        <h1 className="page-header__title">Terms of service</h1>
        <p className="page-header__subtitle">Demo terms. Real terms will replace this text.</p>
      </div>

      <section style={{ maxWidth: 720, lineHeight: 1.7, color: "var(--color-ink-2)" }}>
        <p>By using this demo storefront, you acknowledge that it is for demonstration purposes only.</p>
        <p>No purchases, payments, or deliveries occur. Product information is sample data.</p>
        <p>When the real store launches, updated terms will govern all transactions.</p>
      </section>
    </div>
  );
}
