'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import type { Product } from '@/lib/db';

const STALE_AFTER_MS = 5 * 60 * 1000; // 5 minutos

interface ProductsContextValue {
  products: Product[];
  criticalProducts: Product[];
  loading: boolean;
  refreshing: boolean;
  lastFetchedAt: number | null;
  refresh: (force?: boolean) => Promise<Product[]>;
}

const ProductsContext = createContext<ProductsContextValue | null>(null);

export function ProductsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null);

  const lastFetchedRef = useRef<number | null>(null);
  const inFlightRef = useRef<Promise<Product[]> | null>(null);

  const refresh = useCallback(async (force = true): Promise<Product[]> => {
    if (!force && inFlightRef.current) {
      return inFlightRef.current;
    }

    const request = (async () => {
      setRefreshing(true);
      try {
        const res = await fetch('/api/produtos', force ? { cache: 'no-store' } : undefined);
        if (res.ok) {
          const data = await res.json();
          const list: Product[] = Array.isArray(data)
            ? data
            : Array.isArray(data?.products)
              ? data.products
              : [];
          setProducts(list);
          const now = Date.now();
          lastFetchedRef.current = now;
          setLastFetchedAt(now);
          return list;
        }
      } catch (err) {
        console.error('Erro ao carregar produtos:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
        inFlightRef.current = null;
      }
      return [];
    })();

    inFlightRef.current = request;
    return request;
  }, []);

  // Carrega uma vez ao montar (fora da tela de login)
  useEffect(() => {
    if (pathname === '/login') {
      setLoading(false);
      return;
    }
    if (lastFetchedRef.current === null) {
      void refresh(false);
    }
  }, [pathname, refresh]);

  // Recarrega ao voltar para a aba apenas se visível E > 5 min desde o último fetch
  useEffect(() => {
    if (pathname === '/login') return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      const last = lastFetchedRef.current;
      if (last === null || Date.now() - last > STALE_AFTER_MS) {
        void refresh(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pathname, refresh]);

  const criticalProducts = useMemo(
    () => products.filter((p) => p.estoque === 1),
    [products]
  );

  const value = useMemo(
    () => ({
      products,
      criticalProducts,
      loading,
      refreshing,
      lastFetchedAt,
      refresh,
    }),
    [products, criticalProducts, loading, refreshing, lastFetchedAt, refresh]
  );

  return (
    <ProductsContext.Provider value={value}>
      {children}
    </ProductsContext.Provider>
  );
}

export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) {
    throw new Error('useProducts deve ser usado dentro de ProductsProvider');
  }
  return ctx;
}
