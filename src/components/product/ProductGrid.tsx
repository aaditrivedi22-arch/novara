import type { Product } from "../../types/product";
import { ProductCard } from "./ProductCard";
import { LoadingState } from "../ui/LoadingState";
import { ErrorState } from "../ui/ErrorState";

type Props = {
  products: Product[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
};

export function ProductGrid({ products, loading = false, error, emptyMessage = "No products found." }: Props) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  if (products.length === 0) {
    return <p className="empty-state">{emptyMessage}</p>;
  }
  return (
    <div className="product-grid">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
