'use client';

import React from 'react';
import { clsx } from 'clsx';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  error?: string;
}

export function Input({
  label,
  leftIcon,
  rightElement,
  error,
  className,
  ...props
}: InputProps) {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label className="block text-xs font-medium text-ink">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-ink-secondary">
            {leftIcon}
          </span>
        )}
        <input
          className={clsx(
            'h-10 w-full rounded-[12px] border border-line bg-card px-3.5 text-sm text-ink placeholder:text-ink-secondary/70 transition-colors focus:border-ink-metric focus:outline-none disabled:opacity-60',
            leftIcon && 'pl-10',
            rightElement && 'pr-10',
            error && 'border-negative focus:border-negative',
            className
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2.5 flex items-center">
            {rightElement}
          </div>
        )}
      </div>
      {error && <p className="text-xs text-negative">{error}</p>}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export function Select({ label, className, children, ...props }: SelectProps) {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label className="block text-xs font-medium text-ink">
          {label}
        </label>
      )}
      <select
        className={clsx(
          'h-10 w-full rounded-[12px] border border-line bg-card px-3.5 text-sm text-ink transition-colors focus:border-ink-metric focus:outline-none',
          className
        )}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
