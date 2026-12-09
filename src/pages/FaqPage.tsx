import { useState } from "react";

const FAQS: { q: string; a: string }[] = [
  { q: "Is this a real store?", a: "No. NOVARA is a demo storefront. Products and orders are sample data only." },
  { q: "Do you process payments?", a: "No. Checkout collects details but does not charge a card." },
  { q: "How long does shipping take?", a: "Demo orders are not shipped. Real shipping times will be shown when fulfillment is connected." },
  { q: "Can I return an item?", a: "Demo returns are not processed. See the returns policy for the planned approach." },
  { q: "How do I track my order?", a: "Order tracking is not available in the demo. It will be added with a real fulfillment integration." },
  { q: "Are products in stock?", a: "Stock flags are sample data and may not reflect real inventory." },
];

export function FaqPage() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="container faq-page">
      <div className="page-header">
        <h1 className="page-header__title">Frequently asked questions</h1>
        <p className="page-header__subtitle">Demo answers. Real policies will replace these when the backend is live.</p>
      </div>

      <div style={{ maxWidth: 760, display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
        {FAQS.map((item, i) => (
          <div key={item.q} className="account-card" style={{ padding: "var(--space-4)" }}>
            <button
              type="button"
              onClick={() => setOpen(open === i ? null : i)}
              aria-expanded={open === i}
              style={{ width: "100%", textAlign: "left", fontWeight: 600, background: "none", border: "none", cursor: "pointer", color: "var(--color-ink)" }}
            >
              {item.q}
            </button>
            {open === i && (
              <p style={{ marginTop: "var(--space-3)", color: "var(--color-ink-2)", lineHeight: 1.6 }}>
                {item.a}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
