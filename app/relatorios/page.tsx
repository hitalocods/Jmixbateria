'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { BarChart3, Users, History, AlertCircle } from 'lucide-react';
import POSModal from '@/components/POSModal';
import { SessionUser } from '@/lib/auth';
import { Sale, AuditLog } from '@/lib/db';
import { AppShell } from '@/components/ui/AppShell';
import { Card, Skeleton } from '@/components/ui/Card';
import { Kpi } from '@/components/ui/Kpi';
import { Badge } from '@/components/ui/Badge';
import { TableContainer, TableHead, TableBody, TableRow, Th, Td } from '@/components/ui/Table';

export default function RelatoriosPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [sales, setSales] = useState<Sale[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isPOSOpen, setIsPOSOpen] = useState(false);

  const loadReports = async (force = false) => {
    setErrorMsg('');
    try {
      const resSales = await fetch('/api/vendas', force ? { cache: 'no-store' } : undefined);
      if (resSales.ok) {
        const dataSales = await resSales.json();
        setSales(Array.isArray(dataSales) ? dataSales : dataSales.sales || []);
      } else {
        setErrorMsg('Não foi possível carregar os dados de vendas.');
      }

      setLogs([
        {
          id: 'log-101',
          usuarioId: 'usr-admin-1',
          usuarioNome: 'Gerente JMix',
          acao: 'CONSULTA_RELATORIO',
          detalhes: 'Acesso ao painel gerencial de relatórios.',
          dataHora: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      console.error(err);
      setErrorMsg('Erro de conexão ao carregar relatórios.');
    }
  };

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
        if (currentUser.role !== 'ADMIN') {
          alert('Acesso restrito a administradores.');
          router.push('/');
          return;
        }
        setUser(currentUser);
        await loadReports(false);
      } catch (err) {
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };
    void checkAuth();
  }, [router]);

  const faturamentoTotal = useMemo(
    () => sales.reduce((a, c) => a + (c.total || 0), 0),
    [sales]
  );
  const totalTrocas = useMemo(
    () => sales.reduce((a, c) => a + (c.valorTrocaSucata || 0), 0),
    [sales]
  );

  const rankingFuncionarios = useMemo(() => {
    const map: Record<string, { nome: string; total: number; qtd: number }> = {};
    sales.forEach((s) => {
      if (!map[s.usuarioId]) {
        map[s.usuarioId] = { nome: s.usuarioNome, total: 0, qtd: 0 };
      }
      map[s.usuarioId].total += s.total || 0;
      map[s.usuarioId].qtd += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [sales]);

  return (
    <>
      <AppShell
        title="Relatórios & Caixa"
        icon={<BarChart3 className="h-[18px] w-[18px]" strokeWidth={1.75} />}
        user={user}
        onOpenPOS={() => setIsPOSOpen(true)}
      >
        {errorMsg && (
          <div className="flex items-center gap-2 rounded-[14px] border border-negative/30 bg-negative/10 px-4 py-3 text-xs text-negative">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
            <Skeleton className="h-48 w-full" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-2">
              <div>
                <Kpi label="Faturamento total" value={faturamentoTotal} currency />
              </div>
              <div className="md:border-l md:border-line md:pl-8">
                <Kpi label="Total em trocas de sucata" value={totalTrocas} currency />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
                  <h2 className="text-sm font-semibold text-ink">Ranking por vendedor</h2>
                </div>

                {rankingFuncionarios.length === 0 ? (
                  <Card padding="lg" className="text-center text-xs text-ink-secondary">
                    Nenhuma venda registrada ainda.
                  </Card>
                ) : (
                  <TableContainer>
                    <TableHead>
                      <tr>
                        <Th>Vendedor</Th>
                        <Th>Vendas</Th>
                        <Th className="text-right">Total</Th>
                      </tr>
                    </TableHead>
                    <TableBody>
                      {rankingFuncionarios.map((f) => (
                        <TableRow key={f.nome}>
                          <Td className="font-medium text-ink">{f.nome}</Td>
                          <Td>
                            <Badge variant="neutral">{f.qtd} venda(s)</Badge>
                          </Td>
                          <Td className="text-right font-semibold text-ink-metric tabular-nums">
                            R$ {f.total.toFixed(2)}
                          </Td>
                        </TableRow>
                      ))}
                    </TableBody>
                  </TableContainer>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-ink-secondary" strokeWidth={1.75} />
                  <h2 className="text-sm font-semibold text-ink">Registro de auditoria</h2>
                </div>

                <Card padding="md">
                  <div className="divide-y divide-line">
                    {logs.map((log) => (
                      <div key={log.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="lime">{log.acao}</Badge>
                          <span className="text-[11px] text-ink-secondary tabular-nums">
                            {new Date(log.dataHora).toLocaleString('pt-BR')}
                          </span>
                        </div>
                        <p className="text-xs text-ink">{log.detalhes}</p>
                        <p className="text-[11px] text-ink-secondary">Por {log.usuarioNome}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </>
        )}
      </AppShell>

      <POSModal
        isOpen={isPOSOpen}
        onClose={() => setIsPOSOpen(false)}
        usuario={user}
        onSaleSuccess={() => void loadReports(true)}
      />
    </>
  );
}
