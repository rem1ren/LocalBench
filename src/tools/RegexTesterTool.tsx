import { useState, useMemo, useEffect, useCallback, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronRight, ClipboardPaste, Copy } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeEditor } from '../components/ui/CodeEditor';
import { SplitPane } from '../components/ui/SplitPane';
import { readFromClipboard, useClipboard } from '../hooks/useClipboard';

const ALL_FLAGS = ['g', 'i', 'm', 's', 'u'] as const;
type RegexFlag = (typeof ALL_FLAGS)[number];

const SAMPLE_PATTERN = '(?<env>prod|stg)-svc-(?<id>\\d{3})';
const SAMPLE_TEXT = `2026-12-05T03:01:12Z INFO  deploy target=prod-svc-402 status=healthy latency=14ms
2026-12-05T03:01:18Z WARN  retry  target=stg-svc-108 attempt=2
2026-12-05T03:01:24Z INFO  health target=dev-svc-099 skipped=true
2026-12-05T03:01:29Z INFO  deploy target=prod-svc-715 status=healthy latency=11ms`;
const SAMPLE_REPLACE = '[$<env>] service #$2';

interface MatchEntry {
  index: number;
  start: number;
  end: number;
  text: string;
  groups: string[];
  namedGroups: Record<string, string>;
}

const MAX_MATCHES = 500;

export function RegexTesterTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [pattern, setPattern] = useState(SAMPLE_PATTERN);
  const [flags, setFlags] = useState<RegexFlag[]>(['g']);
  const [testText, setTestText] = useState(SAMPLE_TEXT);
  const [replaceExpr, setReplaceExpr] = useState(SAMPLE_REPLACE);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);
  const { copiedKey, copy } = useClipboard();

  const flagString = flags.join('');

  const execution = useMemo(() => {
    if (!pattern) {
      return {
        valid: true,
        error: null as string | null,
        matches: [] as MatchEntry[],
        elapsedMs: 0,
        replaced: testText,
        truncated: false,
      };
    }

    const t0 = performance.now();
    try {
      const re = new RegExp(pattern, flagString);
      const matches: MatchEntry[] = [];
      let truncated = false;

      if (re.global) {
        let m: RegExpExecArray | null;
        while ((m = re.exec(testText)) !== null) {
          matches.push({
            index: matches.length,
            start: m.index,
            end: m.index + m[0].length,
            text: m[0],
            groups: m.slice(1).map((g) => g ?? ''),
            namedGroups: m.groups ? { ...m.groups } : {},
          });
          if (m[0].length === 0) re.lastIndex++;
          if (matches.length >= MAX_MATCHES) {
            truncated = true;
            break;
          }
        }
      } else {
        const m = re.exec(testText);
        if (m) {
          matches.push({
            index: 0,
            start: m.index,
            end: m.index + m[0].length,
            text: m[0],
            groups: m.slice(1).map((g) => g ?? ''),
            namedGroups: m.groups ? { ...m.groups } : {},
          });
        }
      }

      const replaced = testText.replace(new RegExp(pattern, flagString), replaceExpr);
      const elapsedMs = performance.now() - t0;

      return { valid: true, error: null as string | null, matches, elapsedMs, replaced, truncated };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : 'Invalid regular expression',
        matches: [] as MatchEntry[],
        elapsedMs: performance.now() - t0,
        replaced: testText,
        truncated: false,
      };
    }
  }, [pattern, flagString, testText, replaceExpr]);

  const toggleFlag = (f: RegexFlag) => {
    setFlags((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  };

  const renderHighlightedTestString = useCallback(
    (value: string): ReactNode => {
      if (!execution.valid || execution.matches.length === 0) {
        return <span className="text-text-primary">{value}</span>;
      }
      const nodes: ReactNode[] = [];
      let cursor = 0;
      for (const m of execution.matches) {
        if (m.start > cursor) {
          nodes.push(
            <span key={`t-${cursor}`} className="text-text-primary">
              {value.slice(cursor, m.start)}
            </span>
          );
        }
        const matchSlice = value.slice(m.start, m.end);
        nodes.push(
          <mark
            key={`m-${m.index}`}
            className="rounded-[2px] text-text-primary bg-accent/20 outline outline-1 outline-accent/45"
          >
            {matchSlice || '\u200B'}
          </mark>
        );
        cursor = Math.max(cursor, m.end);
      }
      if (cursor < value.length) {
        nodes.push(
          <span key={`t-end`} className="text-text-primary">
            {value.slice(cursor)}
          </span>
        );
      }
      return nodes;
    },
    [execution]
  );

  const handleCopyPattern = useCallback(() => {
    if (!pattern) return null;
    const literal = `/${pattern}/${flagString}`;
    void copy(literal, 'pattern');
    onNotify('Copied regex literal');
    return literal;
  }, [pattern, flagString, copy, onNotify]);

  const handleClear = useCallback(() => {
    setPattern('');
    setTestText('');
    setReplaceExpr('');
  }, []);

  const handleSample = useCallback(() => {
    setPattern(SAMPLE_PATTERN);
    setFlags(['g']);
    setTestText(SAMPLE_TEXT);
    setReplaceExpr(SAMPLE_REPLACE);
    setExpandedIdx(0);
    onNotify('Loaded sample regex and log lines');
  }, [onNotify]);

  useEffect(() => {
    onRegisterActions({
      copyPrimary: handleCopyPattern,
      clear: handleClear,
      loadSample: handleSample,
    });
  }, [onRegisterActions, handleCopyPattern, handleClear, handleSample]);

  useEffect(() => {
    setHeaderActions(
      <>
        <Button variant="secondary" onClick={handleSample}>
          Sample
        </Button>
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
        <Button variant="primary" onClick={handleCopyPattern} disabled={!pattern}>
          {copiedKey === 'pattern' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            'Copy pattern'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, handleSample, handleClear, handleCopyPattern, pattern, copiedKey]);

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text !== null) {
      setTestText(text);
      onNotify('Pasted test string');
    }
  };

  const lineCount = testText ? testText.split('\n').length : 0;

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      {/* Full-width Pattern Bar Card */}
      <Card bodyClassName="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center flex-1 min-w-[240px] gap-1.5 font-mono text-[14px]">
          <span className="text-text-muted select-none">/</span>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="Enter regular expression..."
            aria-label="Regular expression pattern"
            spellCheck={false}
            className="flex-1 min-w-0 bg-transparent text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <span className="text-text-muted select-none">/</span>
          <div className="flex items-center gap-0.5 ml-1" role="group" aria-label="Regex flags">
            {ALL_FLAGS.map((f) => {
              const active = flags.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => toggleFlag(f)}
                  aria-pressed={active}
                  title={`Toggle flag "${f}"`}
                  className={`h-6 w-6 rounded-[4px] font-mono text-[12px] transition-colors duration-100 cursor-pointer ${
                    active
                      ? 'bg-surface-raised text-accent border border-accent/40'
                      : 'text-text-muted hover:text-text-secondary hover:bg-surface-raised/60 border border-transparent'
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        <div className="font-mono text-[12px] tabular-nums shrink-0">
          {!execution.valid ? (
            <span className="text-negative">{execution.error}</span>
          ) : (
            <span className={execution.matches.length > 0 ? 'text-positive' : 'text-text-muted'}>
              {execution.matches.length}
              {execution.truncated ? '+' : ''}{' '}
              {execution.matches.length === 1 ? 'match' : 'matches'} ·{' '}
              {execution.elapsedMs.toFixed(1)}ms
            </span>
          )}
        </div>
      </Card>

      {/* 50/50 split workbench */}
      <SplitPane
        left={
          <Card
            title="Test string"
            className="flex-1"
            headerRight={
              <>
                <span className="font-mono text-[12px] text-text-muted tabular-nums">
                  {lineCount} {lineCount === 1 ? 'line' : 'lines'}
                </span>
                <Button variant="secondary" size="sm" onClick={handlePaste}>
                  <ClipboardPaste className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                  Paste
                </Button>
              </>
            }
          >
            <CodeEditor
              value={testText}
              onChange={setTestText}
              placeholder="Paste sample text or logs to test..."
              ariaLabel="Regex test string"
              renderOverlay={renderHighlightedTestString}
              wrapLines={false}
            />
          </Card>
        }
        right={
          <div className="flex flex-col gap-3 flex-1 min-h-0">
            <Card
              title="Match details"
              className="flex-1 min-h-[160px]"
              headerRight={
                <span className="font-mono text-[12px] text-text-muted tabular-nums">
                  {execution.matches.length} found
                </span>
              }
              bodyClassName="overflow-y-auto divide-y divide-border-hairline"
            >
              {execution.matches.length === 0 ? (
                <div className="p-4 font-mono text-[12px] text-text-muted">
                  {execution.valid ? 'No matches in test string' : 'Fix pattern syntax to inspect matches'}
                </div>
              ) : (
                execution.matches.map((m) => {
                  const isOpen = expandedIdx === m.index;
                  const namedEntries = Object.entries(m.namedGroups);
                  return (
                    <div key={m.index} className="text-[12px]">
                      <button
                        type="button"
                        onClick={() => setExpandedIdx(isOpen ? null : m.index)}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-surface-raised/40 transition-colors duration-100 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-text-muted shrink-0" strokeWidth={1.5} />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0" strokeWidth={1.5} />
                          )}
                          <span className="font-mono text-text-muted tabular-nums shrink-0">
                            #{m.index + 1}
                          </span>
                          <span className="font-mono text-syntax-payload truncate">{m.text}</span>
                        </div>
                        <span className="font-mono text-[11px] text-text-muted tabular-nums shrink-0">
                          {m.start}–{m.end}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="px-4 pb-3 pt-1 pl-9 space-y-1.5 bg-surface-deep/50 font-mono text-[12px]">
                          {namedEntries.length > 0 && (
                            <div className="space-y-1">
                              {namedEntries.map(([gName, gVal]) => (
                                <div key={gName} className="flex items-center gap-2">
                                  <span className="text-syntax-header">{gName}:</span>
                                  <span className="text-syntax-signature">{gVal}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {namedEntries.length === 0 && m.groups.length > 0 && (
                            <div className="space-y-1">
                              {m.groups.map((gVal, gi) => (
                                <div key={gi} className="flex items-center gap-2">
                                  <span className="text-text-muted">Group {gi + 1}:</span>
                                  <span className="text-syntax-signature">{gVal}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {namedEntries.length === 0 && m.groups.length === 0 && (
                            <div className="text-text-muted text-[11px]">No capture groups</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </Card>

            <Card
              title="Replace preview"
              className="shrink-0"
              headerRight={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Copy replaced output"
                  disabled={!execution.replaced}
                  onClick={() => {
                    void copy(execution.replaced, 'replaced');
                    onNotify('Copied replace preview');
                  }}
                >
                  {copiedKey === 'replaced' ? (
                    <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                </Button>
              }
              bodyClassName="p-3 space-y-2.5"
            >
              <input
                type="text"
                value={replaceExpr}
                onChange={(e) => setReplaceExpr(e.target.value)}
                placeholder="Replacement template (e.g. [$<env>] #$2)..."
                aria-label="Replacement template"
                className="w-full h-8 px-2.5 rounded-control bg-surface-raised border border-border-hairline font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
              <pre className="p-2.5 m-0 rounded-control bg-surface-deep border border-border-hairline font-mono text-[12px] leading-[19px] text-text-secondary max-h-[150px] overflow-auto whitespace-pre">
                {execution.replaced || 'Replaced output will appear here'}
              </pre>
            </Card>
          </div>
        }
      />
    </div>
  );
}
