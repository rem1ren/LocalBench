import type { ReactNode } from 'react';
import { Menu, Pin } from 'lucide-react';
import type { ToolDefinition } from '../../types/tool';

interface ToolHeaderProps {
  tool: ToolDefinition;
  isPinned: boolean;
  onTogglePin: () => void;
  onOpenMobileMenu: () => void;
  actions?: ReactNode;
}

export function ToolHeader({
  tool,
  isPinned,
  onTogglePin,
  onOpenMobileMenu,
  actions,
}: ToolHeaderProps) {
  return (
    <header className="min-h-[60px] px-4 lg:px-6 py-2 border-b border-border-hairline bg-bg-canvas flex flex-wrap items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open tool navigation"
          className="lg:hidden h-8 w-8 rounded-control bg-surface-raised border border-border-hairline flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors duration-150 cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[18px] lg:text-[20px] leading-6 font-medium text-text-primary truncate">
              {tool.title}
            </h1>
            <button
              type="button"
              onClick={onTogglePin}
              title={isPinned ? 'Unpin tool from sidebar' : 'Pin tool to sidebar'}
              aria-label={isPinned ? `Unpin ${tool.title}` : `Pin ${tool.title}`}
              aria-pressed={isPinned}
              className={`h-6 w-6 rounded-[6px] flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
                isPinned
                  ? 'text-accent bg-accent/10 hover:bg-accent/15'
                  : 'text-text-muted hover:text-text-primary hover:bg-surface-raised'
              }`}
            >
              <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
          <p className="text-[13px] leading-[18px] text-text-secondary truncate">{tool.subtitle}</p>
        </div>
      </div>

      {actions && <div className="flex items-center flex-wrap gap-2 shrink-0">{actions}</div>}
    </header>
  );
}
