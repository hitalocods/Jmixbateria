'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Bell, Menu, Plus, AlertTriangle } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './Button';
import { Badge } from './Badge';
import { useProducts } from '../ProductsContext';

interface TopbarProps {
  title: string;
  icon: React.ReactNode;
  onOpenMobileMenu: () => void;
  onOpenPOS: () => void;
  extraActions?: React.ReactNode;
}

export function Topbar({
  title,
  icon,
  onOpenMobileMenu,
  onOpenPOS,
  extraActions,
}: TopbarProps) {
  const { criticalProducts } = useProducts();
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-page/95 px-3 sm:px-5 lg:px-6 backdrop-blur-sm">
      {/* Esquerda: hambúrguer mobile/tablet + ícone + título */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu"
          className="flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-line bg-card text-ink hover:bg-subtle transition-colors cursor-pointer"
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </button>

        <div className="flex items-center gap-2 min-w-0 text-ink">
          <span className="hidden sm:inline-flex text-ink-secondary shrink-0">{icon}</span>
          <h1 className="truncate text-[15px] font-semibold tracking-tight text-ink">
            {title}
          </h1>
        </div>
      </div>

      {/* Direita: ações extras (sm+) + tema + sino + Nova venda */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {extraActions && <div className="hidden sm:flex items-center">{extraActions}</div>}

        <ThemeToggle />

        {/* Sino de estoque crítico (derivado de criticalProducts sem fetch próprio) */}
        <div className="relative" ref={bellRef}>
          <button
            type="button"
            onClick={() => setBellOpen((prev) => !prev)}
            aria-label="Alertas de estoque crítico"
            title="Alertas de estoque crítico"
            className="relative flex h-9 w-9 items-center justify-center rounded-[12px] text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
          >
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
            {criticalProducts.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-negative px-1 text-[10px] font-semibold text-white">
                {criticalProducts.length}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-[20px] border border-line bg-card p-4 shadow-lg z-50">
              <div className="flex items-center justify-between pb-3 border-b border-line">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-negative" strokeWidth={1.75} />
                  <span className="text-xs font-semibold text-ink">
                    Estoque crítico (1 un.)
                  </span>
                </div>
                <Badge variant={criticalProducts.length > 0 ? 'danger' : 'success'}>
                  {criticalProducts.length}
                </Badge>
              </div>

              {criticalProducts.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-secondary">
                  Nenhum item com 1 unidade restante.
                </p>
              ) : (
                <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto">
                  {criticalProducts.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-ink">
                          {p.marca} {p.modelo}
                        </p>
                        <p className="text-[11px] text-ink-secondary">
                          {p.amperagem}Ah · {p.aplicacao}
                        </p>
                      </div>
                      <Badge variant="danger">1 un.</Badge>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-3 pt-2.5 border-t border-line">
                <Link
                  href="/estoque"
                  onClick={() => setBellOpen(false)}
                  className="block text-center text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
                >
                  Ver estoque completo →
                </Link>
              </div>
            </div>
          )}
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={onOpenPOS}
          className="h-9 px-3 sm:px-3.5 text-xs"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          <span className="hidden sm:inline">Nova venda</span>
          <span className="sm:hidden">Vender</span>
        </Button>
      </div>
    </header>
  );
}
