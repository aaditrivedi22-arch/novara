import type { Product } from "./product";

export type CartItem = {
  product: Product;
  quantity: number;
  variantId?: string;
};

export type CartState = {
  items: CartItem[];
};
