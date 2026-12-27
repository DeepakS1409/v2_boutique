export interface ProductSizeOption {
  label: string;
  available: boolean;
  stockQuantity?: number;
}

export interface ProductColourOption {
  name: string;
  hex: string;
  available: boolean;
}

export interface ProductVariantOption {
  id?: string;
  size: string;
  colourName: string;
  colourHex: string;
  stockQuantity: number;
  isAvailable: boolean;
}

export interface ProductItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  currency?: string;
  /** Every product has exactly two photographs */
  images: [string, string];
  image: string;
  secondaryImage: string;
  badge?: string;
  material?: string;
  description: string;
  stockQuantity: number;
  inStock: boolean;
  stockLabel: string;
  sizes: ProductSizeOption[];
  colours: ProductColourOption[];
  primaryColour?: string;
  primaryColourHex?: string;
  variants?: ProductVariantOption[];
  tags?: string[];
  createdAt: string;
  featured?: boolean;
  editionCode?: string;
  collectionTag?: string;
  silhouetteNote?: string;
}
