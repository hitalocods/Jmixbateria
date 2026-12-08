'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  AlertCircle,
  Battery,
  Check,
} from 'lucide-react';
import { Product, FormaPagamento } from '@/lib/db';
import { useProducts } from './ProductsContext';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Badge } from './ui/Badge';
import { Pill } from './ui/Pill';
import { Skeleton } from './ui/Card';

interface CartItem {
  product: Product;
  quantidade: number;
}

interface POSModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: any;
  usuario?: any;
  onSaleSuccess?: () => void;
  onSaleCompleted?: () => void | Promise<void>;
}

const COMMISSION_PRESETS = [
  { label: 'Moto · R$ 30', tipo: 'Moto', valor: 30 },
  { label: 'Carro · R$ 35', tipo: 'Carro', valor: 35 },
  { label: 'Caminhão · R$ 45', tipo: 'Caminhão', valor: 45 },
];

export default function POSModal({
  isOpen,
  onClose,
  user,
  usuario,
  onSaleSuccess,
  onSaleCompleted,
}: POSModalProps) {
  const sessionUser = usuario || user;
  const [searchTerm, setSearchTerm] = useState('');
  const { products, loading: loadingProducts, refresh: refreshProducts } = useProducts();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeTabMobile, setActiveTabMobile] = useState<'catalogo' | 'carrinho'>('catalogo');

  const [clienteNome, setClienteNome] = useState('');
  const [clienteContato, setClienteContato] = useState('');
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('PIX');
  const [desconto, setDesconto] = useState<number>(0);
  const [valorTrocaSucata, setValorTrocaSucata] = useState<number>(0);
  const [valorInstalacao, setValorInstalacao] = useState<number>(0);
  const [valorComissao, setValorComissao] = useState<number>(0);
  const [tipoComissao, setTipoComissao] = useState<string>('');
  const [observacao, setObservacao] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (products.length === 0) {
        void refreshProducts(false);
      }
      setCart([]);
      setActiveTabMobile('catalogo');
      setClienteNome('');
      setClienteContato('');
      setFormaPagamento('PIX');
      setDesconto(0);
      setValorTrocaSucata(0);
      setValorInstalacao(0);
      setValorComissao(0);
      setTipoComissao('');
      setObservacao('');
      setErrorMsg('');
    }
  }, [isOpen, products.length, refreshProducts]);

  const safeProducts = Array.isArray(products) ? products : [];

  const filteredProducts = safeProducts.filter(
    (p) =>
      p.estoque > 0 &&
      ((p.marca && p.marca.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.modelo && p.modelo.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.amperagem && p.amperagem.toString().includes(searchTerm)) ||
        (p.aplicacao && p.aplicacao.toLowerCase().includes(searchTerm.toLowerCase())))
  );

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex((item) => item.product.id === product.id);
      if (existingIdx > -1) {
        const currentQty = prev[existingIdx].quantidade;
        if (currentQty >= product.estoque) {
          setErrorMsg(
            `Estoque máximo atingido (${product.estoque} un) para ${product.marca} ${product.modelo}.`
          );
          return prev;
        }
        const updated = [...prev];
        updated[existingIdx] = { ...updated[existingIdx], quantidade: currentQty + 1 };
        return updated;
      }
      return [...prev, { product, quantidade: 1 }];
    });
    setErrorMsg('');
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const nextQty = item.quantidade + delta;
            if (nextQty > item.product.estoque) {
              setErrorMsg(`Estoque máximo disponível: ${item.product.estoque} un.`);
              return item;
            }
            return { ...item, quantidade: nextQty };
          }
          return item;
        })
        .filter((item) => item.quantidade > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const subtotal = cart.reduce((acc, item) => acc + item.product.precoVenda * item.quantidade, 0);
  const totalFinal = Math.max(0, subtotal + valorInstalacao - desconto - valorTrocaSucata);
  const totalItensCarrinho = cart.reduce((acc, i) => acc + i.quantidade, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      setErrorMsg('Adicione pelo menos 1 bateria ao carrinho.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const payload = {
        usuarioId: sessionUser?.id || 'usr-balcao',
        usuarioNome: sessionUser?.nome || 'Balcão',
        clienteNome: clienteNome.trim() || 'Cliente de Balcão',
        clienteContato: clienteContato.trim(),
        formaPagamento,
        desconto: Number(desconto) || 0,
        valorTrocaSucata: Number(valorTrocaSucata) || 0,
        valorInstalacao: Number(valorInstalacao) || 0,
        valorComissao: Number(valorComissao) || 0,
        tipoComissao: tipoComissao || undefined,
        observacao,
        itens: cart.map((item) => ({
          produtoId: item.product.id,
          quantidade: item.quantidade,
        })),
      };

      const res = await fetch('/api/vendas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao registrar venda');

      await refreshProducts(true);
      if (onSaleCompleted) await onSaleCompleted();
      if (onSaleSuccess) onSaleSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha ao processar venda.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4 backdrop-blur-[2px]">
      <div className="relative flex h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-[20px] border border-line bg-card text-ink shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-limebrand text-limebrand-fg">
              <ShoppingCart className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">Nova Venda (PDV)</h2>
              <p className="text-xs text-ink-secondary">
                Vendedor: {sessionUser?.nome || 'Balcão'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar PDV"
            className="flex h-9 w-9 items-center justify-center rounded-[12px] text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Abas Mobile */}
        <div className="flex border-b border-line bg-subtle lg:hidden">
          <button
            type="button"
            onClick={() => setActiveTabMobile('catalogo')}
            className={`flex-1 py-2.5 text-xs font-semibold transition-colors cursor-pointer border-b-2 ${
              activeTabMobile === 'catalogo'
                ? 'border-limebrand text-ink bg-card'
                : 'border-transparent text-ink-secondary'
            }`}
          >
            1. Baterias
          </button>
          <button
            type="button"
            onClick={() => setActiveTabMobile('carrinho')}
            className={`flex-1 py-2.5 text-xs font-semibold transition-colors cursor-pointer border-b-2 ${
              activeTabMobile === 'carrinho'
                ? 'border-limebrand text-ink bg-card'
                : 'border-transparent text-ink-secondary'
            }`}
          >
            2. Pedido ({totalItensCarrinho})
          </button>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 border-b border-negative/25 bg-negative/10 px-5 py-2.5 text-xs text-negative">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Esquerda: Catálogo */}
          <div
            className={`flex-col border-r border-line p-4 lg:col-span-7 overflow-hidden ${
              activeTabMobile === 'catalogo' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="mb-3">
              <Input
                placeholder="Pesquisar por Moura, Heliar, 60Ah, Start-Stop..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
              />
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {loadingProducts ? (
                <div className="space-y-2">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="py-12 text-center text-xs text-ink-secondary">
                  Nenhuma bateria disponível com esse filtro.
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const cartEntry = cart.find((c) => c.product.id === product.id);
                  return (
                    <div
                      key={product.id}
                      onClick={() => addToCart(product)}
                      className={`flex items-center justify-between gap-3 rounded-[14px] border p-3.5 cursor-pointer transition-colors ${
                        cartEntry
                          ? 'border-limebrand bg-limebrand-soft/60'
                          : 'border-line bg-card hover:bg-subtle'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-semibold text-ink">
                            {product.marca} {product.modelo}
                          </span>
                          <Badge variant="neutral">{product.amperagem}Ah</Badge>
                          {product.tipo === 'SEMI_NOVA' && (
                            <Badge variant="warning">Semi-nova</Badge>
                          )}
                          {cartEntry && (
                            <Badge variant="lime">
                              <Check className="h-3 w-3" strokeWidth={2} />
                              {cartEntry.quantidade} no pedido
                            </Badge>
                          )}
                        </div>
                        {product.descricao && (
                          <p className="truncate text-xs text-ink-secondary">{product.descricao}</p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-ink-metric tabular-nums">
                          R$ {product.precoVenda.toFixed(2)}
                        </p>
                        <p className="text-[11px] text-ink-secondary">
                          {product.estoque} un.
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {totalItensCarrinho > 0 && (
              <div className="lg:hidden mt-3 pt-2 border-t border-line">
                <Button
                  variant="primary"
                  className="w-full justify-between"
                  onClick={() => setActiveTabMobile('carrinho')}
                >
                  <span>{totalItensCarrinho} item(ns) no pedido</span>
                  <span>Avançar (R$ {totalFinal.toFixed(2)}) →</span>
                </Button>
              </div>
            )}
          </div>

          {/* Direita: Carrinho e Finalização */}
          <form
            onSubmit={handleCheckout}
            className={`flex-col p-4 lg:col-span-5 bg-subtle/40 overflow-y-auto space-y-4 ${
              activeTabMobile === 'carrinho' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Itens selecionados ({totalItensCarrinho})
              </h3>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-medium text-negative hover:underline cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            <div className="min-h-[110px] max-h-[190px] space-y-2 overflow-y-auto rounded-[14px] border border-line bg-card p-3">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center text-xs text-ink-secondary gap-1.5">
                  <Battery className="h-6 w-6 text-ink-secondary/60" strokeWidth={1.5} />
                  <span>Selecione baterias no catálogo ao lado.</span>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center justify-between gap-2 rounded-[12px] border border-line bg-subtle/50 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">
                        {item.product.marca} {item.product.modelo}
                      </p>
                      <p className="text-[11px] text-ink-secondary tabular-nums">
                        R$ {item.product.precoVenda.toFixed(2)} un.
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center gap-1 rounded-[10px] border border-line bg-card p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-[8px] text-ink-secondary hover:bg-subtle hover:text-ink cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                        <span className="w-5 text-center font-semibold text-ink tabular-nums">
                          {item.quantidade}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-[8px] text-ink-secondary hover:bg-subtle hover:text-ink cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-[8px] text-ink-secondary hover:text-negative cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Dados do Cliente */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="Cliente"
                placeholder="Nome (opcional)"
                value={clienteNome}
                onChange={(e) => setClienteNome(e.target.value)}
              />
              <Input
                label="Contato"
                placeholder="WhatsApp / Tel."
                value={clienteContato}
                onChange={(e) => setClienteContato(e.target.value)}
              />
            </div>

            {/* Forma de Pagamento */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink">Forma de pagamento</label>
              <div className="flex flex-wrap gap-1.5">
                {(['PIX', 'CREDITO', 'DEBITO', 'DINHEIRO'] as FormaPagamento[]).map((fp) => (
                  <Pill
                    key={fp}
                    active={formaPagamento === fp}
                    onClick={() => setFormaPagamento(fp)}
                  >
                    {fp}
                  </Pill>
                ))}
              </div>
            </div>

            {/* Valores adicionais */}
            <div className="grid grid-cols-3 gap-2">
              <Input
                label="Desconto (R$)"
                type="number"
                min={0}
                step="0.01"
                value={desconto || ''}
                onChange={(e) => setDesconto(Number(e.target.value) || 0)}
              />
              <Input
                label="Sucata (R$)"
                type="number"
                min={0}
                step="0.01"
                value={valorTrocaSucata || ''}
                onChange={(e) => setValorTrocaSucata(Number(e.target.value) || 0)}
              />
              <Input
                label="Instalação (R$)"
                type="number"
                min={0}
                step="0.01"
                value={valorInstalacao || ''}
                onChange={(e) => setValorInstalacao(Number(e.target.value) || 0)}
              />
            </div>

            {/* Comissão do Funcionário (não afeta o total do cliente) */}
            <div className="space-y-1.5 rounded-[14px] border border-line bg-card p-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-ink">
                  Comissão do funcionário
                </label>
                {valorComissao > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setValorComissao(0);
                      setTipoComissao('');
                    }}
                    className="text-[11px] text-ink-secondary hover:text-negative cursor-pointer"
                  >
                    Remover
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COMMISSION_PRESETS.map((preset) => (
                  <Pill
                    key={preset.tipo}
                    active={tipoComissao === preset.tipo && valorComissao === preset.valor}
                    onClick={() => {
                      setTipoComissao(preset.tipo);
                      setValorComissao(preset.valor);
                    }}
                  >
                    {preset.label}
                  </Pill>
                ))}
              </div>
            </div>

            <Input
              label="Observação"
              placeholder="Detalhes da troca ou instalação..."
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
            />

            {/* Resumo e Botão Confirmar */}
            <div className="mt-auto space-y-3 border-t border-line pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">Total a receber</span>
                <span className="text-2xl font-semibold text-ink-metric tabular-nums">
                  R$ {totalFinal.toFixed(2)}
                </span>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting || cart.length === 0}
                className="w-full"
              >
                {submitting ? 'Registrando venda...' : 'Finalizar venda'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
