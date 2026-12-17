import { useState, useMemo, useEffect, useCallback } from 'react';
import { Check, ChevronDown, ChevronRight, ClipboardPaste, Copy } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeEditor } from '../components/ui/CodeEditor';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SplitPane } from '../components/ui/SplitPane';
import { highlightJson } from '../lib/highlight';
import { utf8ByteLength } from '../lib/crypto';
import { readFromClipboard, useClipboard } from '../hooks/useClipboard';

type JsonViewMode = 'formatted' | 'tree' | 'minified';

const SAMPLE_JSON = `{"service":"localbench-api","version":"2.4.0","database":{"engine":"sqlserver","host":"db-prod-01.corp.local","port":1433,"encrypt":true,"pool":{"min":2,"max":20}},"features":{"jwtVerify":true,"offlineMode":true,"shortcuts":"windows"},"endpoints":["/health","/metrics","/v2/query"]}`;

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort((a, b) =>
      a.localeCompare(b)
    )) {
      sorted[key] = sortKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

function inspectJsonStats(value: unknown, depth = 0): { keys: number; maxDepth: number } {
  if (Array.isArray(value)) {
    let keys = 0;
    let maxDepth = depth + 1;
    for (const item of value) {
      const sub = inspectJsonStats(item, depth + 1);
      keys += sub.keys;
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth;
    }
    return { keys, maxDepth };
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    let keys = entries.length;
    let maxDepth = depth + 1;
    for (const [, v] of entries) {
      const sub = inspectJsonStats(v, depth + 1);
      keys += sub.keys;
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth;
    }
    return { keys, maxDepth };
  }
  return { keys: 0, maxDepth: depth };
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function JsonTreeNode({ name, value, depth = 0 }: { name?: string; value: unknown; depth?: number }) {
  const [expanded, setExpanded] = useState(depth < 2);
  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === 'object' && !isArray;

  if (!isArray && !isObject) {
    let valClass = 'text-syntax-number';
    let display = String(value);
    if (typeof value === 'string') {
      valClass = 'text-syntax-payload';
      display = JSON.stringify(value);
    } else if (typeof value === 'boolean' || value === null) {
      valClass = 'text-syntax-signature';
    }
    return (
      <div className="flex items-start gap-1.5 py-0.5 font-mono text-[12px] leading-[20px]">
        <span className="w-4 shrink-0" />
        {name !== undefined && (
          <>
            <span className="text-syntax-header">"{name}"</span>
            <span className="text-text-muted">:</span>
          </>
        )}
        <span className={`${valClass} break-all`}>{display}</span>
      </div>
    );
  }

  const entries = isArray
    ? value.map((item, idx) => [String(idx), item] as const)
    : Object.entries(value as Record<string, unknown>);

  return (
    <div className="font-mono text-[12px] leading-[20px]">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center gap-1 py-0.5 text-left hover:bg-surface-raised/50 rounded-[4px] cursor-pointer"
      >
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-text-muted shrink-0" strokeWidth={1.5} />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0" strokeWidth={1.5} />
        )}
        {name !== undefined && (
          <>
            <span className="text-syntax-header">"{name}"</span>
            <span className="text-text-muted mr-1">:</span>
          </>
        )}
        <span className="text-text-muted">
          {isArray ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {expanded && (
        <div className="pl-4 ml-1.5 border-l border-border-hairline">
          {entries.map(([k, v]) => (
            <JsonTreeNode key={k} name={isArray ? undefined : k} value={v} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function JsonFormatterTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [viewMode, setViewMode] = useState<JsonViewMode>('formatted');
  const [indent, setIndent] = useState<2 | 4>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const { copiedKey, copy } = useClipboard();

  const parsed = useMemo(() => {
    if (!input.trim()) {
      return { ok: true, data: undefined as unknown, formatted: '', minified: '', stats: null, error: null as string | null };
    }
    try {
      const rawData = JSON.parse(input);
      const data = sortKeys ? sortKeysDeep(rawData) : rawData;
      const formatted = JSON.stringify(data, null, indent);
      const minified = JSON.stringify(data);
      const stats = inspectJsonStats(data);
      return { ok: true, data, formatted, minified, stats, error: null as string | null };
    } catch (err) {
      return {
        ok: false,
        data: undefined as unknown,
        formatted: '',
        minified: '',
        stats: null,
        error: err instanceof Error ? err.message : 'Invalid JSON',
      };
    }
  }, [input, indent, sortKeys]);

  const activeCopyText = viewMode === 'minified' ? parsed.minified : parsed.formatted;

  const handleCopy = useCallback(() => {
    if (!activeCopyText) return null;
    void copy(activeCopyText, 'formatted');
    onNotify(viewMode === 'minified' ? 'Copied minified JSON' : 'Copied formatted JSON');
    return activeCopyText;
  }, [activeCopyText, viewMode, copy, onNotify]);

  const handleClear = useCallback(() => setInput(''), []);
  const handleSample = useCallback(() => {
    setInput(SAMPLE_JSON);
    onNotify('Loaded sample JSON');
  }, [onNotify]);

  useEffect(() => {
    onRegisterActions({
      copyPrimary: handleCopy,
      clear: handleClear,
      loadSample: handleSample,
    });
  }, [onRegisterActions, handleCopy, handleClear, handleSample]);

  useEffect(() => {
    setHeaderActions(
      <>
        <Button variant="secondary" onClick={handleSample}>
          Sample
        </Button>
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
        <Button variant="primary" onClick={handleCopy} disabled={!activeCopyText}>
          {copiedKey === 'formatted' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : viewMode === 'minified' ? (
            'Copy minified'
          ) : (
            'Copy formatted'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, handleSample, handleClear, handleCopy, activeCopyText, viewMode, copiedKey]);

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text !== null) {
      setInput(text);
      onNotify('Pasted JSON from clipboard');
    }
  };

  const inputBytes = useMemo(() => utf8ByteLength(input), [input]);

  return (
    <SplitPane
      left={
        <Card
          title="Raw JSON"
          className="flex-1"
          headerRight={
            <>
              <span className="font-mono text-[12px] text-text-muted tabular-nums">
                {formatByteSize(inputBytes)}
              </span>
              <Button variant="secondary" size="sm" onClick={handlePaste}>
                <ClipboardPaste className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                Paste
              </Button>
            </>
          }
          footer={
            <div className="flex items-center gap-2 font-mono text-[11px] min-w-0 tabular-nums">
              {!input.trim() ? (
                <span className="text-text-muted">Waiting for JSON input</span>
              ) : parsed.ok && parsed.stats ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-positive shrink-0" />
                  <span className="text-positive truncate">
                    Valid JSON · {parsed.stats.keys} keys · Depth {parsed.stats.maxDepth}
                  </span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-negative shrink-0" />
                  <span className="text-negative truncate">{parsed.error}</span>
                </>
              )}
            </div>
          }
        >
          <CodeEditor
            value={input}
            onChange={setInput}
            placeholder="Paste raw or minified JSON..."
            ariaLabel="Raw JSON input"
          />
        </Card>
      }
      right={
        <Card
          className="flex-1"
          headerLeft={
            <SegmentedControl
              size="sm"
              options={[
                { value: 'formatted', label: 'Formatted' },
                { value: 'tree', label: 'Tree' },
                { value: 'minified', label: 'Minified' },
              ]}
              value={viewMode}
              onChange={setViewMode}
              ariaLabel="JSON output view"
            />
          }
          headerRight={
            <div className="flex items-center gap-2">
              {viewMode === 'formatted' && (
                <SegmentedControl
                  size="sm"
                  options={[
                    { value: '2', label: '2 spaces' },
                    { value: '4', label: '4 spaces' },
                  ]}
                  value={String(indent)}
                  onChange={(v) => setIndent(v === '4' ? 4 : 2)}
                  ariaLabel="JSON indentation"
                />
              )}
              <label className="hidden sm:flex items-center gap-1.5 text-[12px] text-text-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sortKeys}
                  onChange={(e) => setSortKeys(e.target.checked)}
                  className="rounded border-border-strong bg-surface-raised accent-accent"
                />
                <span>Sort keys</span>
              </label>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Copy JSON output"
                disabled={!activeCopyText}
                onClick={handleCopy}
              >
                {copiedKey === 'formatted' ? (
                  <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
              </Button>
            </div>
          }
        >
          {!parsed.ok || parsed.data === undefined ? (
            <div className="p-4 font-mono text-[12px] text-text-muted bg-surface-deep/60 h-full">
              {parsed.error ?? 'Formatted JSON will appear here'}
            </div>
          ) : viewMode === 'tree' ? (
            <div className="p-3 bg-surface-deep/60 h-full overflow-auto">
              <JsonTreeNode value={parsed.data} />
            </div>
          ) : viewMode === 'minified' ? (
            <div className="p-3 bg-surface-deep/60 h-full overflow-auto font-mono text-[13px] leading-[21px] break-all text-text-primary">
              {parsed.minified}
            </div>
          ) : (
            <div className="h-full overflow-auto bg-surface-deep/60">
              <div className="flex min-h-full">
                <div
                  aria-hidden="true"
                  className="w-11 py-3 pr-2.5 pl-2 text-right font-mono text-[12px] leading-[21px] text-text-muted/70 tabular-nums select-none border-r border-border-hairline bg-surface-deep/80 shrink-0"
                >
                  {parsed.formatted.split('\n').map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                <pre className="flex-1 min-w-0 p-3 m-0 font-mono text-[13px] leading-[21px] overflow-x-auto overflow-y-hidden">
                  {highlightJson(parsed.formatted)}
                </pre>
              </div>
            </div>
          )}
        </Card>
      }
    />
  );
}
