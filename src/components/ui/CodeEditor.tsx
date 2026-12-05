import { useRef, type ReactNode } from 'react';

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  renderOverlay?: (value: string) => ReactNode;
  showLineNumbers?: boolean;
  wrapLines?: boolean;
  ariaLabel?: string;
  className?: string;
  minHeight?: string;
}

export function CodeEditor({
  value,
  onChange,
  readOnly = false,
  placeholder = '',
  renderOverlay,
  showLineNumbers = true,
  wrapLines = true,
  ariaLabel,
  className = '',
  minHeight = 'min-h-[220px]',
}: CodeEditorProps) {
  const gutterRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLPreElement>(null);
  const lines = value.length === 0 ? [''] : value.split('\n');

  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (gutterRef.current) gutterRef.current.scrollTop = scrollTop;
    if (overlayRef.current) {
      overlayRef.current.scrollTop = scrollTop;
      overlayRef.current.scrollLeft = scrollLeft;
    }
  };

  const sharedCodeStyle = `font-mono text-[13px] leading-[21px] ${
    wrapLines ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'
  }`;

  return (
    <div className={`relative flex h-full w-full bg-surface-deep/60 overflow-hidden ${minHeight} ${className}`}>
      {showLineNumbers && (
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-11 py-3 pr-2.5 pl-2 text-right font-mono text-[12px] leading-[21px] text-text-muted/70 tabular-nums select-none overflow-hidden border-r border-border-hairline bg-surface-deep/80 shrink-0"
        >
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
      )}

      <div className="relative flex-1 min-w-0 h-full overflow-hidden">
        {renderOverlay && (
          <pre
            ref={overlayRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 m-0 p-3 overflow-hidden ${sharedCodeStyle}`}
          >
            {value.length > 0 ? renderOverlay(value) : <span className="text-text-muted">{placeholder}</span>}
            {'\n'}
          </pre>
        )}

        <textarea
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          readOnly={readOnly}
          onScroll={handleScroll}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={ariaLabel}
          placeholder={renderOverlay ? '' : placeholder}
          className={`relative block w-full h-full p-3 bg-transparent resize-none focus:outline-none overflow-auto ${sharedCodeStyle} ${
            renderOverlay ? 'text-transparent caret-accent selection:bg-accent/25' : 'text-text-primary placeholder:text-text-muted'
          }`}
        />
      </div>
    </div>
  );
}
