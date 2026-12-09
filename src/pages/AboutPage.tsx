import { Link } from "react-router-dom";

export function AboutPage() {
  return (
    <div className="container about-page">
      <div className="page-header">
        <h1 className="page-header__title">About NOVARA</h1>
        <p className="page-header__subtitle">
          Considered objects for everyday life. Single-brand store.
        </p>
      </div>

      <section style={{ maxWidth: 720, lineHeight: 1.7, color: "var(--color-ink-2)" }}>
        <p>
          NOVARA is a single-brand storefront built around calm, durable design.
          We focus on clothing, footwear, accessories and home objects that age well and stay useful.
        </p>
        <p>
          This is a demo storefront. Products, prices, images and policies are sample data.
          No real payments or fulfillment take place.
        </p>
        <p>
          <Link to="/products" className="btn btn--primary" style={{ marginTop: "var(--space-4)" }}>
            Shop the collection
          </Link>
        </p>
      </section>
    </div>
  );
}
