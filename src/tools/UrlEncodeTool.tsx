import { useState, useMemo, useEffect, useCallback } from 'react';
import { Check, ClipboardPaste, Copy } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeEditor } from '../components/ui/CodeEditor';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SplitPane } from '../components/ui/SplitPane';
import { readFromClipboard, useClipboard } from '../hooks/useClipboard';

type UrlMode = 'encode' | 'decode';
type UrlFn = 'component' | 'uri';

const SAMPLE_URL =
  'https://api.acme.dev/v2/search?q=hello%20world&filter=role%3Aadmin&redirect=https%3A%2F%2Flocalbench.dev%2Fcb&limit=25';

function extractQueryParams(raw: string): { key: string; value: string }[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  let query = '';
  try {
    const u = new URL(trimmed);
    query = u.search.startsWith('?') ? u.search.slice(1) : '';
  } catch {
    const qIdx = trimmed.indexOf('?');
    if (qIdx >= 0) {
      query = trimmed.slice(qIdx + 1).split('#')[0];
    } else if (trimmed.includes('=')) {
      query = trimmed.split('#')[0];
    }
  }

  if (!query) return [];
  const params = new URLSearchParams(query);
  const rows: { key: string; value: string }[] = [];
  params.forEach((value, key) => rows.push({ key, value }));
  return rows;
}

export function UrlEncodeTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [mode, setMode] = useState<UrlMode>('decode');
  const [fnMode, setFnMode] = useState<UrlFn>('component');
  const [input, setInput] = useState(SAMPLE_URL);
  const { copiedKey, copy } = useClipboard();

  const result = useMemo(() => {
    if (!input) return { ok: true, output: '', error: null as string | null };
    try {
      const output =
        mode === 'encode'
          ? fnMode === 'component'
            ? encodeURIComponent(input)
            : encodeURI(input)
          : fnMode === 'component'
            ? decodeURIComponent(input)
            : decodeURI(input);
      return { ok: true, output, error: null as string | null };
    } catch {
      return { ok: false, output: '', error: 'Malformed percent-encoding sequence' };
    }
  }, [input, mode, fnMode]);

  const queryParams = useMemo(() => {
    const fromInput = extractQueryParams(input);
    if (fromInput.length > 0) return fromInput;
    return result.ok ? extractQueryParams(result.output) : [];
  }, [input, result]);

  const handleCopy = useCallback(() => {
    if (!result.output) return null;
    void copy(result.output, 'result');
    onNotify('Copied URL result');
    return result.output;
  }, [result.output, copy, onNotify]);

  const handleClear = useCallback(() => setInput(''), []);

  const handleSample = useCallback(() => {
    setMode('decode');
    setInput(SAMPLE_URL);
    onNotify('Loaded sample API URL');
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
        <SegmentedControl
          options={[
            { value: 'encode', label: 'Encode' },
            { value: 'decode', label: 'Decode' },
          ]}
          value={mode}
          onChange={setMode}
          ariaLabel="URL encode or decode mode"
        />
        <Button variant="secondary" onClick={handleSample}>
          Sample
        </Button>
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
        <Button variant="primary" onClick={handleCopy} disabled={!result.output}>
          {copiedKey === 'result' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            'Copy result'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, mode, handleSample, handleClear, handleCopy, result.output, copiedKey]);

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text !== null) {
      setInput(text);
      onNotify('Pasted from clipboard');
    }
  };

  return (
    <SplitPane
      left={
        <Card
          title="Input URL or string"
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
            <div className="flex items-center justify-between w-full gap-2">
              <SegmentedControl
                size="sm"
                options={[
                  { value: 'component', label: 'encodeURIComponent' },
                  { value: 'uri', label: 'encodeURI' },
                ]}
                value={fnMode}
                onChange={setFnMode}
                ariaLabel="Encoding function"
              />
              {result.error && <span className="font-mono text-[11px] text-negative">{result.error}</span>}
            </div>
          }
        >
          <CodeEditor
            value={input}
            onChange={setInput}
            placeholder="Paste a URL or string to encode or decode..."
            ariaLabel="URL input"
          />
        </Card>
      }
      right={
        <div className="flex flex-col gap-3 flex-1 min-h-0">
          <Card
            title={mode === 'decode' ? 'Decoded output' : 'Encoded output'}
            className="shrink-0"
            headerRight={
              <Button
                variant="ghost"
                size="icon"
                aria-label="Copy output"
                disabled={!result.output}
                onClick={handleCopy}
              >
                {copiedKey === 'result' ? (
                  <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
              </Button>
            }
          >
            <div className="p-3 bg-surface-deep/60 font-mono text-[13px] leading-[21px] break-all min-h-[84px] max-h-[180px] overflow-auto">
              {result.output ? (
                <span className="text-text-primary">{result.output}</span>
              ) : (
                <span className="text-text-muted text-[12px]">
                  {result.error ?? 'Result will appear here'}
                </span>
              )}
            </div>
          </Card>

          <Card
            title="Parsed query parameters"
            className="flex-1 min-h-[180px]"
            headerRight={
              <span className="font-mono text-[12px] text-text-muted tabular-nums">
                {queryParams.length} {queryParams.length === 1 ? 'param' : 'params'}
              </span>
            }
            bodyClassName="overflow-auto"
          >
            {queryParams.length === 0 ? (
              <div className="p-4 text-[12px] font-mono text-text-muted">
                No query parameters detected
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-hairline bg-surface-deep/40 text-[12px] text-text-muted font-medium">
                    <th className="py-2 px-4 font-medium w-[34%]">Key</th>
                    <th className="py-2 px-4 font-medium">Value</th>
                    <th className="py-2 px-3 w-10" aria-label="Copy" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-hairline font-mono text-[12px]">
                  {queryParams.map((row, idx) => {
                    const rowKey = `param-${idx}`;
                    return (
                      <tr key={rowKey} className="hover:bg-surface-raised/40 transition-colors duration-100">
                        <td className="py-2 px-4 text-syntax-header align-top break-all">{row.key}</td>
                        <td className="py-2 px-4 text-syntax-payload align-top break-all">{row.value}</td>
                        <td className="py-1.5 px-2 text-right align-top">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Copy value for ${row.key}`}
                            onClick={() => {
                              void copy(row.value, rowKey);
                              onNotify(`Copied ${row.key}`);
                            }}
                          >
                            {copiedKey === rowKey ? (
                              <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                            ) : (
                              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                            )}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      }
    />
  );
}
