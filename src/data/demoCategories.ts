// DEMO DATA — for demonstration only.
export type DemoCategory = {
  slug: string;
  name: string;
  description: string;
  imageSeed: string;
};

export const DEMO_CATEGORIES: DemoCategory[] = [
  { slug: "clothing", name: "Clothing", description: "Essentials, tailoring and outerwear.", imageSeed: "cat-clothing" },
  { slug: "footwear", name: "Footwear", description: "Sneakers and refined shoes.", imageSeed: "cat-footwear" },
  { slug: "accessories", name: "Accessories", description: "Bags, watches and small goods.", imageSeed: "cat-accessories" },
  { slug: "home-living", name: "Home & Living", description: "Objects for a considered home.", imageSeed: "cat-home" },
];
