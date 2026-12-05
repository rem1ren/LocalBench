import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { diffLines, diffWordsWithSpace, createTwoFilesPatch } from 'diff';
import { ArrowLeftRight, ChevronDown, ChevronUp, ClipboardPaste, Edit3, Eye } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeEditor } from '../components/ui/CodeEditor';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { readFromClipboard, useClipboard } from '../hooks/useClipboard';

type DiffLayout = 'split' | 'unified';
type DiffScreenMode = 'compare' | 'edit';

const SAMPLE_ORIGINAL = `{
  "service": "orders-api",
  "database": {
    "driver": "mssql",
    "host": "sql-prod-01.internal",
    "port": 1433,
    "poolSize": 20,
    "timeoutMs": 5000
  },
  "cache": {
    "enabled": true,
    "ttlSeconds": 300
  },
  "logLevel": "info"
}`;

const SAMPLE_MODIFIED = `{
  "service": "orders-api",
  "database": {
    "driver": "mssql",
    "host": "sql-staging-01.internal",
    "port": 1433,
    "poolSize": 10,
    "timeoutMs": 15000,
    "encrypt": true
  },
  "cache": {
    "enabled": false,
    "ttlSeconds": 60
  },
  "logLevel": "debug"
}`;

interface SplitRow {
  leftNum: number | null;
  rightNum: number | null;
  leftText: string;
  rightText: string;
  leftType: 'equal' | 'removed' | 'empty';
  rightType: 'equal' | 'added' | 'empty';
  changed: boolean;
}

interface UnifiedRow {
  leftNum: number | null;
  rightNum: number | null;
  text: string;
  type: 'equal' | 'added' | 'removed';
}

function splitChunkLines(value: string): string[] {
  const lines = value.split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

export function TextDiffTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [original, setOriginal] = useState(SAMPLE_ORIGINAL);
  const [modified, setModified] = useState(SAMPLE_MODIFIED);
  const [layout, setLayout] = useState<DiffLayout>('split');
  const [screenMode, setScreenMode] = useState<DiffScreenMode>('compare');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [activeChangeIdx, setActiveChangeIdx] = useState(0);
  const diffScrollRef = useRef<HTMLDivElement>(null);
  const { copy } = useClipboard();

  const diffData = useMemo(() => {
    const chunks = diffLines(original, modified, { ignoreWhitespace });
    const splitRows: SplitRow[] = [];
    const unifiedRows: UnifiedRow[] = [];
    let leftLine = 1;
    let rightLine = 1;
    let additions = 0;
    let deletions = 0;
    let unchanged = 0;

    let i = 0;
    while (i < chunks.length) {
      const chunk = chunks[i];
      if (!chunk.added && !chunk.removed) {
        const lines = splitChunkLines(chunk.value);
        for (const line of lines) {
          splitRows.push({
            leftNum: leftLine,
            rightNum: rightLine,
            leftText: line,
            rightText: line,
            leftType: 'equal',
            rightType: 'equal',
            changed: false,
          });
          unifiedRows.push({ leftNum: leftLine, rightNum: rightLine, text: line, type: 'equal' });
          leftLine++;
          rightLine++;
          unchanged++;
        }
        i++;
      } else if (chunk.removed && chunks[i + 1]?.added) {
        const remLines = splitChunkLines(chunk.value);
        const addLines = splitChunkLines(chunks[i + 1].value);
        const maxLen = Math.max(remLines.length, addLines.length);
        deletions += remLines.length;
        additions += addLines.length;

        for (const line of remLines) {
          unifiedRows.push({ leftNum: leftLine, rightNum: null, text: line, type: 'removed' });
          leftLine++;
        }
        for (const line of addLines) {
          unifiedRows.push({ leftNum: null, rightNum: rightLine, text: line, type: 'added' });
          rightLine++;
        }

        // Reset line counters for split alignment
        let lNum = leftLine - remLines.length;
        let rNum = rightLine - addLines.length;
        for (let k = 0; k < maxLen; k++) {
          const hasL = k < remLines.length;
          const hasR = k < addLines.length;
          splitRows.push({
            leftNum: hasL ? lNum++ : null,
            rightNum: hasR ? rNum++ : null,
            leftText: hasL ? remLines[k] : '',
            rightText: hasR ? addLines[k] : '',
            leftType: hasL ? 'removed' : 'empty',
            rightType: hasR ? 'added' : 'empty',
            changed: true,
          });
        }
        i += 2;
      } else if (chunk.removed) {
        const lines = splitChunkLines(chunk.value);
        deletions += lines.length;
        for (const line of lines) {
          splitRows.push({
            leftNum: leftLine,
            rightNum: null,
            leftText: line,
            rightText: '',
            leftType: 'removed',
            rightType: 'empty',
            changed: true,
          });
          unifiedRows.push({ leftNum: leftLine, rightNum: null, text: line, type: 'removed' });
          leftLine++;
        }
        i++;
      } else {
        const lines = splitChunkLines(chunk.value);
        additions += lines.length;
        for (const line of lines) {
          splitRows.push({
            leftNum: null,
            rightNum: rightLine,
            leftText: '',
            rightText: line,
            leftType: 'empty',
            rightType: 'added',
            changed: true,
          });
          unifiedRows.push({ leftNum: null, rightNum: rightLine, text: line, type: 'added' });
          rightLine++;
        }
        i++;
      }
    }

    const changeRowIndices =
      layout === 'split'
        ? splitRows.reduce<number[]>((acc, r, idx) => (r.changed ? [...acc, idx] : acc), [])
        : unifiedRows.reduce<number[]>((acc, r, idx) => (r.type !== 'equal' ? [...acc, idx] : acc), []);

    return { splitRows, unifiedRows, additions, deletions, unchanged, changeRowIndices };
  }, [original, modified, ignoreWhitespace, layout]);

  const jumpToChange = useCallback(
    (delta: 1 | -1) => {
      const indices = diffData.changeRowIndices;
      if (indices.length === 0) return;
      const next = (activeChangeIdx + delta + indices.length) % indices.length;
      setActiveChangeIdx(next);
      const rowIdx = indices[next];
      const el = diffScrollRef.current?.querySelector<HTMLElement>(`[data-diff-row="${rowIdx}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
    [diffData.changeRowIndices, activeChangeIdx]
  );

  const handleCopyPatch = useCallback(() => {
    const patch = createTwoFilesPatch('original', 'modified', original, modified);
    void copy(patch, 'patch');
    onNotify('Copied unified diff patch');
    return patch;
  }, [original, modified, copy, onNotify]);

  const handleClear = useCallback(() => {
    setOriginal('');
    setModified('');
    setScreenMode('edit');
  }, []);

  const handleSwap = useCallback(() => {
    setOriginal(modified);
    setModified(original);
    onNotify('Swapped original and modified text');
  }, [original, modified, onNotify]);

  useEffect(() => {
    onRegisterActions({
      copyPrimary: handleCopyPatch,
      clear: handleClear,
      loadSample: () => {
        setOriginal(SAMPLE_ORIGINAL);
        setModified(SAMPLE_MODIFIED);
        setScreenMode('compare');
      },
    });
  }, [onRegisterActions, handleCopyPatch, handleClear]);

  useEffect(() => {
    setHeaderActions(
      <>
        <SegmentedControl
          options={[
            { value: 'compare', label: 'Diff' },
            { value: 'edit', label: 'Edit inputs' },
          ]}
          value={screenMode}
          onChange={setScreenMode}
          ariaLabel="Diff or edit mode"
        />
        {screenMode === 'compare' && (
          <SegmentedControl
            options={[
              { value: 'split', label: 'Split' },
              { value: 'unified', label: 'Unified' },
            ]}
            value={layout}
            onChange={setLayout}
            ariaLabel="Diff view layout"
          />
        )}
        <label className="hidden xl:flex items-center gap-1.5 text-[12px] text-text-secondary cursor-pointer select-none px-1">
          <input
            type="checkbox"
            checked={ignoreWhitespace}
            onChange={(e) => setIgnoreWhitespace(e.target.checked)}
            className="rounded border-border-strong bg-surface-raised accent-accent"
          />
          <span>Ignore whitespace</span>
        </label>
        <Button variant="secondary" onClick={handleSwap}>
          <ArrowLeftRight className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
          Swap
        </Button>
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
      </>
    );
  }, [setHeaderActions, screenMode, layout, ignoreWhitespace, handleSwap, handleClear]);

  const renderInlineWords = (left: string, right: string, side: 'left' | 'right') => {
    const parts = diffWordsWithSpace(left, right);
    return parts.map((p, idx) => {
      if (side === 'left') {
        if (p.added) return null;
        return (
          <span
            key={idx}
            style={p.removed ? { backgroundColor: 'var(--diff-del-word)' } : undefined}
            className={p.removed ? 'rounded-[2px]' : undefined}
          >
            {p.value}
          </span>
        );
      }
      if (p.removed) return null;
      return (
        <span
          key={idx}
          style={p.added ? { backgroundColor: 'var(--diff-add-word)' } : undefined}
          className={p.added ? 'rounded-[2px]' : undefined}
        >
          {p.value}
        </span>
      );
    });
  };

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0">
      {/* Compact stats bar */}
      <div className="px-4 py-2 rounded-card bg-surface-card border border-border-hairline flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-4 font-mono text-[12px] tabular-nums">
          <span className="text-positive">+{diffData.additions} additions</span>
          <span className="text-negative">-{diffData.deletions} deletions</span>
          <span className="text-text-muted">{diffData.unchanged} unchanged</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setScreenMode((m) => (m === 'compare' ? 'edit' : 'compare'))}
          >
            {screenMode === 'compare' ? (
              <>
                <Edit3 className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                Edit text
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                View diff
              </>
            )}
          </Button>
          {screenMode === 'compare' && (
            <div className="flex items-center gap-1">
              <Button
                variant="secondary"
                size="icon"
                aria-label="Previous change"
                disabled={diffData.changeRowIndices.length === 0}
                onClick={() => jumpToChange(-1)}
              >
                <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Next change"
                disabled={diffData.changeRowIndices.length === 0}
                onClick={() => jumpToChange(1)}
              >
                <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
              </Button>
            </div>
          )}
        </div>
      </div>

      {screenMode === 'edit' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 min-h-0">
          <Card
            title="Original"
            className="flex-1"
            headerRight={
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const text = await readFromClipboard();
                  if (text !== null) setOriginal(text);
                }}
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                Paste
              </Button>
            }
          >
            <CodeEditor
              value={original}
              onChange={setOriginal}
              placeholder="Paste original text..."
              ariaLabel="Original text"
              wrapLines={false}
            />
          </Card>
          <Card
            title="Modified"
            className="flex-1"
            headerRight={
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const text = await readFromClipboard();
                  if (text !== null) setModified(text);
                }}
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                Paste
              </Button>
            }
          >
            <CodeEditor
              value={modified}
              onChange={setModified}
              placeholder="Paste modified text..."
              ariaLabel="Modified text"
              wrapLines={false}
            />
          </Card>
        </div>
      ) : (
        <Card className="flex-1" bodyClassName="flex flex-col min-h-0">
          {/* Split header row */}
          <div
            className={`grid ${
              layout === 'split' ? 'grid-cols-2 divide-x divide-border-hairline' : 'grid-cols-1'
            } border-b border-border-hairline bg-surface-card shrink-0`}
          >
            <div className="h-9 px-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-[13px] font-medium text-text-primary">Original</h2>
                <span className="font-mono text-[11px] text-text-muted truncate">config.prod.json</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  const text = await readFromClipboard();
                  if (text !== null) {
                    setOriginal(text);
                    onNotify('Pasted original text');
                  }
                }}
              >
                Paste
              </Button>
            </div>
            {layout === 'split' && (
              <div className="h-9 px-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-[13px] font-medium text-text-primary">Modified</h2>
                  <span className="font-mono text-[11px] text-text-muted truncate">
                    config.staging.json
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    const text = await readFromClipboard();
                    if (text !== null) {
                      setModified(text);
                      onNotify('Pasted modified text');
                    }
                  }}
                >
                  Paste
                </Button>
              </div>
            )}
          </div>

          {/* Diff lines */}
          <div ref={diffScrollRef} className="flex-1 overflow-auto bg-surface-deep/60 font-mono text-[12.5px] leading-[21px]">
            {layout === 'split' ? (
              <div className="min-w-[640px]">
                {diffData.splitRows.map((row, idx) => {
                  const bothChanged = row.leftType === 'removed' && row.rightType === 'added';
                  return (
                    <div
                      key={idx}
                      data-diff-row={idx}
                      className="grid grid-cols-2 divide-x divide-border-hairline"
                    >
                      <div
                        className="flex min-w-0"
                        style={
                          row.leftType === 'removed'
                            ? { backgroundColor: 'var(--diff-del-bg)' }
                            : undefined
                        }
                      >
                        <span className="w-10 px-2 text-right text-text-muted/70 tabular-nums select-none border-r border-border-hairline shrink-0">
                          {row.leftNum ?? ''}
                        </span>
                        <span
                          className={`w-5 text-center select-none shrink-0 ${
                            row.leftType === 'removed' ? 'text-negative' : 'text-text-muted/40'
                          }`}
                        >
                          {row.leftType === 'removed' ? '-' : ''}
                        </span>
                        <span className="flex-1 pr-3 whitespace-pre overflow-x-hidden text-ellipsis">
                          {bothChanged
                            ? renderInlineWords(row.leftText, row.rightText, 'left')
                            : row.leftText || '\u00A0'}
                        </span>
                      </div>

                      <div
                        className="flex min-w-0"
                        style={
                          row.rightType === 'added'
                            ? { backgroundColor: 'var(--diff-add-bg)' }
                            : undefined
                        }
                      >
                        <span className="w-10 px-2 text-right text-text-muted/70 tabular-nums select-none border-r border-border-hairline shrink-0">
                          {row.rightNum ?? ''}
                        </span>
                        <span
                          className={`w-5 text-center select-none shrink-0 ${
                            row.rightType === 'added' ? 'text-positive' : 'text-text-muted/40'
                          }`}
                        >
                          {row.rightType === 'added' ? '+' : ''}
                        </span>
                        <span className="flex-1 pr-3 whitespace-pre overflow-x-hidden text-ellipsis">
                          {bothChanged
                            ? renderInlineWords(row.leftText, row.rightText, 'right')
                            : row.rightText || '\u00A0'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div>
                {diffData.unifiedRows.map((row, idx) => (
                  <div
                    key={idx}
                    data-diff-row={idx}
                    className="flex min-w-0"
                    style={
                      row.type === 'added'
                        ? { backgroundColor: 'var(--diff-add-bg)' }
                        : row.type === 'removed'
                          ? { backgroundColor: 'var(--diff-del-bg)' }
                          : undefined
                    }
                  >
                    <span className="w-10 px-2 text-right text-text-muted/70 tabular-nums select-none border-r border-border-hairline shrink-0">
                      {row.leftNum ?? ''}
                    </span>
                    <span className="w-10 px-2 text-right text-text-muted/70 tabular-nums select-none border-r border-border-hairline shrink-0">
                      {row.rightNum ?? ''}
                    </span>
                    <span
                      className={`w-6 text-center select-none shrink-0 ${
                        row.type === 'added'
                          ? 'text-positive'
                          : row.type === 'removed'
                            ? 'text-negative'
                            : 'text-text-muted/40'
                      }`}
                    >
                      {row.type === 'added' ? '+' : row.type === 'removed' ? '-' : ' '}
                    </span>
                    <span className="flex-1 pr-3 whitespace-pre">{row.text || '\u00A0'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
