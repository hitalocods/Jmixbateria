'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Zap,
  Plus,
  Search,
  Edit,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import ProductModal from '@/components/ProductModal';
import POSModal from '@/components/POSModal';
import { useProducts } from '@/components/ProductsContext';
import { SessionUser } from '@/lib/auth';
import { Product } from '@/lib/db';
import { AppShell } from '@/components/ui/AppShell';
import { Card, Skeleton } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { TableContainer, TableHead, TableBody, TableRow, Th, Td } from '@/components/ui/Table';

export default function SemiNovasPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const { products: allProducts, loading: productsLoading, refresh: refreshProducts } = useProducts();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'OK' | 'BAIXO' | 'ZERADO'>('TODOS');

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isPOSOpen, setIsPOSOpen] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        const currentUser = data.user || (data.id ? data : null);
        if (!currentUser) {
          router.push('/login');
          return;
        }
        setUser(currentUser);
      } catch (err) {
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };
    void checkAuth();
  }, [router]);

  const products = useMemo(
    () => (Array.isArray(allProducts) ? allProducts.filter((p) => p.tipo === 'SEMI_NOVA') : []),
    [allProducts]
  );

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        p.marca.toLowerCase().includes(term) ||
        p.modelo.toLowerCase().includes(term) ||
        p.amperagem.toString().includes(term);

      const matchesStatus =
        statusFilter === 'TODOS' ||
        (statusFilter === 'ZERADO' && p.estoque <= 0) ||
        (statusFilter === 'BAIXO' && p.estoque > 0 && p.estoque <= p.estoqueMinimo) ||
        (statusFilter === 'OK' && p.estoque > p.estoqueMinimo);

      return matchesSearch && matchesStatus;
    });
  }, [products, search, statusFilter]);

  const handleDelete = async (id: string, marca: string) => {
    if (!confirm(`Excluir bateria semi-nova ${marca}?`)) return;
    setErrorMsg('');
    try {
      const res = await fetch(`/api/produtos/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erro ao excluir bateria semi-nova.');
      }
      await refreshProducts(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha ao excluir.');
    }
  };

  const getStockBadge = (p: Product) => {
    if (p.estoque <= 0) return <Badge variant="danger">Zerado</Badge>;
    if (p.estoque <= p.estoqueMinimo) return <Badge variant="warning">Baixo ({p.estoque})</Badge>;
    return <Badge variant="success">Em estoque ({p.estoque})</Badge>;
  };

  const isLoading = loading || productsLoading;
  const isAdmin = user?.role === 'ADMIN';

  return (
    <>
      <AppShell
        title="Baterias Semi-novas"
        icon={<Zap className="h-[18px] w-[18px]" strokeWidth={1.75} />}
        user={user}
        onOpenPOS={() => setIsPOSOpen(true)}
      >
        {/* Header: Busca + Botão Primário Lima */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:max-w-sm">
            <Input
              placeholder="Buscar marca, modelo ou amperagem..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
            />
          </div>

          <Button
            variant="primary"
            onClick={() => {
              setEditingProduct(null);
              setIsProductModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            <span>Nova semi-nova</span>
          </Button>
        </div>

        {/* Filtros em Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
          {(
            [
              { key: 'TODOS', label: 'Todos' },
              { key: 'OK', label: 'Em estoque' },
              { key: 'BAIXO', label: 'Estoque baixo' },
              { key: 'ZERADO', label: 'Zerado' },
            ] as const
          ).map((st) => (
            <Pill
              key={st.key}
              active={statusFilter === st.key}
              onClick={() => setStatusFilter(st.key)}
            >
              {st.label}
            </Pill>
          ))}
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-[14px] border border-negative/30 bg-negative/10 px-4 py-3 text-xs text-negative">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMsg}</span>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <Card padding="lg" className="text-center space-y-2">
            <p className="text-sm font-medium text-ink">Nenhuma bateria semi-nova encontrada</p>
            <p className="text-xs text-ink-secondary">
              Cadastre baterias recondicionadas ou ajuste os filtros acima.
            </p>
          </Card>
        ) : (
          <>
            <TableContainer className="hidden md:block">
              <TableHead>
                <tr>
                  <Th>Produto</Th>
                  <Th>Especificação</Th>
                  <Th>Saúde</Th>
                  <Th>Garantia</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Preço venda</Th>
                  <Th className="text-right">Ações</Th>
                </tr>
              </TableHead>
              <TableBody>
                {filteredProducts.map((prod) => (
                  <TableRow key={prod.id}>
                    <Td>
                      <div>
                        <p className="font-medium text-ink">
                          {prod.marca} {prod.modelo}
                        </p>
                        {prod.descricao && (
                          <p className="text-xs text-ink-secondary line-clamp-1 max-w-xs">
                            {prod.descricao}
                          </p>
                        )}
                      </div>
                    </Td>
                    <Td className="text-ink-secondary">
                      {prod.amperagem}Ah · {prod.voltagem} · CCA {prod.cca}
                    </Td>
                    <Td>
                      <Badge variant={prod.saudePct >= 80 ? 'lime' : 'warning'}>
                        {prod.saudePct}% saúde
                      </Badge>
                    </Td>
                    <Td className="text-ink-secondary">{prod.garantiaMeses} meses</Td>
                    <Td>{getStockBadge(prod)}</Td>
                    <Td className="text-right font-semibold text-ink-metric tabular-nums">
                      R$ {(prod.precoVenda || 0).toFixed(2)}
                    </Td>
                    <Td className="text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingProduct(prod);
                            setIsProductModalOpen(true);
                          }}
                          title="Editar"
                        >
                          <Edit className="h-4 w-4" strokeWidth={1.75} />
                        </Button>
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleDelete(prod.id, prod.marca)}
                            title="Excluir"
                            className="hover:text-negative"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                          </Button>
                        )}
                      </div>
                    </Td>
                  </TableRow>
                ))}
              </TableBody>
            </TableContainer>

            {/* Cards mobile / tablet pequeno */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
              {filteredProducts.map((prod) => (
                <Card key={prod.id} padding="sm" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {prod.marca} {prod.modelo}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {prod.amperagem}Ah · {prod.saudePct}% saúde · {prod.garantiaMeses}m garantia
                      </p>
                    </div>
                    {getStockBadge(prod)}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-line">
                    <span className="text-base font-semibold text-ink-metric tabular-nums">
                      R$ {(prod.precoVenda || 0).toFixed(2)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditingProduct(prod);
                          setIsProductModalOpen(true);
                        }}
                      >
                        <Edit className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Editar</span>
                      </Button>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleDelete(prod.id, prod.marca)}
                          className="text-negative"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </AppShell>

      <ProductModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        productToEdit={editingProduct}
        defaultTipo="SEMI_NOVA"
        onSaved={() => void refreshProducts(true)}
      />

      <POSModal
        isOpen={isPOSOpen}
        onClose={() => setIsPOSOpen(false)}
        user={user}
      />
    </>
  );
}
