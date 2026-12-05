import { useState, useMemo, useEffect, useCallback } from 'react';
import { Check, Copy, Minus, Plus, RefreshCw } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SplitPane } from '../components/ui/SplitPane';
import { generateIds, inspectIdentifier, type IdKind } from '../lib/ids';
import { useClipboard } from '../hooks/useClipboard';

const ID_OPTIONS: { value: IdKind; label: string }[] = [
  { value: 'uuid-v4', label: 'UUID v4' },
  { value: 'uuid-v7', label: 'UUID v7' },
  { value: 'ulid', label: 'ULID' },
  { value: 'nanoid', label: 'NanoID' },
];

export function UuidUlidTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [kind, setKind] = useState<IdKind>('uuid-v7');
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [removeHyphens, setRemoveHyphens] = useState(false);
  const [ids, setIds] = useState<string[]>(() => generateIds('uuid-v7', 5));
  const [inspectInput, setInspectInput] = useState(() => ids[0] ?? '');
  const { copiedKey, copy } = useClipboard();

  const regenerate = useCallback(
    (
      nextKind = kind,
      nextCount = count,
      nextUpper = uppercase,
      nextNoHyphens = removeHyphens
    ) => {
      const generated = generateIds(nextKind, nextCount, {
        uppercase: nextUpper,
        removeHyphens: nextNoHyphens,
      });
      setIds(generated);
      if (generated[0] && (nextKind === 'uuid-v4' || nextKind === 'uuid-v7' || nextKind === 'ulid')) {
        setInspectInput(generated[0]);
      }
    },
    [kind, count, uppercase, removeHyphens]
  );

  useEffect(() => {
    regenerate(kind, count, uppercase, removeHyphens);
  }, [kind, count, uppercase, removeHyphens, regenerate]);

  const inspected = useMemo(() => inspectIdentifier(inspectInput), [inspectInput]);

  const handleCopyAll = useCallback(() => {
    if (ids.length === 0) return null;
    const text = ids.join('\n');
    void copy(text, 'all');
    onNotify(`Copied ${ids.length} identifiers`);
    return text;
  }, [ids, copy, onNotify]);

  const handleClear = useCallback(() => {
    setInspectInput('');
  }, []);

  useEffect(() => {
    onRegisterActions({
      copyPrimary: handleCopyAll,
      clear: handleClear,
      loadSample: () => regenerate(),
    });
  }, [onRegisterActions, handleCopyAll, handleClear, regenerate]);

  useEffect(() => {
    setHeaderActions(
      <>
        <Button variant="secondary" onClick={() => regenerate()}>
          <RefreshCw className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
          Regenerate
        </Button>
        <Button variant="primary" onClick={handleCopyAll}>
          {copiedKey === 'all' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            'Copy all'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, regenerate, handleCopyAll, copiedKey]);

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      {/* Compact control bar */}
      <Card bodyClassName="px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <SegmentedControl
            options={ID_OPTIONS}
            value={kind}
            onChange={setKind}
            ariaLabel="Identifier type"
          />

          <div className="flex items-center gap-2">
            <span className="text-[12px] text-text-muted">Quantity</span>
            <div className="inline-flex items-center h-8 rounded-control bg-surface-deep border border-border-hairline">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setCount((c) => Math.max(1, c - 1))}
                className="h-full w-7 flex items-center justify-center text-text-muted hover:text-text-primary cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <input
                type="number"
                min={1}
                max={50}
                value={count}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) setCount(Math.max(1, Math.min(50, n)));
                }}
                aria-label="Number of identifiers"
                className="w-10 text-center bg-transparent font-mono text-[12px] text-text-primary tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setCount((c) => Math.min(50, c + 1))}
                className="h-full w-7 flex items-center justify-center text-text-muted hover:text-text-primary cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[12px] text-text-secondary">
          <label
            className={`flex items-center gap-1.5 select-none ${
              kind === 'nanoid' ? 'opacity-40 pointer-events-none' : 'cursor-pointer'
            }`}
          >
            <input
              type="checkbox"
              checked={uppercase}
              disabled={kind === 'nanoid'}
              onChange={(e) => setUppercase(e.target.checked)}
              className="rounded border-border-strong bg-surface-raised accent-accent"
            />
            <span>Uppercase</span>
          </label>
          <label
            className={`flex items-center gap-1.5 select-none ${
              kind === 'ulid' || kind === 'nanoid' ? 'opacity-40 pointer-events-none' : 'cursor-pointer'
            }`}
          >
            <input
              type="checkbox"
              checked={removeHyphens}
              disabled={kind === 'ulid' || kind === 'nanoid'}
              onChange={(e) => setRemoveHyphens(e.target.checked)}
              className="rounded border-border-strong bg-surface-raised accent-accent"
            />
            <span>Remove hyphens</span>
          </label>
        </div>
      </Card>

      {/* 60/40 workbench */}
      <SplitPane
        initialRatio={58}
        left={
          <Card
            title="Generated identifiers"
            className="flex-1"
            headerRight={
              <span className="font-mono text-[12px] text-text-muted tabular-nums">
                {ids.length} {ids.length === 1 ? 'item' : 'items'}
              </span>
            }
            bodyClassName="overflow-y-auto divide-y divide-border-hairline"
          >
            {ids.map((id, idx) => {
              const rowKey = `id-${idx}`;
              const isSelected = inspectInput.trim().toLowerCase() === id.toLowerCase();
              return (
                <div
                  key={`${id}-${idx}`}
                  onClick={() => setInspectInput(id)}
                  className={`px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors duration-100 ${
                    isSelected ? 'bg-surface-raised/80' : 'hover:bg-surface-raised/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 font-mono text-[11px] text-text-muted text-right tabular-nums shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-mono text-[13px] text-text-primary tabular-nums truncate">
                      {id}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Copy identifier ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      void copy(id, rowKey);
                      onNotify('Copied identifier');
                    }}
                  >
                    {copiedKey === rowKey ? (
                      <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                    ) : (
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                    )}
                  </Button>
                </div>
              );
            })}
          </Card>
        }
        right={
          <Card
            title="Inspect identifier"
            className="flex-1"
            bodyClassName="p-4 flex flex-col gap-4 overflow-y-auto"
          >
            <div>
              <label htmlFor="inspect-id-input" className="block text-[12px] text-text-muted mb-1.5">
                UUID or ULID value
              </label>
              <input
                id="inspect-id-input"
                type="text"
                value={inspectInput}
                onChange={(e) => setInspectInput(e.target.value)}
                placeholder="Paste any UUID or ULID..."
                className="w-full h-9 px-3 rounded-control bg-surface-deep border border-border-hairline font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent tabular-nums"
              />
            </div>

            {inspected.valid ? (
              <>
                <dl className="divide-y divide-border-hairline border border-border-hairline rounded-control bg-surface-deep/50">
                  <div className="px-3 py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[12px] text-text-muted">Version</dt>
                    <dd className="font-mono text-[12px] text-text-primary text-right">
                      {inspected.versionLabel}
                    </dd>
                  </div>
                  <div className="px-3 py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[12px] text-text-muted">Variant</dt>
                    <dd className="font-mono text-[12px] text-text-secondary text-right">
                      {inspected.variantLabel}
                    </dd>
                  </div>
                  <div className="px-3 py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[12px] text-text-muted">Embedded timestamp</dt>
                    <dd className="font-mono text-[12px] text-positive tabular-nums text-right">
                      {inspected.timestampDisplay ?? 'None (random)'}
                    </dd>
                  </div>
                  <div className="px-3 py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-[12px] text-text-muted">Random entropy</dt>
                    <dd className="font-mono text-[12px] text-text-secondary tabular-nums text-right">
                      {inspected.entropyBits !== null ? `${inspected.entropyBits} bits` : '—'}
                    </dd>
                  </div>
                </dl>

                {inspected.segments.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[12px] text-text-muted">Bit layout (128-bit)</div>
                    <div className="h-2.5 w-full rounded-[4px] overflow-hidden flex gap-px bg-surface-deep">
                      {inspected.segments.map((seg) => (
                        <div
                          key={seg.label}
                          style={{ width: `${(seg.bits / 128) * 100}%` }}
                          className={seg.colorClass}
                          title={seg.label}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-text-muted">
                      {inspected.segments.map((seg) => (
                        <span key={seg.label} className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-[2px] ${seg.colorClass}`} />
                          {seg.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="p-3 rounded-control border border-border-hairline bg-surface-deep/50 font-mono text-[12px] text-text-muted">
                {inspected.error}
              </div>
            )}
          </Card>
        }
      />
    </div>
  );
}
