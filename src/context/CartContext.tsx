import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Product } from "../types/product";
import type { CartItem } from "../types/cart";
import { readJson, writeJson } from "../lib/storage";
import { useAuth } from "./AuthContext";
import { toProduct } from "../lib/api";

const STORAGE_KEY = "novara.cart";
const SESSION_KEY = "novara.sessionId";

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (product: Product, quantity?: number, variantId?: string) => void;
  removeItem: (productId: string, variantId?: string) => void;
  setQuantity: (productId: string, quantity: number, variantId?: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

function getSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => readJson<CartItem[]>(STORAGE_KEY, []));

  useEffect(() => {
    writeJson(STORAGE_KEY, items);
  }, [items]);

  const refreshFromServer = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/cart`, { credentials: "include" });
      if (!res.ok) return;
      const data: any = await res.json();
      const mapped: CartItem[] = [];
      for (const it of data.items || []) {
        try {
          const pres = await fetch(`${API_BASE}/api/products/${it.productId}`);
          const pdata: any = await pres.json();
          const product = toProduct(pdata.product || pdata);
          mapped.push({ product, quantity: it.quantity, variantId: it.variantId });
        } catch {
          // skip unresolvable
        }
      }
      setItems(mapped);
    } catch {
      // keep local
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const sid = getSessionId();
    fetch(`${API_BASE}/api/cart/merge`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: sid }),
    }).then(() => refreshFromServer()).catch(() => {});
  }, [isAuthenticated, refreshFromServer]);

  const addItem = useCallback((product: Product, quantity = 1, variantId?: string) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id && i.variantId === variantId);
      const next = existing
        ? prev.map((i) => (i.product.id === product.id && i.variantId === variantId ? { ...i, quantity: i.quantity + quantity } : i))
        : [...prev, { product, quantity, variantId }];
      return next;
    });
    if (isAuthenticated) {
      fetch(`${API_BASE}/api/cart/items`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity, variantId }),
      }).catch(() => {});
    } else {
      const sid = getSessionId();
      fetch(`${API_BASE}/api/cart/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity, variantId, sessionId: sid }),
      }).catch(() => {});
    }
  }, [isAuthenticated]);

  const removeItem = useCallback((productId: string, variantId?: string) => {
    setItems((prev) => prev.filter((i) => !(i.product.id === productId && i.variantId === variantId)));
    // server removal by item id is not mapped here; refresh
    if (isAuthenticated) refreshFromServer();
  }, [isAuthenticated, refreshFromServer]);

  const setQuantity = useCallback((productId: string, quantity: number, variantId?: string) => {
    if (quantity <= 0) {
      removeItem(productId, variantId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId && i.variantId === variantId ? { ...i, quantity } : i)),
    );
    if (isAuthenticated) refreshFromServer();
  }, [isAuthenticated, removeItem, refreshFromServer]);

  const clear = useCallback(() => setItems([]), []);

  const count = items.reduce((n, i) => n + i.quantity, 0);
  const subtotal = items.reduce((n, i) => n + i.product.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, count, subtotal, addItem, removeItem, setQuantity, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
