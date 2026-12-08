'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Battery,
  Search,
  Plus,
  Edit,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import ProductModal from '@/components/ProductModal';
import POSModal from '@/components/POSModal';
import { useProducts } from '@/components/ProductsContext';
import { Product } from '@/lib/db';
import { AppShell } from '@/components/ui/AppShell';
import { Card, Skeleton } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { TableContainer, TableHead, TableBody, TableRow, Th, Td } from '@/components/ui/Table';

export default function EstoquePage() {
  const [sessionUser, setSessionUser] = useState<any>(null);
  const { products: allProducts, loading: productsLoading, refresh: refreshProducts } = useProducts();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [brandFilter, setBrandFilter] = useState('TODAS');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | 'OK' | 'BAIXO' | 'ZERADO'>('TODOS');

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [isPOSOpen, setIsPOSOpen] = useState(false);

  useEffect(() => {
    const loadSession = async () => {
      try {
        const resMe = await fetch('/api/auth/me');
        if (resMe.ok) {
          const dataMe = await resMe.json();
          setSessionUser(dataMe.user || dataMe);
        }
      } catch (err) {
        console.error('Erro ao carregar sessão:', err);
        setErrorMsg('Não foi possível validar sua sessão.');
      } finally {
        setLoading(false);
      }
    };
    void loadSession();
  }, []);

  const safeProducts = useMemo(
    () => (Array.isArray(allProducts) ? allProducts.filter((p) => p.tipo === 'NOVA') : []),
    [allProducts]
  );

  const isAdmin = sessionUser?.role === 'ADMIN';

  const marcasDisponiveis = useMemo(
    () =>
      [
        'TODAS',
        ...Array.from(
          new Set(safeProducts.map((p) => (p.marca ? p.marca.toUpperCase() : '')))
        ),
      ].filter(Boolean),
    [safeProducts]
  );

  const filteredProducts = useMemo(() => {
    return safeProducts.filter((p) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        (p.marca && p.marca.toLowerCase().includes(term)) ||
        (p.modelo && p.modelo.toLowerCase().includes(term)) ||
        (p.amperagem && p.amperagem.toString().includes(term)) ||
        (p.codigoSKU && p.codigoSKU.toLowerCase().includes(term));

      const matchesBrand =
        brandFilter === 'TODAS' || (p.marca && p.marca.toUpperCase() === brandFilter);

      const matchesStatus =
        statusFilter === 'TODOS' ||
        (statusFilter === 'ZERADO' && p.estoque <= 0) ||
        (statusFilter === 'BAIXO' && p.estoque > 0 && p.estoque <= p.estoqueMinimo) ||
        (statusFilter === 'OK' && p.estoque > p.estoqueMinimo);

      return matchesSearch && matchesBrand && matchesStatus;
    });
  }, [safeProducts, searchTerm, brandFilter, statusFilter]);

  const handleDeleteProduct = async (id: string, modelo: string) => {
    if (!confirm(`Tem certeza que deseja excluir a bateria ${modelo}?`)) return;
    setErrorMsg('');
    try {
      const res = await fetch(`/api/produtos/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erro ao excluir bateria.');
      }
      await refreshProducts(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao excluir bateria.');
    }
  };

  const getStockBadge = (p: Product) => {
    if (p.estoque <= 0) return <Badge variant="danger">Zerado</Badge>;
    if (p.estoque <= p.estoqueMinimo) return <Badge variant="warning">Baixo ({p.estoque})</Badge>;
    return <Badge variant="success">Em estoque ({p.estoque})</Badge>;
  };

  const isLoading = loading || productsLoading;

  return (
    <>
      <AppShell
        title="Estoque de Baterias Novas"
        icon={<Battery className="h-[18px] w-[18px]" strokeWidth={1.75} />}
        user={sessionUser}
        onOpenPOS={() => setIsPOSOpen(true)}
      >
        {/* Header: Busca + Botão Primário Lima */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:max-w-sm">
            <Input
              placeholder="Buscar marca, modelo, amperagem ou SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
            />
          </div>

          <Button
            variant="primary"
            onClick={() => {
              setProductToEdit(null);
              setIsProductModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            <span>Nova bateria</span>
          </Button>
        </div>

        {/* Filtros em Pills (Status + Marcas) */}
        <div className="space-y-2.5">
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

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
            {marcasDisponiveis.map((marca) => (
              <Pill
                key={marca}
                active={brandFilter === marca}
                onClick={() => setBrandFilter(marca)}
              >
                {marca === 'TODAS' ? 'Todas as marcas' : marca}
              </Pill>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-[14px] border border-negative/30 bg-negative/10 px-4 py-3 text-xs text-negative">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <Card padding="lg" className="text-center space-y-2">
            <p className="text-sm font-medium text-ink">Nenhuma bateria encontrada</p>
            <p className="text-xs text-ink-secondary">
              Ajuste os filtros ou cadastre uma nova bateria no estoque.
            </p>
          </Card>
        ) : (
          <>
            {/* Tabela limpa desktop */}
            <TableContainer className="hidden md:block">
              <TableHead>
                <tr>
                  <Th>Produto</Th>
                  <Th>Especificação</Th>
                  <Th>Aplicação</Th>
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
                        {prod.codigoSKU && (
                          <p className="text-xs text-ink-secondary">SKU {prod.codigoSKU}</p>
                        )}
                      </div>
                    </Td>
                    <Td className="text-ink-secondary">
                      {prod.amperagem}Ah · {prod.voltagem} · {prod.tecnologia}
                    </Td>
                    <Td>
                      <Badge variant="neutral">{prod.aplicacao}</Badge>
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
                            setProductToEdit(prod);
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
                            onClick={() => void handleDeleteProduct(prod.id, prod.modelo)}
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
                        {prod.amperagem}Ah · {prod.voltagem} · {prod.aplicacao}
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
                          setProductToEdit(prod);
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
                          onClick={() => void handleDeleteProduct(prod.id, prod.modelo)}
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
        productToEdit={productToEdit}
        defaultTipo="NOVA"
        onSaved={() => void refreshProducts(true)}
      />

      <POSModal
        isOpen={isPOSOpen}
        onClose={() => setIsPOSOpen(false)}
        usuario={sessionUser}
      />
    </>
  );
}
