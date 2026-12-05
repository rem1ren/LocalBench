import { useState, useMemo, useEffect, useCallback } from 'react';
import { Check, ClipboardPaste, Copy } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeEditor } from '../components/ui/CodeEditor';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SplitPane } from '../components/ui/SplitPane';
import { decodeBase64, encodeBase64, utf8ByteLength } from '../lib/crypto';
import { readFromClipboard, useClipboard } from '../hooks/useClipboard';

type Base64Mode = 'encode' | 'decode';

const SAMPLE_PLAIN = `{"service":"localbench","region":"ap-southeast-1","offline":true,"user":"dev-01"}`;

export function Base64Tool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [mode, setMode] = useState<Base64Mode>('encode');
  const [input, setInput] = useState(SAMPLE_PLAIN);
  const [urlSafe, setUrlSafe] = useState(false);
  const [noPadding, setNoPadding] = useState(false);
  const { copiedKey, copy } = useClipboard();

  const result = useMemo(() => {
    if (!input) return { ok: true, output: '', error: null as string | null };
    try {
      const output =
        mode === 'encode'
          ? encodeBase64(input, { urlSafe, noPadding })
          : decodeBase64(input);
      return { ok: true, output, error: null as string | null };
    } catch {
      return { ok: false, output: '', error: 'Invalid Base64 character sequence' };
    }
  }, [input, mode, urlSafe, noPadding]);

  const inputBytes = useMemo(() => utf8ByteLength(input), [input]);
  const outputBytes = useMemo(() => utf8ByteLength(result.output), [result.output]);

  const sizeDelta = useMemo(() => {
    if (inputBytes === 0 || !result.ok) return '0.0% size';
    const pct = ((outputBytes - inputBytes) / inputBytes) * 100;
    const sign = pct >= 0 ? '+' : '';
    return `${sign}${pct.toFixed(1)}% size`;
  }, [inputBytes, outputBytes, result.ok]);

  const handleCopy = useCallback(() => {
    if (!result.output) return null;
    void copy(result.output, 'output');
    onNotify('Copied Base64 output');
    return result.output;
  }, [result.output, copy, onNotify]);

  const handleClear = useCallback(() => setInput(''), []);

  const handleModeChange = useCallback(
    (nextMode: Base64Mode) => {
      if (nextMode === mode) return;
      if (result.ok && result.output) {
        setInput(result.output);
      }
      setMode(nextMode);
    },
    [mode, result]
  );

  useEffect(() => {
    onRegisterActions({
      copyPrimary: handleCopy,
      clear: handleClear,
      loadSample: () => {
        setMode('encode');
        setInput(SAMPLE_PLAIN);
      },
    });
  }, [onRegisterActions, handleCopy, handleClear]);

  useEffect(() => {
    setHeaderActions(
      <>
        <SegmentedControl
          options={[
            { value: 'encode', label: 'Encode' },
            { value: 'decode', label: 'Decode' },
          ]}
          value={mode}
          onChange={handleModeChange}
          ariaLabel="Base64 mode"
        />
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
        <Button variant="primary" onClick={handleCopy} disabled={!result.output}>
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
  }, [setHeaderActions, mode, handleModeChange, handleClear, handleCopy, result.output, copiedKey]);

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
          title={mode === 'encode' ? 'Plain text' : 'Base64 input'}
          className="flex-1"
          headerRight={
            <>
              <span className="font-mono text-[12px] text-text-muted tabular-nums">
                {inputBytes} bytes
              </span>
              <Button variant="secondary" size="sm" onClick={handlePaste}>
                <ClipboardPaste className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                Paste
              </Button>
            </>
          }
          footer={
            mode === 'encode' ? (
              <div className="flex flex-wrap items-center gap-4 text-[12px] text-text-secondary">
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={urlSafe}
                    onChange={(e) => setUrlSafe(e.target.checked)}
                    className="rounded border-border-strong bg-surface-raised accent-accent"
                  />
                  <span>URL-safe (RFC 4648)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={noPadding}
                    onChange={(e) => setNoPadding(e.target.checked)}
                    className="rounded border-border-strong bg-surface-raised accent-accent"
                  />
                  <span>No padding (=)</span>
                </label>
              </div>
            ) : (
              <span className="font-mono text-[11px] text-text-muted">
                Accepts standard and URL-safe Base64 with or without padding
              </span>
            )
          }
        >
          <CodeEditor
            value={input}
            onChange={setInput}
            placeholder={
              mode === 'encode' ? 'Type or paste UTF-8 text to encode...' : 'Paste Base64 string to decode...'
            }
            ariaLabel="Base64 input"
          />
        </Card>
      }
      right={
        <Card
          title={mode === 'encode' ? 'Base64 output' : 'Decoded text'}
          className="flex-1"
          headerRight={
            <>
              <span className="font-mono text-[12px] text-text-muted tabular-nums">
                {result.output.length} chars
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Copy Base64 output"
                disabled={!result.output}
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
            <div className="flex items-center justify-between w-full font-mono text-[11px] tabular-nums">
              {result.error ? (
                <span className="text-negative">{result.error}</span>
              ) : (
                <span className="text-text-muted">{outputBytes} bytes</span>
              )}
              <span className="text-text-secondary">{sizeDelta}</span>
            </div>
          }
        >
          <CodeEditor
            value={result.output}
            readOnly
            placeholder={result.error ?? 'Output will appear here'}
            ariaLabel="Base64 output"
          />
        </Card>
      }
    />
  );
}
