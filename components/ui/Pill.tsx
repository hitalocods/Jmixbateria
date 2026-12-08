'use client';

import React from 'react';
import { clsx } from 'clsx';

interface PillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  tone?: 'soft' | 'lime';
}

export function Pill({
  active = false,
  tone = 'soft',
  className,
  children,
  type = 'button',
  ...props
}: PillProps) {
  return (
    <button
      type={type}
      className={clsx(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
        active
          ? tone === 'lime'
            ? 'bg-limebrand text-limebrand-fg border border-limebrand'
            : 'bg-limebrand-soft text-limebrand-fg dark:text-limebrand border border-limebrand/60'
          : 'bg-card text-ink-secondary border border-line hover:text-ink hover:border-ink-secondary/40',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
