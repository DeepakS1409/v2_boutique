import { useCallback, useEffect, useState } from 'react';
import { ALL_PRODUCTS } from '@/data/products';
import {
  fetchStorefrontProducts,
  isProductAvailableForCustomer,
  type DataSource,
} from '@/services/productService';
import type { ProductItem } from '@/types/product';

let cachedProducts: ProductItem[] | null = null;
let cachedSource: DataSource = 'local';

export function invalidateProductsCache(): void {
  cachedProducts = null;
}

export function useProducts() {
  const [products, setProducts] = useState<ProductItem[]>(
    () => cachedProducts ?? ALL_PRODUCTS.filter(isProductAvailableForCustomer)
  );
  const [source, setSource] = useState<DataSource>(cachedSource);
  const [loading, setLoading] = useState<boolean>(cachedProducts === null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (force = false) => {
    if (cachedProducts && !force) {
      setProducts(cachedProducts);
      setSource(cachedSource);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await fetchStorefrontProducts();
      cachedProducts = result.products;
      cachedSource = result.source;
      setProducts(result.products);
      setSource(result.source);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'We could not load outfits right now. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  return {
    products,
    source,
    loading,
    error,
    reload: () => load(true),
  };
}
