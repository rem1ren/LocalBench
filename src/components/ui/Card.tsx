import type { ReactNode } from 'react';

interface CardProps {
  title?: ReactNode;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function Card({
  title,
  headerLeft,
  headerRight,
  footer,
  children,
  className = '',
  bodyClassName = '',
}: CardProps) {
  const hasHeader = title !== undefined || headerLeft !== undefined || headerRight !== undefined;

  return (
    <section
      className={`workbench-card flex flex-col bg-surface-card border border-border-hairline rounded-card overflow-hidden min-h-0 ${className}`}
    >
      {hasHeader && (
        <header className="h-10 px-4 border-b border-border-hairline flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {title !== undefined && (
              <h2 className="text-[13px] font-medium text-text-primary truncate">{title}</h2>
            )}
            {headerLeft}
          </div>
          {headerRight && <div className="flex items-center gap-2 shrink-0">{headerRight}</div>}
        </header>
      )}
      <div className={`flex-1 min-h-0 ${bodyClassName}`}>{children}</div>
      {footer && (
        <footer className="min-h-9 px-4 py-1.5 border-t border-border-hairline bg-surface-deep/40 flex items-center justify-between gap-3 shrink-0">
          {footer}
        </footer>
      )}
    </section>
  );
}
