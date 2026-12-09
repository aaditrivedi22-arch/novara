export type ProductImage = {
  src: string;
  alt: string;
};

export type ProductVariant = {
  id: string;
  name: string;
  value: string;
  inStock: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  categorySlug: string;
  price: number;
  compareAtPrice?: number;
  currency: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  isNew?: boolean;
  isBestSeller?: boolean;
  isSale?: boolean;
  isDemo?: boolean;
  shortDescription: string;
  description: string;
  features: string[];
  images: ProductImage[];
  variants?: ProductVariant[];
  tags: string[];
};
