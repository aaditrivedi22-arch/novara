import { formatPrice } from "../../lib/format";

type Props = {
  price: number;
  compareAtPrice?: number;
  currency?: string;
};

export function PriceTag({ price, compareAtPrice, currency = "USD" }: Props) {
  return (
    <div className="price">
      <span className="price__current">{formatPrice(price, currency)}</span>
      {compareAtPrice && compareAtPrice > price && (
        <span className="price__compare">{formatPrice(compareAtPrice, currency)}</span>
      )}
    </div>
  );
}
