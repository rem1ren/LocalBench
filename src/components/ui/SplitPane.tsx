import { useRef, useState, useCallback, type ReactNode } from 'react';

interface SplitPaneProps {
  left: ReactNode;
  right: ReactNode;
  initialRatio?: number;
  minRatio?: number;
  maxRatio?: number;
  centerAction?: ReactNode;
  className?: string;
}

export function SplitPane({
  left,
  right,
  initialRatio = 50,
  minRatio = 25,
  maxRatio = 75,
  centerAction,
  className = '',
}: SplitPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(initialRatio);
  const [dragging, setDragging] = useState(false);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(true);

      const handleMove = (moveEvent: PointerEvent) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || rect.width === 0) return;
        const pct = ((moveEvent.clientX - rect.left) / rect.width) * 100;
        setRatio(Math.min(maxRatio, Math.max(minRatio, pct)));
      };

      const handleUp = () => {
        setDragging(false);
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    },
    [minRatio, maxRatio]
  );

  return (
    <div
      ref={containerRef}
      className={`flex flex-col lg:flex-row flex-1 min-h-0 gap-4 lg:gap-0 ${dragging ? 'select-none cursor-col-resize' : ''} ${className}`}
    >
      <div
        className="flex flex-col min-h-0 min-w-0 lg:pr-2"
        style={{ flexBasis: `${ratio}%`, flexGrow: 0, flexShrink: 0 }}
      >
        {left}
      </div>

      {/* Desktop draggable hairline divider */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize split panes"
        onPointerDown={onPointerDown}
        onDoubleClick={() => setRatio(initialRatio)}
        className="hidden lg:flex relative w-3 -mx-1.5 items-center justify-center cursor-col-resize group z-10 shrink-0"
      >
        <div
          className={`w-px h-full transition-colors duration-150 ${
            dragging ? 'bg-accent' : 'bg-border-hairline group-hover:bg-border-strong'
          }`}
        />
        {centerAction && (
          <div
            className="absolute top-1/2 -translate-y-1/2 z-20"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {centerAction}
          </div>
        )}
      </div>

      {centerAction && (
        <div className="flex lg:hidden justify-center -my-2 z-10">{centerAction}</div>
      )}

      <div className="flex flex-col flex-1 min-h-0 min-w-0 lg:pl-2">{right}</div>
    </div>
  );
}
