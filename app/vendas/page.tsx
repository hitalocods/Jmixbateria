'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag,
  Search,
  AlertCircle,
  X,
} from 'lucide-react';
import POSModal from '@/components/POSModal';
import { SessionUser } from '@/lib/auth';
import { Sale } from '@/lib/db';
import { AppShell } from '@/components/ui/AppShell';
import { Card, Skeleton } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { TableContainer, TableHead, TableBody, TableRow, Th, Td } from '@/components/ui/Table';

export default function VendasPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [sales, setSales] = useState<Sale[]>([]);
  const [search, setSearch] = useState('');
  const [filtroForma, setFiltroForma] = useState('TODAS');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [isPOSOpen, setIsPOSOpen] = useState(false);

  const fetchSales = async (force = false) => {
    setErrorMsg('');
    try {
      const res = await fetch('/api/vendas', force ? { cache: 'no-store' } : undefined);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setSales(data);
        else if (Array.isArray(data.sales)) setSales(data.sales);
      } else if (res.status !== 401) {
        setErrorMsg('Não foi possível carregar o histórico de vendas.');
      }
    } catch (err) {
      console.error('Erro ao buscar vendas:', err);
      setErrorMsg('Erro de conexão ao buscar vendas.');
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.push('/login');
          return;
        }
        const data = await res.json();
        const currentUser = data.user || data;
        if (!currentUser || !currentUser.id) {
          router.push('/login');
          return;
        }
        setUser(currentUser);
        await fetchSales(false);
      } catch (err) {
        console.error('Erro ao verificar autenticação:', err);
        setErrorMsg('Erro ao validar sessão.');
      } finally {
        setLoading(false);
      }
    };
    void checkAuth();
  }, [router]);

  const filteredSales = useMemo(() => {
    const safeSales = Array.isArray(sales) ? sales : [];
    const term = search.toLowerCase();
    return safeSales.filter((s) => {
      const matchesSearch =
        (s.codigoVenda && s.codigoVenda.toLowerCase().includes(term)) ||
        (s.usuarioNome && s.usuarioNome.toLowerCase().includes(term)) ||
        (s.clienteNome && s.clienteNome.toLowerCase().includes(term));
      const matchesForma = filtroForma === 'TODAS' || s.formaPagamento === filtroForma;
      return matchesSearch && matchesForma;
    });
  }, [sales, search, filtroForma]);

  return (
    <>
      <AppShell
        title="Histórico de Vendas"
        icon={<ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />}
        user={user}
        onOpenPOS={() => setIsPOSOpen(true)}
      >
        {/* Busca + Filtros em Pills */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:max-w-sm">
            <Input
              placeholder="Buscar por código, cliente ou vendedor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
            {['TODAS', 'PIX', 'CREDITO', 'DEBITO', 'DINHEIRO'].map((forma) => (
              <Pill
                key={forma}
                active={filtroForma === forma}
                onClick={() => setFiltroForma(forma)}
              >
                {forma === 'TODAS' ? 'Todas' : forma}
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

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : filteredSales.length === 0 ? (
          <Card padding="lg" className="text-center space-y-2">
            <p className="text-sm font-medium text-ink">Nenhuma venda encontrada</p>
            <p className="text-xs text-ink-secondary">
              As vendas registradas no PDV aparecerão aqui.
            </p>
          </Card>
        ) : (
          <>
            <TableContainer className="hidden md:block">
              <TableHead>
                <tr>
                  <Th>Código</Th>
                  <Th>Data</Th>
                  <Th>Cliente</Th>
                  <Th>Vendedor</Th>
                  <Th>Pagamento</Th>
                  <Th>Comissão</Th>
                  <Th className="text-right">Total</Th>
                </tr>
              </TableHead>
              <TableBody>
                {filteredSales.map((s) => (
                  <TableRow key={s.id} onClick={() => setSelectedSale(s)}>
                    <Td className="font-medium text-ink tabular-nums">{s.codigoVenda}</Td>
                    <Td className="text-ink-secondary tabular-nums">
                      {new Date(s.dataVenda).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Td>
                    <Td>{s.clienteNome || 'Cliente de Balcão'}</Td>
                    <Td className="text-ink-secondary">{s.usuarioNome}</Td>
                    <Td>
                      <Badge variant="neutral">{s.formaPagamento}</Badge>
                    </Td>
                    <Td className="text-ink-secondary tabular-nums">
                      {s.valorComissao && s.valorComissao > 0
                        ? `R$ ${s.valorComissao.toFixed(2)}`
                        : '—'}
                    </Td>
                    <Td className="text-right font-semibold text-ink-metric tabular-nums">
                      R$ {(s.total || 0).toFixed(2)}
                    </Td>
                  </TableRow>
                ))}
              </TableBody>
            </TableContainer>

            {/* Mobile / Tablet pequeno Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
              {filteredSales.map((s) => (
                <Card
                  key={s.id}
                  padding="sm"
                  onClick={() => setSelectedSale(s)}
                  className="cursor-pointer space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink tabular-nums">
                      {s.codigoVenda}
                    </span>
                    <Badge variant="neutral">{s.formaPagamento}</Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {s.clienteNome || 'Cliente de Balcão'}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {s.usuarioNome} · {new Date(s.dataVenda).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-line">
                    <span className="text-xs text-ink-secondary">
                      {s.itens?.length || 0} item(ns)
                    </span>
                    <span className="text-base font-semibold text-ink-metric tabular-nums">
                      R$ {(s.total || 0).toFixed(2)}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </AppShell>

      {/* Modal de Detalhes da Venda */}
      {selectedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-[20px] border border-line bg-card p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Detalhes da Venda {selectedSale.codigoVenda}
                </h2>
                <p className="text-xs text-ink-secondary">
                  {new Date(selectedSale.dataVenda).toLocaleString('pt-BR')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSale(null)}
                className="flex h-8 w-8 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-subtle hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-ink-secondary">Cliente</p>
                <p className="font-medium text-ink">
                  {selectedSale.clienteNome || 'Cliente de Balcão'}
                </p>
              </div>
              <div>
                <p className="text-ink-secondary">Vendedor</p>
                <p className="font-medium text-ink">{selectedSale.usuarioNome}</p>
              </div>
              <div>
                <p className="text-ink-secondary">Pagamento</p>
                <Badge variant="neutral" className="mt-1">
                  {selectedSale.formaPagamento}
                </Badge>
              </div>
              <div>
                <p className="text-ink-secondary">Comissão</p>
                <p className="font-medium text-ink">
                  {selectedSale.valorComissao && selectedSale.valorComissao > 0
                    ? `R$ ${selectedSale.valorComissao.toFixed(2)} (${selectedSale.tipoComissao || 'Comissão'})`
                    : 'Nenhuma'}
                </p>
              </div>
            </div>

            <div className="border-t border-line pt-3 space-y-2">
              <p className="text-xs font-semibold text-ink">Itens vendidos</p>
              <div className="divide-y divide-line rounded-[12px] border border-line">
                {(selectedSale.itens || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <span className="text-ink">
                      {item.quantidade}x {item.produtoNome}
                    </span>
                    <span className="font-medium text-ink-metric tabular-nums">
                      R$ {(item.subtotal || 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-line pt-3 text-sm">
              <span className="font-medium text-ink-secondary">Total pago</span>
              <span className="text-lg font-semibold text-ink-metric tabular-nums">
                R$ {(selectedSale.total || 0).toFixed(2)}
              </span>
            </div>

            <div className="flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setSelectedSale(null)}>
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}

      <POSModal
        isOpen={isPOSOpen}
        onClose={() => setIsPOSOpen(false)}
        usuario={user}
        onSaleSuccess={() => void fetchSales(true)}
      />
    </>
  );
}
