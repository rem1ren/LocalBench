import { useState, useMemo, useEffect, useCallback } from 'react';
import yaml from 'js-yaml';
import { parse as parseToml, stringify as stringifyToml } from 'smol-toml';
import { ArrowLeftRight, Check, ClipboardPaste, Copy } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeEditor } from '../components/ui/CodeEditor';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SplitPane } from '../components/ui/SplitPane';
import { highlightJson, highlightToml, highlightYaml } from '../lib/highlight';
import { readFromClipboard, useClipboard } from '../hooks/useClipboard';

type DataFormat = 'json' | 'yaml' | 'toml';

const FORMAT_OPTIONS: { value: DataFormat; label: string }[] = [
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'toml', label: 'TOML' },
];

const SAMPLE_JSON = JSON.stringify(
  {
    service: 'billing-worker',
    environment: 'production',
    port: 8080,
    tls: true,
    database: {
      driver: 'mssql',
      host: 'sql-prod-01.internal',
      port: 1433,
      pool_max: 25,
    },
    retries: {
      max_attempts: 4,
      backoff_ms: 250,
    },
    tags: ['payments', 'pci', 'v2'],
  },
  null,
  2
);

function parseData(raw: string, format: DataFormat): unknown {
  if (format === 'json') return JSON.parse(raw);
  if (format === 'yaml') return yaml.load(raw);
  return parseToml(raw);
}

function serializeData(data: unknown, format: DataFormat, indent: 2 | 4): string {
  if (format === 'json') return JSON.stringify(data, null, indent);
  if (format === 'yaml') {
    return yaml.dump(data, { indent, lineWidth: 100, noRefs: true }).trimEnd();
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('TOML requires a top-level table (object)');
  }
  return stringifyToml(data as Record<string, unknown>).trimEnd();
}

export function JsonToYamlTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [sourceFormat, setSourceFormat] = useState<DataFormat>('json');
  const [targetFormat, setTargetFormat] = useState<DataFormat>('yaml');
  const [indent, setIndent] = useState<2 | 4>(2);
  const [input, setInput] = useState(SAMPLE_JSON);
  const { copiedKey, copy } = useClipboard();

  const conversion = useMemo(() => {
    if (!input.trim()) {
      return { ok: true, output: '', error: null as string | null };
    }
    try {
      const parsed = parseData(input, sourceFormat);
      const output = serializeData(parsed, targetFormat, indent);
      return { ok: true, output, error: null as string | null };
    } catch (err) {
      return {
        ok: false,
        output: '',
        error: err instanceof Error ? err.message : 'Conversion failed',
      };
    }
  }, [input, sourceFormat, targetFormat, indent]);

  const handleCopy = useCallback(() => {
    if (!conversion.output) return null;
    void copy(conversion.output, 'output');
    onNotify(`Copied ${targetFormat.toUpperCase()} output`);
    return conversion.output;
  }, [conversion.output, targetFormat, copy, onNotify]);

  const handleClear = useCallback(() => setInput(''), []);

  const handleSample = useCallback(() => {
    setSourceFormat('json');
    setTargetFormat('yaml');
    setInput(SAMPLE_JSON);
    onNotify('Loaded sample config');
  }, [onNotify]);

  const handleSwap = useCallback(() => {
    const nextSource = targetFormat;
    const nextTarget = sourceFormat;
    if (conversion.ok && conversion.output) {
      setInput(conversion.output);
    }
    setSourceFormat(nextSource);
    setTargetFormat(nextTarget);
  }, [sourceFormat, targetFormat, conversion]);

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
        <Button variant="primary" onClick={handleCopy} disabled={!conversion.output}>
          {copiedKey === 'output' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            'Copy output'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, handleSample, handleClear, handleCopy, conversion.output, copiedKey]);

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text !== null) {
      setInput(text);
      onNotify('Pasted from clipboard');
    }
  };

  const renderHighlightedOutput = (text: string) => {
    if (targetFormat === 'json') return highlightJson(text);
    if (targetFormat === 'yaml') return highlightYaml(text);
    return highlightToml(text);
  };

  const inputLines = input ? input.split('\n').length : 0;
  const outputLines = conversion.output ? conversion.output.split('\n').length : 0;

  return (
    <SplitPane
      centerAction={
        <button
          type="button"
          onClick={handleSwap}
          title="Swap input and output formats"
          aria-label="Swap input and output formats"
          className="h-7 w-7 rounded-[6px] bg-surface-raised border border-border-hairline hover:border-border-strong active-row-highlight flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors duration-150 cursor-pointer"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      }
      left={
        <Card
          className="flex-1"
          headerLeft={
            <SegmentedControl
              size="sm"
              options={FORMAT_OPTIONS}
              value={sourceFormat}
              onChange={setSourceFormat}
              ariaLabel="Input format"
            />
          }
          headerRight={
            <>
              <span className="font-mono text-[12px] text-text-muted tabular-nums">
                {inputLines} {inputLines === 1 ? 'line' : 'lines'}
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
                <span className="text-text-muted">Waiting for {sourceFormat.toUpperCase()} input</span>
              ) : conversion.ok ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-positive shrink-0" />
                  <span className="text-positive">Valid {sourceFormat.toUpperCase()}</span>
                </>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-negative shrink-0" />
                  <span className="text-negative truncate">{conversion.error}</span>
                </>
              )}
            </div>
          }
        >
          <CodeEditor
            value={input}
            onChange={setInput}
            placeholder={`Paste ${sourceFormat.toUpperCase()} here...`}
            ariaLabel="Source configuration input"
            wrapLines={false}
          />
        </Card>
      }
      right={
        <Card
          className="flex-1"
          headerLeft={
            <SegmentedControl
              size="sm"
              options={FORMAT_OPTIONS}
              value={targetFormat}
              onChange={setTargetFormat}
              ariaLabel="Output format"
            />
          }
          headerRight={
            <>
              {targetFormat !== 'toml' && (
                <SegmentedControl
                  size="sm"
                  options={[
                    { value: '2', label: '2 spaces' },
                    { value: '4', label: '4 spaces' },
                  ]}
                  value={String(indent)}
                  onChange={(v) => setIndent(v === '4' ? 4 : 2)}
                  ariaLabel="Indentation size"
                />
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label="Copy converted output"
                disabled={!conversion.output}
                onClick={handleCopy}
              >
                {copiedKey === 'output' ? (
                  <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
              </Button>
            </>
          }
          footer={
            <div className="flex items-center justify-between w-full font-mono text-[11px] text-text-muted tabular-nums">
              <span>{targetFormat.toUpperCase()} output</span>
              <span>
                {outputLines} {outputLines === 1 ? 'line' : 'lines'}
              </span>
            </div>
          }
        >
          <div className="h-full overflow-auto bg-surface-deep/60">
            <div className="flex min-h-full">
              {conversion.output ? (
                <>
                  <div
                    aria-hidden="true"
                    className="w-11 py-3 pr-2.5 pl-2 text-right font-mono text-[12px] leading-[21px] text-text-muted/70 tabular-nums select-none border-r border-border-hairline bg-surface-deep/80 shrink-0"
                  >
                    {conversion.output.split('\n').map((_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  <pre className="flex-1 min-w-0 p-3 m-0 font-mono text-[13px] leading-[21px] overflow-x-auto overflow-y-hidden">
                    {renderHighlightedOutput(conversion.output)}
                  </pre>
                </>
              ) : (
                <div className="p-4 font-mono text-[12px] text-text-muted">
                  {conversion.error
                    ? 'Fix syntax error in input to preview output'
                    : 'Converted output will appear here'}
                </div>
              )}
            </div>
          </div>
        </Card>
      }
    />
  );
}
