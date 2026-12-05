import type { ReactNode } from 'react';

interface KeycapProps {
  children: ReactNode;
  className?: string;
}

export function Keycap({ children, className = '' }: KeycapProps) {
  return (
    <kbd
      className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-keycap bg-surface-raised border border-border-hairline font-mono text-[11px] leading-[14px] text-text-secondary tabular-nums select-none shrink-0 ${className}`}
    >
      {children}
    </kbd>
  );
}
