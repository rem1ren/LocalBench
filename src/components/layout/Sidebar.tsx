import { useMemo } from 'react';
import { Terminal, Search, Sun, Moon, Keyboard, Lock, X } from 'lucide-react';
import type { ToolId } from '../../types/tool';
import { TOOLS, TOOL_BY_ID, TOOL_CATEGORIES } from '../../tools/registry';
import type { ThemeMode } from '../../hooks/useTheme';
import { getShortcutLabels } from '../../lib/platform';
import { Keycap } from '../ui/Keycap';

interface SidebarProps {
  activeToolId: ToolId;
  pinnedIds: ToolId[];
  onSelectTool: (id: ToolId) => void;
  onOpenPalette: () => void;
  onOpenShortcuts: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeToolId,
  pinnedIds,
  onSelectTool,
  onOpenPalette,
  onOpenShortcuts,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const shortcuts = useMemo(() => getShortcutLabels(), []);
  const pinnedSet = new Set(pinnedIds);
  const pinnedTools = pinnedIds
    .map((id) => TOOL_BY_ID[id])
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const handleSelect = (id: ToolId) => {
    onSelectTool(id);
    onCloseMobile();
  };

  const navContent = (
    <aside className="w-[248px] h-full bg-surface-deep border-r border-border-hairline flex flex-col select-none shrink-0">
      {/* Brand header */}
      <div className="h-[60px] px-4 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-[6px] bg-surface-raised border border-border-hairline flex items-center justify-center shrink-0">
            <Terminal className="w-3.5 h-3.5 text-text-primary" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold text-text-primary tracking-[-0.01em] truncate">
            LocalBench
          </span>
          <span className="flex items-center gap-1.5 ml-1 font-mono text-[11px] text-text-muted shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-positive" aria-hidden="true" />
            <span>Local</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden h-7 w-7 rounded-[6px] flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-raised transition-colors duration-150 cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* Command bar trigger */}
      <div className="px-4 pb-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenPalette();
          }}
          className="w-full h-8 px-2.5 rounded-control bg-surface-card border border-border-hairline hover:border-border-strong flex items-center justify-between gap-2 text-[13px] text-text-muted hover:text-text-secondary transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="w-4 h-4 text-text-muted shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="truncate">Search tools</span>
          </span>
          <Keycap>{shortcuts.palette}</Keycap>
        </button>
      </div>

      {/* Grouped navigation */}
      <nav aria-label="Developer tools" className="flex-1 overflow-y-auto px-4 pb-4">
        {pinnedTools.length > 0 && (
          <div className="mt-4">
            <div className="px-2 mb-2 text-[12px] font-medium text-text-muted">Pinned</div>
            <ul className="space-y-1">
              {pinnedTools.map((tool) => {
                const Icon = tool.icon;
                const active = tool.id === activeToolId;
                return (
                  <li key={tool.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(tool.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full h-8 px-2 rounded-control flex items-center gap-2 text-[13px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
                        active
                          ? 'bg-surface-raised text-text-primary font-medium active-row-highlight'
                          : 'text-text-secondary hover:text-text-primary hover:bg-surface-raised/60 font-normal'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-text-primary' : 'text-text-muted'}`}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span className="truncate">{tool.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {TOOL_CATEGORIES.map((category) => {
          const items = TOOLS.filter((t) => t.category === category.id && !pinnedSet.has(t.id));
          if (items.length === 0) return null;
          return (
            <div key={category.id} className="mt-6">
              <div className="px-2 mb-2 text-[12px] font-medium text-text-muted">{category.label}</div>
              <ul className="space-y-1">
                {items.map((tool) => {
                  const Icon = tool.icon;
                  const active = tool.id === activeToolId;
                  return (
                    <li key={tool.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(tool.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`w-full h-8 px-2 rounded-control flex items-center gap-2 text-[13px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent ${
                          active
                            ? 'bg-surface-raised text-text-primary font-medium active-row-highlight'
                            : 'text-text-secondary hover:text-text-primary hover:bg-surface-raised/60 font-normal'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${active ? 'text-text-primary' : 'text-text-muted'}`}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        <span className="truncate">{tool.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Sidebar footer */}
      <div className="h-11 px-4 border-t border-border-hairline flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="h-7 w-7 rounded-[6px] flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-raised transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenShortcuts();
            }}
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
            className="h-7 w-7 rounded-[6px] flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-raised transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
          >
            <Keyboard className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <span className="flex items-center gap-1.5 font-mono text-[11px] text-text-muted tabular-nums">
          <Lock className="w-3 h-3 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>0 network requests</span>
        </span>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop rail */}
      <div className="hidden lg:flex h-full shrink-0">{navContent}</div>

      {/* Mobile / tablet slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex animate-fade-in">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
