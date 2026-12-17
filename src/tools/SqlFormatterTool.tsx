import { useState, useMemo, useEffect, useCallback } from 'react';
import { format as formatSql, type SqlLanguage } from 'sql-formatter';
import { Check, ClipboardPaste, Copy } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeEditor } from '../components/ui/CodeEditor';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SplitPane } from '../components/ui/SplitPane';
import { highlightSql } from '../lib/highlight';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { readFromClipboard, useClipboard } from '../hooks/useClipboard';

type DialectOption = 'tsql' | 'postgresql' | 'mysql' | 'sqlite';
type KeywordCaseOption = 'upper' | 'lower';

const DIALECTS: { value: DialectOption; label: string }[] = [
  { value: 'tsql', label: 'SQL Server (T-SQL)' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'sqlite', label: 'SQLite' },
];

const SAMPLE_TSQL = `DECLARE @MinTotal DECIMAL(12, 2) = 250.00; WITH RecentOrders AS (SELECT o.[OrderId], o.[CustomerId], o.[OrderTotal], o.[CreatedAt], ROW_NUMBER() OVER (PARTITION BY o.[CustomerId] ORDER BY o.[CreatedAt] DESC) AS [RowNum] FROM [dbo].[Orders] AS o WITH (NOLOCK) WHERE o.[Status] = N'COMPLETED' AND o.[CreatedAt] >= DATEADD(DAY, -30, GETUTCDATE())) SELECT TOP (50) c.[CustomerId], c.[FullName], c.[Email], r.[OrderId], r.[OrderTotal], r.[CreatedAt] FROM [dbo].[Customers] AS c WITH (NOLOCK) INNER JOIN RecentOrders AS r ON r.[CustomerId] = c.[CustomerId] WHERE r.[RowNum] = 1 AND r.[OrderTotal] >= @MinTotal ORDER BY r.[OrderTotal] DESC, r.[CreatedAt] DESC;`;

export function SqlFormatterTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [dialect, setDialect] = useLocalStorage<DialectOption>('localbench:sql-dialect', 'tsql');
  const [keywordCase, setKeywordCase] = useState<KeywordCaseOption>('upper');
  const [indent, setIndent] = useState<2 | 4>(2);
  const [input, setInput] = useState(SAMPLE_TSQL);
  const { copiedKey, copy } = useClipboard();

  const formatted = useMemo(() => {
    if (!input.trim()) return { ok: true, output: '', error: null as string | null };
    try {
      const output = formatSql(input, {
        language: dialect as SqlLanguage,
        keywordCase,
        tabWidth: indent,
        linesBetweenQueries: 2,
      });
      return { ok: true, output, error: null as string | null };
    } catch (err) {
      return {
        ok: false,
        output: '',
        error: err instanceof Error ? err.message : 'Unable to format SQL query',
      };
    }
  }, [input, dialect, keywordCase, indent]);

  const handleCopy = useCallback(() => {
    if (!formatted.output) return null;
    void copy(formatted.output, 'sql');
    onNotify('Copied formatted SQL');
    return formatted.output;
  }, [formatted.output, copy, onNotify]);

  const handleClear = useCallback(() => setInput(''), []);
  const handleSample = useCallback(() => {
    setDialect('tsql');
    setInput(SAMPLE_TSQL);
    onNotify('Loaded SQL Server (T-SQL) sample query');
  }, [setDialect, onNotify]);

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
        <Button variant="primary" onClick={handleCopy} disabled={!formatted.output}>
          {copiedKey === 'sql' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            'Copy SQL'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, handleSample, handleClear, handleCopy, formatted.output, copiedKey]);

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text !== null) {
      setInput(text);
      onNotify('Pasted SQL from clipboard');
    }
  };

  const outLines = formatted.output ? formatted.output.split('\n').length : 0;

  return (
    <SplitPane
      left={
        <Card
          title="Raw query"
          className="flex-1"
          headerRight={
            <>
              <span className="font-mono text-[12px] text-text-muted tabular-nums">
                {input.length} chars
              </span>
              <Button variant="secondary" size="sm" onClick={handlePaste}>
                <ClipboardPaste className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                Paste
              </Button>
            </>
          }
          footer={
            <div className="flex items-center gap-2 font-mono text-[11px] min-w-0">
              {!input.trim() ? (
                <span className="text-text-muted">Waiting for SQL query</span>
              ) : formatted.ok ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-positive shrink-0" />
                  <span className="text-positive">
                    Formatted for {DIALECTS.find((d) => d.value === dialect)?.label}
                  </span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-negative shrink-0" />
                  <span className="text-negative truncate">{formatted.error}</span>
                </>
              )}
            </div>
          }
        >
          <CodeEditor
            value={input}
            onChange={setInput}
            placeholder="Paste a T-SQL or SQL query..."
            ariaLabel="Raw SQL query"
          />
        </Card>
      }
      right={
        <Card
          className="flex-1"
          headerLeft={
            <select
              value={dialect}
              onChange={(e) => setDialect(e.target.value as DialectOption)}
              aria-label="SQL dialect"
              className="h-7 px-2 rounded-[6px] bg-surface-raised border border-border-hairline text-[12px] font-medium text-text-primary focus:outline-none focus:border-accent cursor-pointer"
            >
              {DIALECTS.map((d) => (
                <option key={d.value} value={d.value} className="bg-surface-card text-text-primary">
                  {d.label}
                </option>
              ))}
            </select>
          }
          headerRight={
            <div className="flex items-center gap-2">
              <SegmentedControl
                size="sm"
                options={[
                  { value: 'upper', label: 'UPPER' },
                  { value: 'lower', label: 'lower' },
                ]}
                value={keywordCase}
                onChange={setKeywordCase}
                ariaLabel="SQL keyword casing"
              />
              <SegmentedControl
                size="sm"
                options={[
                  { value: '2', label: '2 spaces' },
                  { value: '4', label: '4 spaces' },
                ]}
                value={String(indent)}
                onChange={(v) => setIndent(v === '4' ? 4 : 2)}
                ariaLabel="SQL indentation"
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Copy formatted SQL"
                disabled={!formatted.output}
                onClick={handleCopy}
              >
                {copiedKey === 'sql' ? (
                  <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
              </Button>
            </div>
          }
          footer={
            <div className="flex items-center justify-between w-full font-mono text-[11px] text-text-muted tabular-nums">
              <span>{dialect.toUpperCase()} syntax</span>
              <span>
                {outLines} {outLines === 1 ? 'line' : 'lines'}
              </span>
            </div>
          }
        >
          <div className="h-full overflow-auto bg-surface-deep/60">
            <div className="flex min-h-full">
              {formatted.output ? (
                <>
                  <div
                    aria-hidden="true"
                    className="w-11 py-3 pr-2.5 pl-2 text-right font-mono text-[12px] leading-[21px] text-text-muted/70 tabular-nums select-none border-r border-border-hairline bg-surface-deep/80 shrink-0"
                  >
                    {formatted.output.split('\n').map((_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  <pre className="flex-1 min-w-0 p-3 m-0 font-mono text-[13px] leading-[21px] overflow-x-auto overflow-y-hidden">
                    {highlightSql(formatted.output)}
                  </pre>
                </>
              ) : (
                <div className="p-4 font-mono text-[12px] text-text-muted">
                  {formatted.error ?? 'Formatted SQL will appear here'}
                </div>
              )}
            </div>
          </div>
        </Card>
      }
    />
  );
}
