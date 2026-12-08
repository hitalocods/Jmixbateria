'use client';

import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { clsx } from 'clsx';

interface KpiProps {
  label: string;
  value: string | number;
  currency?: boolean;
  delta?: number | null;
  deltaLabel?: string;
  icon?: React.ReactNode;
  rightAdornment?: React.ReactNode;
  size?: 'lg' | 'md';
  className?: string;
}

function formatCurrencyParts(amount: number) {
  const fixed = amount.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = Number(intPart).toLocaleString('pt-BR');
  return { formattedInt, decPart };
}

export function Kpi({
  label,
  value,
  currency = false,
  delta,
  deltaLabel,
  icon,
  rightAdornment,
  size = 'lg',
  className,
}: KpiProps) {
  const numericValue = typeof value === 'number' ? value : Number(value);
  const isCurrencyNumber = currency && !Number.isNaN(numericValue);
  const isPositive = typeof delta === 'number' && delta >= 0;
  const isNegative = typeof delta === 'number' && delta < 0;

  return (
    <div className={clsx('flex items-center justify-between gap-4', className)}>
      <div className="min-w-0 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
          {icon && <span className="text-ink-secondary">{icon}</span>}
          <span className="truncate">{label}</span>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          {isCurrencyNumber ? (
            (() => {
              const { formattedInt, decPart } = formatCurrencyParts(numericValue);
              return (
                <div className="flex items-baseline tabular-nums tracking-tight">
                  <span
                    className={clsx(
                      'font-medium text-ink-secondary mr-1',
                      size === 'lg' ? 'text-2xl' : 'text-lg'
                    )}
                  >
                    R$
                  </span>
                  <span
                    className={clsx(
                      'font-semibold text-ink-metric',
                      size === 'lg' ? 'text-3xl sm:text-[34px] leading-none' : 'text-xl leading-none'
                    )}
                  >
                    {formattedInt}
                  </span>
                  <span
                    className={clsx(
                      'font-medium text-ink-secondary',
                      size === 'lg' ? 'text-sm' : 'text-xs'
                    )}
                  >
                    ,{decPart}
                  </span>
                </div>
              );
            })()
          ) : (
            <span
              className={clsx(
                'font-semibold text-ink-metric tabular-nums tracking-tight leading-none',
                size === 'lg' ? 'text-3xl sm:text-[34px]' : 'text-xl'
              )}
            >
              {value}
            </span>
          )}

          {typeof delta === 'number' && (
            <span
              className={clsx(
                'inline-flex items-center gap-0.5 text-xs font-medium tabular-nums',
                isPositive && 'text-positive',
                isNegative && 'text-negative'
              )}
            >
              {isNegative ? (
                <TrendingDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>{Math.abs(delta).toFixed(0)}%</span>
            </span>
          )}

          {deltaLabel && (
            <span className="text-xs font-normal text-ink-secondary">
              {deltaLabel}
            </span>
          )}
        </div>
      </div>

      {rightAdornment && (
        <div className="hidden sm:flex shrink-0 items-center justify-center">
          {rightAdornment}
        </div>
      )}
    </div>
  );
}
