'use client';

import React from 'react';
import { clsx } from 'clsx';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-limebrand text-limebrand-fg hover:bg-limebrand-hover border border-transparent font-semibold',
  secondary:
    'bg-card text-ink border border-line hover:bg-subtle font-medium',
  ghost:
    'bg-transparent text-ink-secondary hover:text-ink hover:bg-subtle border border-transparent font-medium',
  danger:
    'bg-negative text-white hover:opacity-90 border border-transparent font-semibold',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-[10px]',
  md: 'h-10 px-4 text-xs sm:text-sm rounded-[12px]',
  lg: 'h-11 px-5 text-sm rounded-[12px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(
        'inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    />
  );
}
