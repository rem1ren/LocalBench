import { useMemo } from 'react';
import { X } from 'lucide-react';
import { getShortcutLabels } from '../../lib/platform';
import { Keycap } from '../ui/Keycap';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  const shortcuts = useMemo(() => getShortcutLabels(), []);

  if (!open) return null;

  const items: { keys: string[]; label: string; detail: string }[] = [
    { keys: [shortcuts.palette], label: 'Open command palette', detail: 'Jump to any tool or quick action' },
    { keys: [shortcuts.copy], label: 'Copy active output', detail: 'Copy primary result from the active tool' },
    { keys: ['Esc'], label: 'Dismiss or clear', detail: 'Close an open modal or clear active input' },
    { keys: ['?'], label: 'Keyboard shortcuts', detail: 'Show this shortcut reference' },
    { keys: ['↑', '↓'], label: 'Navigate palette', detail: 'Move selection inside the command palette' },
    { keys: ['Enter'], label: 'Confirm selection', detail: 'Open the highlighted tool or run action' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
    >
      <div
        className="w-full max-w-[460px] bg-surface-card border border-border-hairline rounded-panel modal-elevation overflow-hidden animate-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="h-12 px-4 border-b border-border-hairline flex items-center justify-between">
          <h2 className="text-[14px] font-medium text-text-primary">Keyboard shortcuts</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="h-7 w-7 rounded-[6px] flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-raised transition-colors duration-150 cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </header>

        <div className="divide-y divide-border-hairline">
          {items.map((s) => (
            <div key={s.label} className="px-4 py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-text-primary">{s.label}</div>
                <div className="text-[12px] text-text-muted">{s.detail}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {s.keys.map((k) => (
                  <Keycap key={k}>{k}</Keycap>
                ))}
              </div>
            </div>
          ))}
        </div>

        <footer className="h-8 px-4 border-t border-border-hairline bg-surface-deep flex items-center justify-between font-mono text-[11px] text-text-muted">
          <span>{shortcuts.keymapLabel}</span>
          <span className="flex items-center gap-1.5">
            <Keycap className="py-0">Esc</Keycap>
            <span>Close</span>
          </span>
        </footer>
      </div>
    </div>
  );
}
