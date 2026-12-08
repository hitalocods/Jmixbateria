'use client';

import React from 'react';
import { clsx } from 'clsx';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'lime';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-positive/12 text-positive border-positive/25',
  warning: 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25',
  danger: 'bg-negative/12 text-negative border-negative/25',
  neutral: 'bg-subtle text-ink-secondary border-line',
  lime: 'bg-limebrand-soft text-limebrand-fg dark:text-limebrand border-limebrand/40',
};

export function Badge({ variant = 'neutral', className, children }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
