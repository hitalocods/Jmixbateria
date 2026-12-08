'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  RefreshCw,
  Download,
  Printer,
  X,
  ArrowRight,
  AlertTriangle,
  ShoppingBag,
  Battery,
  TrendingUp,
  Wrench,
  Users,
  AlertCircle,
  Package,
} from 'lucide-react';
import POSModal from '@/components/POSModal';
import { useProducts } from '@/components/ProductsContext';
import { Sale } from '@/lib/db';
import { AppShell } from '@/components/ui/AppShell';
import { Card, Skeleton } from '@/components/ui/Card';
import { Kpi } from '@/components/ui/Kpi';
import { Pill } from '@/components/ui/Pill';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TableContainer, TableHead, TableBody, TableRow, Th, Td } from '@/components/ui/Table';

const STALE_AFTER_MS = 5 * 60 * 1000; // 5 minutos

type PeriodoFilter = 'HOJE' | '7DIAS' | 'MES' | 'TODOS';

export default function DashboardPage() {
  const [sessionUser, setSessionUser] = useState<any>(null);
  const {
    products,
    criticalProducts,
    loading: productsLoading,
    refreshing: productsRefreshing,
    refresh: refreshProducts,
  } = useProducts();

  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPOSOpen, setIsPOSOpen] = useState(false);
  const [periodoFilter, setPeriodoFilter] = useState<PeriodoFilter>('TODOS');
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const lastFetchedRef = useRef<number | null>(null);

  const fetchDashboardData = useCallback(
    async (force = false, skipProducts = false) => {
      if (force) setIsRefreshing(true);
      setErrorMsg('');
      try {
        const fetchOpts: RequestInit | undefined = force ? { cache: 'no-store' } : undefined;
        const requests: Promise<any>[] = [
          fetch('/api/auth/me', fetchOpts),
          fetch('/api/vendas', fetchOpts),
        ];
        if (force && !skipProducts) {
          requests.push(refreshProducts(true));
        }

        const [resMe, resSales] = await Promise.all(requests);

        if (resMe.ok) {
          const dataMe = await resMe.json();
          setSessionUser(dataMe.user || dataMe);
        }

        if (resSales.ok) {
          const dataSales = await resSales.json();
          if (Array.isArray(dataSales)) setSales(dataSales);
          else if (Array.isArray(dataSales.sales)) setSales(dataSales.sales);
        } else if (resSales.status !== 401) {
          setErrorMsg('Não foi possível carregar o histórico de vendas.');
        }

        lastFetchedRef.current = Date.now();
      } catch (err) {
        console.error('Erro ao carregar dados do dashboard:', err);
        setErrorMsg('Falha de conexão ao carregar dados do painel.');
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [refreshProducts]
  );

  useEffect(() => {
    void fetchDashboardData(false);

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      const last = lastFetchedRef.current;
      if (last === null || Date.now() - last > STALE_AFTER_MS) {
        void fetchDashboardData(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchDashboardData]);

  const isAdmin = sessionUser?.role === 'ADMIN';
  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);
  const safeSales = useMemo(() => (Array.isArray(sales) ? sales : []), [sales]);

  // Filtragem de Vendas por Período
  const salesFiltradas = useMemo(() => {
    const now = new Date();
    return safeSales.filter((s) => {
      const saleDate = new Date(s.dataVenda);
      if (periodoFilter === 'HOJE') {
        return saleDate.toDateString() === now.toDateString();
      }
      if (periodoFilter === '7DIAS') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(now.getDate() - 7);
        return saleDate >= sevenDaysAgo;
      }
      if (periodoFilter === 'MES') {
        return (
          saleDate.getMonth() === now.getMonth() &&
          saleDate.getFullYear() === now.getFullYear()
        );
      }
      return true;
    });
  }, [safeSales, periodoFilter]);

  // Métricas de Estoque
  const totalBateriasEstoque = useMemo(
    () => safeProducts.reduce((acc, p) => acc + (p.estoque || 0), 0),
    [safeProducts]
  );

  const lowStockProducts = useMemo(
    () => safeProducts.filter((p) => (p.estoque || 0) <= (p.estoqueMinimo || 2)),
    [safeProducts]
  );

  // Métricas Financeiras
  const totalFaturamento = useMemo(
    () => salesFiltradas.reduce((acc, s) => acc + (s.total || 0), 0),
    [salesFiltradas]
  );
  const totalComissoes = useMemo(
    () => salesFiltradas.reduce((acc, s) => acc + (s.valorComissao || 0), 0),
    [salesFiltradas]
  );
  const ticketMedio = salesFiltradas.length > 0 ? totalFaturamento / salesFiltradas.length : 0;

  // Lucro líquido estimado (Admin)
  const lucroTotal = useMemo(() => {
    let total = 0;
    salesFiltradas.forEach((sale) => {
      let custoVenda = 0;
      if (Array.isArray(sale.itens)) {
        sale.itens.forEach((item) => {
          const prod = safeProducts.find((p) => p.id === item.produtoId);
          if (prod) custoVenda += (prod.precoCusto || 0) * item.quantidade;
        });
      }
      total += (sale.total || 0) - custoVenda;
    });
    return total;
  }, [salesFiltradas, safeProducts]);

  // Agrupamento de vendas por dia para o gráfico
  const vendasPorDia = useMemo(() => {
    const map = new Map<string, { label: string; total: number; count: number }>();
    const sorted = [...salesFiltradas].sort(
      (a, b) => new Date(a.dataVenda).getTime() - new Date(b.dataVenda).getTime()
    );
    sorted.forEach((s) => {
      const d = new Date(s.dataVenda);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const prev = map.get(key) || { label, total: 0, count: 0 };
      prev.total += s.total || 0;
      prev.count += 1;
      map.set(key, prev);
    });
    return Array.from(map.values()).slice(-14);
  }, [salesFiltradas]);

  const maxDiaTotal = useMemo(
    () => Math.max(...vendasPorDia.map((d) => d.total), 1),
    [vendasPorDia]
  );

  // Comissões por Funcionário (Admin)
  const resumoComissoes = useMemo(() => {
    const map = new Map<
      string,
      {
        nome: string;
        totalVendas: number;
        totalComissao: number;
        motosCount: number;
        carrosCount: number;
        caminhoesCount: number;
      }
    >();

    salesFiltradas.forEach((s) => {
      const nome = s.usuarioNome || 'Balcão';
      if (!map.has(nome)) {
        map.set(nome, {
          nome,
          totalVendas: 0,
          totalComissao: 0,
          motosCount: 0,
          carrosCount: 0,
          caminhoesCount: 0,
        });
      }
      const info = map.get(nome)!;
      info.totalVendas += 1;
      const val = s.valorComissao || 0;
      if (val > 0) {
        info.totalComissao += val;
        const tipo = (s.tipoComissao || '').toLowerCase();
        if (tipo.includes('moto')) info.motosCount += 1;
        else if (tipo.includes('carro')) info.carrosCount += 1;
        else if (tipo.includes('caminhão') || tipo.includes('caminhao')) info.caminhoesCount += 1;
      }
    });

    return Array.from(map.values());
  }, [salesFiltradas]);

  const handleExportCSV = () => {
    if (salesFiltradas.length === 0) {
      alert('Nenhuma venda para exportar no período selecionado.');
      return;
    }

    const headers = [
      'Codigo Venda',
      'Data Hora',
      'Vendedor',
      'Cliente',
      'Forma Pagamento',
      'Subtotal',
      'Comissao Funcionario',
      'Tipo Comissao',
      'Desconto',
      'Total Pago',
      'Lucro Estimado',
    ];

    const rows = salesFiltradas.map((s) => {
      let custoVenda = 0;
      if (Array.isArray(s.itens)) {
        s.itens.forEach((item) => {
          const prod = safeProducts.find((p) => p.id === item.produtoId);
          if (prod) custoVenda += (prod.precoCusto || 0) * item.quantidade;
        });
      }
      const lucro = (s.total || 0) - custoVenda;

      return [
        s.codigoVenda,
        new Date(s.dataVenda).toLocaleString('pt-BR'),
        `"${s.usuarioNome}"`,
        `"${s.clienteNome || 'Balcao'}"`,
        s.formaPagamento,
        (s.subtotal || 0).toFixed(2),
        (s.valorComissao || 0).toFixed(2),
        `"${s.tipoComissao || 'Nenhuma'}"`,
        (s.desconto || 0).toFixed(2),
        (s.total || 0).toFixed(2),
        lucro.toFixed(2),
      ].join(';');
    });

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `relatorio_vendas_jmix_${periodoFilter.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isLoading = loading || productsLoading;
  const margemPct = totalFaturamento > 0 ? Math.round((lucroTotal / totalFaturamento) * 100) : 0;

  return (
    <>
      <AppShell
        title="Dashboard"
        icon={<LayoutDashboard className="h-[18px] w-[18px]" strokeWidth={1.75} />}
        user={sessionUser}
        onOpenPOS={() => setIsPOSOpen(true)}
        extraActions={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void fetchDashboardData(true)}
            disabled={isRefreshing || productsRefreshing}
            title="Atualizar dados"
            className="h-9 px-2.5 text-xs"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing || productsRefreshing ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
            />
            <span className="hidden sm:inline">Atualizar</span>
          </Button>
        }
      >
        {/* Banner escuro dispensável para aviso de estoque baixo */}
        {!bannerDismissed && (criticalProducts.length > 0 || lowStockProducts.length > 0) && (
          <div className="hero-banner-bg relative overflow-hidden rounded-[20px] px-4 py-4 pr-11 sm:px-7 sm:py-6 sm:pr-7 text-white">
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dispensar aviso"
              className="absolute right-3 top-3 sm:right-4 sm:top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full text-white/75 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:pr-8">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9BE564]">
                  ALERTA DE ESTOQUE
                </p>
                <h2 className="text-base sm:text-xl font-semibold tracking-tight text-white leading-snug">
                  {criticalProducts.length > 0
                    ? `${criticalProducts.length} bateria(s) com apenas 1 unidade restante`
                    : `${lowStockProducts.length} item(ns) abaixo do estoque mínimo`}
                </h2>
                <p className="text-xs sm:text-sm text-white/75">
                  Revise a reposição antes que modelos de alto giro zerem no balcão.
                </p>
              </div>

              <div className="flex items-center shrink-0">
                <Link
                  href="/estoque"
                  className="inline-flex items-center gap-2 rounded-full bg-[#9BE564] px-4 py-2 text-xs font-semibold text-[#0B2B22] hover:bg-[#8BD952] transition-colors"
                >
                  <span>Ver estoque</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Erro */}
        {errorMsg && (
          <div className="flex items-center justify-between gap-3 rounded-[14px] border border-negative/30 bg-negative/10 px-4 py-3 text-xs text-negative">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{errorMsg}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => void fetchDashboardData(true)}>
              Tentar novamente
            </Button>
          </div>
        )}

        {/* Filtros de período (pills em linha rolável no mobile) + ações */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
            {(
              [
                { key: 'HOJE', label: 'Hoje' },
                { key: '7DIAS', label: 'Últimos 7 dias' },
                { key: 'MES', label: 'Este Mês' },
                { key: 'TODOS', label: 'Todo o Período' },
              ] as const
            ).map((item) => (
              <Pill
                key={item.key}
                active={periodoFilter === item.key}
                onClick={() => setPeriodoFilter(item.key)}
              >
                {item.label}
              </Pill>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void fetchDashboardData(true)}
              disabled={isRefreshing || productsRefreshing}
              className="sm:hidden"
              title="Atualizar dados"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing || productsRefreshing ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
              <span>Atualizar</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={handleExportCSV}>
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>CSV</span>
              <span className="hidden sm:inline">Relatório</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Imprimir</span>
            </Button>
          </div>
        </div>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-2">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
            <Skeleton className="h-24 w-full rounded-[20px]" />
            <Skeleton className="h-64 w-full rounded-[20px]" />
          </div>
        ) : (
          <>
            {/* 2 KPIs Hero (divisória horizontal no mobile, vertical no tablet/desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 py-1 sm:py-2">
              <div className="sm:pr-6">
                <Kpi
                  label="Faturamento"
                  value={totalFaturamento}
                  currency
                  delta={salesFiltradas.length > 0 ? 100 : 0}
                  rightAdornment={
                    <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-limebrand-soft text-limebrand-fg dark:text-limebrand">
                      <TrendingUp className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                  }
                />
              </div>

              <div className="border-t border-line pt-4 sm:border-t-0 sm:pt-0 sm:border-l sm:pl-6 md:pl-8">
                {isAdmin ? (
                  <Kpi
                    label="Lucro estimado"
                    value={lucroTotal}
                    currency
                    delta={margemPct}
                    rightAdornment={
                      <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-limebrand-soft text-limebrand-fg dark:text-limebrand">
                        <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
                      </div>
                    }
                  />
                ) : (
                  <Kpi
                    label="Ticket médio"
                    value={ticketMedio}
                    currency
                    rightAdornment={
                      <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-limebrand-soft text-limebrand-fg dark:text-limebrand">
                        <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
                      </div>
                    }
                  />
                )}
              </div>
            </div>

            {/* Faixa de métricas secundárias em 1 único Card */}
            <Card padding="md">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
                <Kpi
                  size="md"
                  label="Vendas"
                  value={salesFiltradas.length}
                  icon={<ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />}
                />
                <Kpi
                  size="md"
                  label="Itens em estoque"
                  value={totalBateriasEstoque}
                  icon={<Battery className="h-3.5 w-3.5" strokeWidth={1.75} />}
                />
                <Kpi
                  size="md"
                  label="Estoque baixo"
                  value={lowStockProducts.length}
                  deltaLabel={lowStockProducts.length > 0 ? 'atenção' : 'ok'}
                  icon={<AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />}
                />
                <Kpi
                  size="md"
                  label="Ticket médio"
                  value={ticketMedio}
                  currency
                  icon={<TrendingUp className="h-3.5 w-3.5" strokeWidth={1.75} />}
                />
                <Kpi
                  size="md"
                  label="Comissões"
                  value={totalComissoes}
                  currency
                  icon={<Wrench className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  className="col-span-2 sm:col-span-1"
                />
              </div>
            </Card>

            {/* Gráfico de vendas por dia */}
            <Card padding="lg">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  <TrendingUp className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
                  <span>Vendas por dia</span>
                </div>
                {vendasPorDia.length > 0 && (
                  <span className="text-xs text-ink-secondary">
                    Últimos {vendasPorDia.length} dia(s) com movimento
                  </span>
                )}
              </div>

              {vendasPorDia.length === 0 ? (
                <div className="flex h-48 items-center justify-center text-sm text-ink-secondary">
                  Sem dados
                </div>
              ) : (
                <div className="flex h-52 items-end gap-2 sm:gap-3 pt-4 overflow-x-auto">
                  {vendasPorDia.map((day) => {
                    const heightPct = Math.max(8, Math.round((day.total / maxDiaTotal) * 100));
                    return (
                      <div
                        key={day.label}
                        className="group flex flex-1 min-w-[44px] flex-col items-center gap-2"
                      >
                        <span className="text-[11px] font-medium text-ink-secondary opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                          R$ {day.total.toFixed(0)}
                        </span>
                        <div className="flex h-36 w-full max-w-[42px] items-end rounded-t-[10px] bg-subtle">
                          <div
                            style={{ height: `${heightPct}%` }}
                            title={`${day.label}: R$ ${day.total.toFixed(2)} (${day.count} venda(s))`}
                            className="w-full rounded-[10px] bg-limebrand transition-all group-hover:bg-limebrand-hover"
                          />
                        </div>
                        <span className="text-[11px] text-ink-secondary tabular-nums">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            {/* Grid inferior: Produtos críticos + Comissões (Admin) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Lista de produtos críticos / estoque baixo */}
              <Card padding="md" className="flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
                    <h3 className="text-sm font-semibold text-ink">Produtos críticos</h3>
                  </div>
                  <Link
                    href="/estoque"
                    className="text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
                  >
                    Gerenciar →
                  </Link>
                </div>

                {lowStockProducts.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center py-10 text-xs text-ink-secondary">
                    Todos os itens estão acima do estoque mínimo.
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {lowStockProducts.slice(0, 6).map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">
                            {p.marca} {p.modelo}
                          </p>
                          <p className="text-xs text-ink-secondary">
                            {p.amperagem}Ah · {p.aplicacao} · Mín. {p.estoqueMinimo} un.
                          </p>
                        </div>
                        <Badge variant={p.estoque <= 0 ? 'danger' : p.estoque === 1 ? 'danger' : 'warning'}>
                          {p.estoque <= 0 ? 'Zerado' : `${p.estoque} un.`}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Comissões por Funcionário (Admin) ou Últimas Vendas */}
              {isAdmin ? (
                <Card padding="md" className="flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
                      <h3 className="text-sm font-semibold text-ink">Comissões por funcionário</h3>
                    </div>
                    <Badge variant="lime">R$ {totalComissoes.toFixed(2)}</Badge>
                  </div>

                  {resumoComissoes.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center py-10 text-xs text-ink-secondary">
                      Nenhuma venda registrada no período.
                    </div>
                  ) : (
                    <div className="divide-y divide-line">
                      {resumoComissoes.map((func) => (
                        <div
                          key={func.nome}
                          className="flex items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{func.nome}</p>
                            <p className="text-xs text-ink-secondary">
                              {func.totalVendas} venda(s)
                              {func.motosCount > 0 ? ` · ${func.motosCount} moto` : ''}
                              {func.carrosCount > 0 ? ` · ${func.carrosCount} carro` : ''}
                              {func.caminhoesCount > 0 ? ` · ${func.caminhoesCount} caminhão` : ''}
                            </p>
                          </div>
                          <span className="font-semibold text-ink-metric tabular-nums">
                            R$ {func.totalComissao.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ) : (
                <Card padding="md" className="flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
                      <h3 className="text-sm font-semibold text-ink">Últimas vendas</h3>
                    </div>
                    <Link
                      href="/vendas"
                      className="text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
                    >
                      Ver todas →
                    </Link>
                  </div>

                  {salesFiltradas.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center py-10 text-xs text-ink-secondary">
                      Nenhuma venda no período.
                    </div>
                  ) : (
                    <div className="divide-y divide-line">
                      {salesFiltradas.slice(0, 6).map((v) => (
                        <div
                          key={v.id}
                          className="flex items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">
                              {v.clienteNome || 'Cliente de Balcão'}
                            </p>
                            <p className="text-xs text-ink-secondary">
                              {v.codigoVenda} · {v.formaPagamento}
                            </p>
                          </div>
                          <span className="font-semibold text-ink-metric tabular-nums">
                            R$ {(v.total || 0).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              )}
            </div>

            {/* Tabela de últimas vendas (Admin) */}
            {isAdmin && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-ink">Últimas vendas</h3>
                  <Link
                    href="/vendas"
                    className="text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
                  >
                    Ver histórico completo →
                  </Link>
                </div>

                {salesFiltradas.length === 0 ? (
                  <Card padding="lg" className="text-center text-sm text-ink-secondary">
                    Nenhuma venda encontrada para o período selecionado.
                  </Card>
                ) : (
                  <TableContainer>
                    <TableHead>
                      <tr>
                        <Th>Código</Th>
                        <Th>Cliente</Th>
                        <Th>Vendedor</Th>
                        <Th>Pagamento</Th>
                        <Th>Comissão</Th>
                        <Th className="text-right">Total</Th>
                      </tr>
                    </TableHead>
                    <TableBody>
                      {salesFiltradas.slice(0, 8).map((venda) => (
                        <TableRow key={venda.id}>
                          <Td className="font-medium text-ink tabular-nums">
                            {venda.codigoVenda}
                          </Td>
                          <Td>{venda.clienteNome || 'Cliente de Balcão'}</Td>
                          <Td className="text-ink-secondary">{venda.usuarioNome}</Td>
                          <Td>
                            <Badge variant="neutral">{venda.formaPagamento}</Badge>
                          </Td>
                          <Td className="text-ink-secondary tabular-nums">
                            {venda.valorComissao && venda.valorComissao > 0
                              ? `R$ ${venda.valorComissao.toFixed(2)}`
                              : '—'}
                          </Td>
                          <Td className="text-right font-semibold text-ink-metric tabular-nums">
                            R$ {(venda.total || 0).toFixed(2)}
                          </Td>
                        </TableRow>
                      ))}
                    </TableBody>
                  </TableContainer>
                )}
              </div>
            )}
          </>
        )}
      </AppShell>

      <POSModal
        isOpen={isPOSOpen}
        onClose={() => setIsPOSOpen(false)}
        usuario={sessionUser}
        onSaleSuccess={() => void fetchDashboardData(true, true)}
      />
    </>
  );
}
