import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";
import { ProductGrid } from "../components/product/ProductGrid";
import { useCart } from "../context/CartContext";

export function WishlistPage() {
  const { items, clear } = useWishlist();
  const { addItem } = useCart();

  return (
    <div className="container wishlist-page">
      <div className="page-header">
        <div className="page-header__row">
          <div>
            <h1 className="page-header__title">Wishlist</h1>
            <p className="page-header__subtitle">{items.length} saved item{items.length === 1 ? "" : "s"}</p>
          </div>
          {items.length > 0 && (
            <button className="btn btn--secondary" onClick={clear}>Clear wishlist</button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <p style={{ color: "var(--color-muted)" }}>
          Nothing saved yet. <Link to="/products" style={{ color: "var(--color-accent)", fontWeight: 600 }}>Browse products</Link>
        </p>
      ) : (
        <>
          <ProductGrid products={items} />
          <div style={{ marginTop: "var(--space-6)" }}>
            <button
              className="btn btn--primary"
              onClick={() => items.forEach((p) => addItem(p, 1, p.variants?.[0]?.id))}
            >
              Add all to cart
            </button>
          </div>
        </>
      )}
    </div>
  );
}
