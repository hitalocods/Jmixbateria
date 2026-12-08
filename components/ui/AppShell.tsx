'use client';

import React, { useState } from 'react';
import { Sidebar, SidebarUser } from './Sidebar';
import { Topbar } from './Topbar';

interface AppShellProps {
  title: string;
  icon: React.ReactNode;
  user?: SidebarUser | null;
  onOpenPOS: () => void;
  onLogout?: () => Promise<void>;
  extraActions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  title,
  icon,
  user,
  onOpenPOS,
  onLogout,
  extraActions,
  children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-page text-ink">
      <Sidebar
        user={user}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={onLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={title}
          icon={icon}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenPOS={onOpenPOS}
          extraActions={extraActions}
        />

        <main className="flex-1 px-2.5 pb-10 pt-1 sm:px-5 sm:pb-8 lg:px-6">
          <div className="mx-auto max-w-[1360px] rounded-[20px] border border-line bg-card p-3.5 sm:p-6 lg:p-7 space-y-5 sm:space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
