export function PrivacyPage() {
  return (
    <div className="container policy-page">
      <div className="page-header">
        <h1 className="page-header__title">Privacy policy</h1>
        <p className="page-header__subtitle">Demo policy. Real privacy terms will replace this text.</p>
      </div>

      <section style={{ maxWidth: 720, lineHeight: 1.7, color: "var(--color-ink-2)" }}>
        <p>We collect only the information needed to process orders and improve the storefront experience.</p>
        <p>Account data in this demo is stored locally in your browser and is not transmitted.</p>
        <p>When the backend is live, data handling will follow the published privacy policy and applicable law.</p>
        <p>Contact us with privacy questions through the contact page.</p>
      </section>
    </div>
  );
}
