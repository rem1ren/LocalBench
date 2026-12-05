import { useMemo } from 'react';
import { ShieldCheck, Check } from 'lucide-react';
import { getShortcutLabels } from '../../lib/platform';
import { Keycap } from '../ui/Keycap';

interface StatusBarProps {
  toast: string | null;
  onOpenPalette: () => void;
}

export function StatusBar({ toast, onOpenPalette }: StatusBarProps) {
  const shortcuts = useMemo(() => getShortcutLabels(), []);

  return (
    <footer className="h-7 px-4 border-t border-border-hairline bg-surface-deep flex items-center justify-between gap-4 shrink-0 select-none">
      <div className="flex items-center gap-2 min-w-0">
        {toast ? (
          <>
            <Check className="w-3.5 h-3.5 text-positive shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-mono text-[11px] text-positive truncate">{toast}</span>
          </>
        ) : (
          <>
            <ShieldCheck className="w-3.5 h-3.5 text-positive shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="font-mono text-[11px] text-text-secondary truncate">
              Client-side only · Data stays in browser
            </span>
          </>
        )}
      </div>

      <div className="hidden sm:flex items-center gap-3 shrink-0 font-mono text-[11px] text-text-muted">
        <button
          type="button"
          onClick={onOpenPalette}
          className="flex items-center gap-1.5 hover:text-text-secondary transition-colors duration-150 cursor-pointer"
        >
          <Keycap className="py-0">{shortcuts.palette}</Keycap>
          <span>Switch tool</span>
        </button>
        <span aria-hidden="true">·</span>
        <span className="flex items-center gap-1.5">
          <Keycap className="py-0">{shortcuts.copy}</Keycap>
          <span>Copy</span>
        </span>
        <span aria-hidden="true">·</span>
        <span className="flex items-center gap-1.5">
          <Keycap className="py-0">Esc</Keycap>
          <span>Clear</span>
        </span>
      </div>
    </footer>
  );
}
