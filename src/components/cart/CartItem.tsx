import { Link } from "react-router-dom";
import type { CartItem as CartItemType } from "../../types/cart";
import { formatPrice } from "../../lib/format";
import { useCart } from "../../context/CartContext";

type Props = { item: CartItemType };

export function CartItemRow({ item }: Props) {
  const { setQuantity, removeItem } = useCart();
  const variant = item.product.variants?.find((v) => v.id === item.variantId);

  return (
    <div className="cart-item">
      <img
        src={item.product.images[0]?.src}
        alt={item.product.images[0]?.alt ?? item.product.name}
        className="cart-item__img"
        loading="lazy"
      />
      <div className="cart-item__info">
        <Link to={`/products/${item.product.slug}`} className="cart-item__name">
          {item.product.name}
        </Link>
        {variant && <p className="cart-item__variant">{variant.name}: {variant.value}</p>}
        <p className="cart-item__price">{formatPrice(item.product.price, item.product.currency)}</p>
        <div className="cart-item__qty">
          <button
            aria-label="Decrease quantity"
            onClick={() => setQuantity(item.product.id, item.quantity - 1, item.variantId)}
          >
            −
          </button>
          <span>{item.quantity}</span>
          <button
            aria-label="Increase quantity"
            onClick={() => setQuantity(item.product.id, item.quantity + 1, item.variantId)}
          >
            +
          </button>
        </div>
      </div>
      <div className="cart-item__right">
        <p className="cart-item__line">{formatPrice(item.product.price * item.quantity, item.product.currency)}</p>
        <button className="cart-item__remove" onClick={() => removeItem(item.product.id, item.variantId)} aria-label="Remove item">
          Remove
        </button>
      </div>
    </div>
  );
}
