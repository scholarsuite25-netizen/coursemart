import React from 'react';

export type DwcBadgeVariant = 'featured' | 'new';

interface DwcBadgeProps {
  variant: DwcBadgeVariant;
  children: React.ReactNode;
  className?: string;
}

/**
 * Single standardized DWC badge component (max 2 variants) with WCAG 2.2 AA contrast.
 * - `featured`: Gold accent fill (--color-accent) with dark navy ink (--color-on-accent)
 * - `new`: Brand navy fill (--color-brand-navy) with crisp white ink
 */
export function DwcBadge({ variant, children, className = '' }: DwcBadgeProps) {
  const style: React.CSSProperties =
    variant === 'featured'
      ? {
          backgroundColor: 'var(--color-accent)',
          color: 'var(--color-on-accent)',
        }
      : {
          backgroundColor: 'var(--color-brand-navy)',
          color: '#ffffff',
          border: '1px solid rgba(212, 175, 55, 0.5)',
        };

  return (
    <span
      style={style}
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide rounded shadow-sm ${className}`}
    >
      {children}
    </span>
  );
}
