'use client';

import React from 'react';
import { clsx } from 'clsx';

export function TableContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        'w-full overflow-x-auto rounded-[20px] border border-line bg-card',
        className
      )}
    >
      <table className="w-full text-left border-collapse">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b border-line text-[11px] font-medium uppercase tracking-wider text-ink-secondary">
      {children}
    </thead>
  );
}

export function TableBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-line text-sm text-ink">{children}</tbody>;
}

export function TableRow({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <tr
      onClick={onClick}
      className={clsx(
        'transition-colors hover:bg-subtle/70',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </tr>
  );
}

export function Th({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <th className={clsx('px-4 py-3 font-medium whitespace-nowrap', className)}>{children}</th>;
}

export function Td({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <td className={clsx('px-4 py-3.5 align-middle', className)}>{children}</td>;
}
