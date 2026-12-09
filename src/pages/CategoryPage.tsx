import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { fetchProducts, fetchCategories, toProduct } from "../lib/api";
import { ProductGrid } from "../components/product/ProductGrid";
import { LoadingState } from "../components/ui/LoadingState";
import { ErrorState } from "../components/ui/ErrorState";

export function CategoryPage() {
  const { slug } = useParams();
  const [categoryName, setCategoryName] = useState(slug ?? "");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [products, setProducts] = useState<ReturnType<typeof toProduct>[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories()
      .then((res) => {
        const cat = res.categories.find((c) => c.slug === slug);
        if (cat) {
          setCategoryName(cat.name);
          setCategoryDescription(cat.description);
        }
      })
      .catch(() => {});
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    fetchProducts({ category: slug, limit: 24 })
      .then((res) => {
        if (!active) return;
        setProducts(res.products.map(toProduct));
        setTotal(res.total);
      })
      .catch((e) => {
        if (!active) return;
        setError(e.message || "Failed to load category.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (!slug) {
    return (
      <div className="container">
        <div className="notfound">
          <h1>404</h1>
          <p>Category not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container category-page">
      <div className="page-header">
        <div>
          <h1 className="page-header__title">{categoryName}</h1>
          <p className="page-header__subtitle">
            {categoryDescription} · {total} products
          </p>
        </div>
      </div>
      {loading && <LoadingState />}
      {error && <ErrorState message={error} />}
      {!loading && !error && <ProductGrid products={products} emptyMessage="No products in this category yet." />}
    </div>
  );
}
