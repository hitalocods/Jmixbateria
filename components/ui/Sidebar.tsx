'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Battery,
  Zap,
  ShoppingBag,
  BarChart3,
  Users,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
  Store,
} from 'lucide-react';
import { clsx } from 'clsx';

export interface SidebarUser {
  id?: string;
  nome?: string;
  email?: string;
  role?: 'ADMIN' | 'FUNCIONARIO' | string;
}

interface SidebarProps {
  user?: SidebarUser | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout?: () => Promise<void>;
}

const navItems = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard, adminOnly: false },
  { label: 'Estoque', href: '/estoque', icon: Battery, adminOnly: false },
  { label: 'Semi-novas', href: '/semi-novas', icon: Zap, adminOnly: false },
  { label: 'Vendas', href: '/vendas', icon: ShoppingBag, adminOnly: false },
  { label: 'Relatórios', href: '/relatorios', icon: BarChart3, adminOnly: true },
  { label: 'Usuários', href: '/usuarios', icon: Users, adminOnly: true },
];

function getInitials(name?: string) {
  if (!name) return 'JM';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Sidebar({
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isAdmin = user?.role === 'ADMIN';
  const visibleItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  const handleLogout = async () => {
    if (onLogout) {
      await onLogout();
      return;
    }
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Erro ao sair:', err);
    }
  };

  const renderContent = (isDrawer = false) => {
    const isCompact = !isDrawer && collapsed;

    return (
      <div className="flex h-full flex-col bg-card text-ink">
        {/* Topo: Logo + botão de colapsar */}
        <div
          className={clsx(
            'flex items-center px-4 pt-5 pb-4',
            isCompact ? 'justify-center' : 'justify-between'
          )}
        >
          {!isCompact && (
            <Link
              href="/"
              onClick={onCloseMobile}
              className="flex items-center gap-2.5 min-w-0"
            >
              <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-[10px] border border-line bg-subtle p-1">
                <Image
                  src="/logo.png"
                  alt="JMix Baterias"
                  fill
                  sizes="32px"
                  className="object-contain"
                  priority
                />
              </div>
              <div className="min-w-0">
                <span className="block truncate text-[15px] font-semibold tracking-tight text-ink">
                  JMix Baterias
                </span>
              </div>
            </Link>
          )}

          {isDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fechar menu"
              className="flex h-8 w-8 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
            >
              <X className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
              title={collapsed ? 'Expandir' : 'Recolher'}
              className="flex h-8 w-8 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-[18px] w-[18px]" strokeWidth={1.75} />
              ) : (
                <PanelLeftClose className="h-[18px] w-[18px]" strokeWidth={1.75} />
              )}
            </button>
          )}
        </div>

        {/* Cartão da loja / unidade (estilo AbacatePay) */}
        {!isCompact && (
          <div className="px-3 pb-4">
            <div className="flex items-center gap-2.5 rounded-[14px] border border-line bg-card px-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-subtle text-ink-secondary">
                <Store className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-ink">JMix Baterias 24h</p>
                <p className="truncate text-[11px] text-ink-secondary">
                  {isAdmin ? 'Administrador' : 'Balcão / Vendas'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navegação */}
        <nav className="flex-1 space-y-1 px-3 overflow-y-auto">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                title={isCompact ? item.label : undefined}
                className={clsx(
                  'flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm transition-colors',
                  isCompact && 'justify-center px-0',
                  isActive
                    ? 'bg-limebrand text-limebrand-fg font-semibold'
                    : 'text-ink-secondary font-medium hover:bg-subtle hover:text-ink'
                )}
              >
                <Icon
                  className={clsx(
                    'h-[18px] w-[18px] shrink-0',
                    isActive ? 'text-limebrand-fg' : 'text-ink-secondary'
                  )}
                  strokeWidth={1.75}
                />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Rodapé com usuário + sair */}
        <div className="mt-auto border-t border-line p-3">
          <div
            className={clsx(
              'flex items-center gap-2.5 rounded-[12px] p-2',
              isCompact && 'flex-col justify-center gap-2 p-1'
            )}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-limebrand-soft text-xs font-semibold text-limebrand-fg dark:text-limebrand">
              {getInitials(user?.nome)}
            </div>

            {!isCompact && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink">
                  {user?.nome || 'Usuário'}
                </p>
                <p className="truncate text-[11px] text-ink-secondary">
                  {user?.email || (isAdmin ? 'Admin' : 'Funcionário')}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              aria-label="Sair"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-negative/10 hover:text-negative transition-colors cursor-pointer"
            >
              <LogOut className="h-[17px] w-[17px]" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar (visível a partir de lg para dar espaço total em tablets retrato) */}
      <aside
        className={clsx(
          'hidden lg:block shrink-0 border-r border-line bg-card transition-all duration-200',
          collapsed ? 'w-[76px]' : 'w-[244px]'
        )}
      >
        <div className="sticky top-0 h-screen">{renderContent(false)}</div>
      </aside>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-full border-r border-line bg-card shadow-xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
