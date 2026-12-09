import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Product } from "../types/product";
import { readJson, writeJson } from "../lib/storage";
import { useAuth } from "./AuthContext";
import { toProduct } from "../lib/api";

const STORAGE_KEY = "novara.wishlist";

type WishlistContextValue = {
  items: Product[];
  has: (productId: string) => boolean;
  toggle: (product: Product) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<Product[]>(() => readJson<Product[]>(STORAGE_KEY, []));

  useEffect(() => {
    writeJson(STORAGE_KEY, items);
  }, [items]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetch(`${API_BASE}/api/wishlist`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setItems((d.items || []).map((p: any) => toProduct(p)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const has = useCallback((productId: string) => items.some((p) => p.id === productId), [items]);

  const toggle = useCallback((product: Product) => {
    setItems((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      const next = exists ? prev.filter((p) => p.id !== product.id) : [...prev, product];
      if (isAuthenticated) {
        if (exists) {
          fetch(`${API_BASE}/api/wishlist/items/${encodeURIComponent(product.id)}`, {
            method: "DELETE",
            credentials: "include",
          }).catch(() => {});
        } else {
          fetch(`${API_BASE}/api/wishlist/items`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId: product.id }),
          }).catch(() => {});
        }
      }
      return next;
    });
  }, [isAuthenticated]);

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((p) => p.id !== productId));
    if (isAuthenticated) {
      fetch(`${API_BASE}/api/wishlist/items/${encodeURIComponent(productId)}`, {
        method: "DELETE",
        credentials: "include",
      }).catch(() => {});
    }
  }, [isAuthenticated]);

  const clear = useCallback(() => {
    setItems([]);
  }, []);

  return (
    <WishlistContext.Provider value={{ items, has, toggle, remove, clear }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
