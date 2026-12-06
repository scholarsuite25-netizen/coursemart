import React from 'react';

interface DwcCardProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Unified DWC Card container used across Featured Releases and Digital Catalog.
 * Pulls surface, border, and elevation strictly from design tokens.
 */
export function DwcCard({ children, className = '' }: DwcCardProps) {
  return (
    <article
      style={{
        backgroundColor: 'var(--color-surface-elevated)',
        borderColor: 'var(--color-border-subtle)',
        boxShadow: 'var(--shadow-card)',
        borderRadius: 'var(--radius-md)',
      }}
      className={`group relative flex flex-col border transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg ${className}`}
    >
      {children}
    </article>
  );
}
