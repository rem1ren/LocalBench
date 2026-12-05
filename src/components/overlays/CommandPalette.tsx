import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Sun, Moon, Trash2, Copy, Keyboard } from 'lucide-react';
import type { ToolId } from '../../types/tool';
import { TOOLS } from '../../tools/registry';
import type { ThemeMode } from '../../hooks/useTheme';
import { getShortcutLabels } from '../../lib/platform';
import { Keycap } from '../ui/Keycap';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  activeToolId: ToolId;
  onSelectTool: (id: ToolId) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onClearActive: () => void;
  onCopyActive: () => void;
  onOpenShortcuts: () => void;
}

interface PaletteItem {
  id: string;
  group: 'Tools' | 'Quick actions';
  label: string;
  description: string;
  shortcut?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  searchText: string;
  onSelect: () => void;
}

function scoreMatch(query: string, item: PaletteItem): number {
  const q = query.toLowerCase().trim();
  if (!q) return 1;

  const label = item.label.toLowerCase();
  const desc = item.description.toLowerCase();
  const text = item.searchText.toLowerCase();

  if (label === q) return 1000;
  if (label.startsWith(q)) return 800;
  if (label.includes(q)) return 600;
  if (text.split(/\s+/).some((tok) => tok === q)) return 500;
  if (text.split(/\s+/).some((tok) => tok.startsWith(q))) return 400;
  if (desc.includes(q) || text.includes(q)) return 250;

  // Subsequence fallback against label only so unrelated words in descriptions don't pollute top hits
  let qi = 0;
  for (let i = 0; i < label.length && qi < q.length; i++) {
    if (label[i] === q[qi]) qi++;
  }
  return qi === q.length ? 100 : 0;
}

export function CommandPalette({
  open,
  onClose,
  activeToolId,
  onSelectTool,
  theme,
  onToggleTheme,
  onClearActive,
  onCopyActive,
  onOpenShortcuts,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const shortcuts = useMemo(() => getShortcutLabels(), []);

  const allItems = useMemo<PaletteItem[]>(() => {
    const toolItems: PaletteItem[] = TOOLS.map((tool) => ({
      id: `tool:${tool.id}`,
      group: 'Tools',
      label: tool.title,
      description: tool.id === activeToolId ? `${tool.subtitle} (active)` : tool.subtitle,
      icon: tool.icon,
      searchText: `${tool.title} ${tool.subtitle} ${tool.keywords.join(' ')} ${tool.category}`,
      onSelect: () => {
        onSelectTool(tool.id);
        onClose();
      },
    }));

    const quickItems: PaletteItem[] = [
      {
        id: 'action:theme',
        group: 'Quick actions',
        label: 'Toggle light / dark theme',
        description: `Switch to ${theme === 'dark' ? 'light' : 'dark'} Graphite mode`,
        icon: theme === 'dark' ? Sun : Moon,
        searchText: 'toggle theme dark light mode graphite appearance',
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'action:clear',
        group: 'Quick actions',
        label: 'Clear active input',
        description: 'Reset the current tool editor',
        shortcut: 'Esc',
        icon: Trash2,
        searchText: 'clear active input reset empty',
        onSelect: () => {
          onClearActive();
          onClose();
        },
      },
      {
        id: 'action:copy',
        group: 'Quick actions',
        label: 'Copy active output',
        description: 'Copy the current tool primary output to clipboard',
        shortcut: shortcuts.copy,
        icon: Copy,
        searchText: 'copy active output clipboard',
        onSelect: () => {
          onCopyActive();
          onClose();
        },
      },
      {
        id: 'action:shortcuts',
        group: 'Quick actions',
        label: 'Keyboard shortcuts',
        description: 'View all keyboard shortcuts',
        shortcut: '?',
        icon: Keyboard,
        searchText: 'keyboard shortcuts hotkeys help keys',
        onSelect: () => {
          onClose();
          onOpenShortcuts();
        },
      },
    ];

    return [...toolItems, ...quickItems];
  }, [activeToolId, theme, shortcuts.copy, onSelectTool, onClose, onToggleTheme, onClearActive, onCopyActive, onOpenShortcuts]);

  const filtered = useMemo(() => {
    if (!query.trim()) return allItems;
    return allItems
      .map((item) => ({ item, score: scoreMatch(query, item) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);
  }, [allItems, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(`[data-palette-index="${selectedIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, open]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filtered[selectedIndex]?.onSelect();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const toolResults = filtered.filter((item) => item.group === 'Tools');
  const actionResults = filtered.filter((item) => item.group === 'Quick actions');

  const getFlatIndex = (item: PaletteItem) => filtered.findIndex((f) => f.id === item.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/60 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-[560px] bg-surface-card border border-border-hairline rounded-panel modal-elevation overflow-hidden animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Top search row */}
        <div className="h-12 px-4 border-b border-border-hairline flex items-center gap-3">
          <Search className="w-4 h-4 text-text-muted shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to tool or action..."
            aria-label="Jump to tool or action"
            className="flex-1 bg-transparent text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <Keycap>Esc</Keycap>
        </div>

        {/* Results list */}
        <div ref={listRef} className="max-h-[360px] overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13px] text-text-muted">
              No tools or actions match "{query}"
            </div>
          ) : (
            <>
              {toolResults.length > 0 && (
                <div>
                  <div className="px-4 pt-1 pb-1.5 text-[12px] font-medium text-text-muted">
                    Tools
                  </div>
                  <div className="px-2 space-y-0.5">
                    {toolResults.map((item) => {
                      const idx = getFlatIndex(item);
                      const isSelected = idx === selectedIndex;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-palette-index={idx}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={item.onSelect}
                          className={`w-full h-9 px-2.5 rounded-control flex items-center justify-between gap-3 text-left transition-colors duration-100 cursor-pointer ${
                            isSelected
                              ? 'bg-surface-raised text-text-primary active-row-highlight'
                              : 'text-text-secondary hover:bg-surface-raised/60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-text-primary' : 'text-text-muted'
                              }`}
                              strokeWidth={1.5}
                            />
                            <span className="text-[13px] font-medium text-text-primary shrink-0">
                              {item.label}
                            </span>
                            <span className="text-[12px] text-text-muted truncate">
                              {item.description}
                            </span>
                          </div>
                          {isSelected && <Keycap>Enter</Keycap>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {actionResults.length > 0 && (
                <div className={toolResults.length > 0 ? 'mt-3 pt-2 border-t border-border-hairline' : ''}>
                  <div className="px-4 pt-1 pb-1.5 text-[12px] font-medium text-text-muted">
                    Quick actions
                  </div>
                  <div className="px-2 space-y-0.5">
                    {actionResults.map((item) => {
                      const idx = getFlatIndex(item);
                      const isSelected = idx === selectedIndex;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-palette-index={idx}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={item.onSelect}
                          className={`w-full h-9 px-2.5 rounded-control flex items-center justify-between gap-3 text-left transition-colors duration-100 cursor-pointer ${
                            isSelected
                              ? 'bg-surface-raised text-text-primary active-row-highlight'
                              : 'text-text-secondary hover:bg-surface-raised/60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-text-primary' : 'text-text-muted'
                              }`}
                              strokeWidth={1.5}
                            />
                            <span className="text-[13px] font-medium text-text-primary shrink-0">
                              {item.label}
                            </span>
                            <span className="text-[12px] text-text-muted truncate">
                              {item.description}
                            </span>
                          </div>
                          {item.shortcut ? (
                            <Keycap>{item.shortcut}</Keycap>
                          ) : isSelected ? (
                            <Keycap>Enter</Keycap>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <footer className="h-8 px-4 border-t border-border-hairline bg-surface-deep flex items-center justify-between font-mono text-[11px] text-text-muted">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <Keycap className="py-0">↑↓</Keycap>
              <span>Navigate</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1.5">
              <Keycap className="py-0">Enter</Keycap>
              <span>Open</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1.5">
              <Keycap className="py-0">Esc</Keycap>
              <span>Close</span>
            </span>
          </div>
          <span className="tabular-nums">{filtered.length} results</span>
        </footer>
      </div>
    </div>
  );
}
