import { Link } from "react-router-dom";
import type { Product } from "../../types/product";
import { PriceTag } from "./PriceTag";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";

type Props = {
  product: Product;
};

export function ProductCard({ product }: Props) {
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const wished = has(product.id);

  return (
    <article className="product-card">
      <Link to={`/products/${product.slug}`} className="product-card__media">
        <img
          src={product.images[0]?.src}
          alt={product.images[0]?.alt ?? product.name}
          loading="lazy"
          width="900"
          height="1100"
        />
        <div className="product-card__badges">
          {product.isNew && <span className="product-card__badge product-card__badge--new">New</span>}
          {product.isSale && <span className="product-card__badge product-card__badge--sale">Sale</span>}
          {product.isBestSeller && <span className="product-card__badge product-card__badge--best">Best seller</span>}
        </div>
        <button
          className={`product-card__wish ${wished ? "is-active" : ""}`}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          onClick={(e) => {
            e.preventDefault();
            toggle(product);
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={wished ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </Link>
      <div className="product-card__body">
        <p className="product-card__category">{product.category}</p>
        <Link to={`/products/${product.slug}`} className="product-card__name">
          {product.name}
        </Link>
        <div className="product-card__row">
          <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} currency={product.currency} />
          <div className="product-card__rating" aria-label={`Rated ${product.rating} out of 5`}>
            <span aria-hidden="true">★</span> {product.rating.toFixed(1)}
          </div>
        </div>
        <button
          className="product-card__quickadd"
          onClick={() => addItem(product, 1, product.variants?.[0]?.id)}
          disabled={!product.inStock}
        >
          {product.inStock ? "Quick add" : "Out of stock"}
        </button>
      </div>
    </article>
  );
}
