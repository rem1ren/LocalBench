import { useState, useEffect, useMemo, useCallback } from 'react';
import { Check, ClipboardPaste, Copy, KeyRound, ShieldCheck, ShieldAlert } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeEditor } from '../components/ui/CodeEditor';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SplitPane } from '../components/ui/SplitPane';
import {
  HASH_ALGORITHMS,
  computeDigest,
  utf8ByteLength,
  type HashAlgorithm,
} from '../lib/crypto';
import { readFromClipboard, useClipboard } from '../hooks/useClipboard';

type CaseMode = 'lower' | 'upper';

const SAMPLE_TEXT = 'LocalBench computes cryptographic digests directly via Web Crypto API.';

export function HashGeneratorTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [input, setInput] = useState(SAMPLE_TEXT);
  const [hmacSecret, setHmacSecret] = useState('');
  const [showHmac, setShowHmac] = useState(false);
  const [caseMode, setCaseMode] = useState<CaseMode>('lower');
  const [compareHash, setCompareHash] = useState('');
  const [digests, setDigests] = useState<Record<HashAlgorithm, string>>({
    'SHA-256': '',
    'SHA-512': '',
    'SHA-1': '',
    'SHA-384': '',
  });
  const { copiedKey, copy } = useClipboard();

  useEffect(() => {
    let cancelled = false;
    const upper = caseMode === 'upper';
    const secret = showHmac ? hmacSecret : '';

    Promise.all(
      HASH_ALGORITHMS.map(async ({ id }) => [id, await computeDigest(id, input, secret, upper)] as const)
    ).then((entries) => {
      if (!cancelled) {
        setDigests(Object.fromEntries(entries) as Record<HashAlgorithm, string>);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [input, hmacSecret, showHmac, caseMode]);

  const inputBytes = useMemo(() => utf8ByteLength(input), [input]);

  const matchedAlgorithm = useMemo(() => {
    const candidate = compareHash.trim().toLowerCase();
    if (!candidate) return null;
    for (const { id } of HASH_ALGORITHMS) {
      if (digests[id] && digests[id].toLowerCase() === candidate) {
        return id;
      }
    }
    return 'none' as const;
  }, [compareHash, digests]);

  const handleCopySha256 = useCallback(() => {
    const val = digests['SHA-256'];
    if (!val) return null;
    void copy(val, 'SHA-256');
    onNotify('Copied SHA-256 digest');
    return val;
  }, [digests, copy, onNotify]);

  const handleClear = useCallback(() => {
    setInput('');
    setHmacSecret('');
    setCompareHash('');
  }, []);

  useEffect(() => {
    onRegisterActions({
      copyPrimary: handleCopySha256,
      clear: handleClear,
      loadSample: () => setInput(SAMPLE_TEXT),
    });
  }, [onRegisterActions, handleCopySha256, handleClear]);

  useEffect(() => {
    setHeaderActions(
      <>
        <SegmentedControl
          options={[
            { value: 'lower', label: 'Lowercase' },
            { value: 'upper', label: 'Uppercase' },
          ]}
          value={caseMode}
          onChange={setCaseMode}
          ariaLabel="Hex casing"
        />
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
        <Button variant="primary" onClick={handleCopySha256} disabled={!digests['SHA-256']}>
          {copiedKey === 'SHA-256' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            'Copy SHA-256'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, caseMode, handleClear, handleCopySha256, digests, copiedKey]);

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
          title="Input text"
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
            <div className="w-full py-1 space-y-2">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowHmac((v) => !v)}
                  className="flex items-center gap-1.5 text-[12px] text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                  <span>{showHmac ? 'Hide HMAC secret key' : 'Add HMAC secret key'}</span>
                </button>
                {showHmac && hmacSecret && (
                  <span className="font-mono text-[11px] text-positive">HMAC mode active</span>
                )}
              </div>
              {showHmac && (
                <input
                  type="text"
                  value={hmacSecret}
                  onChange={(e) => setHmacSecret(e.target.value)}
                  placeholder="Enter HMAC secret key..."
                  aria-label="HMAC secret key"
                  className="w-full h-8 px-2.5 rounded-control bg-surface-raised border border-border-hairline font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
              )}
            </div>
          }
        >
          <CodeEditor
            value={input}
            onChange={setInput}
            placeholder="Type or paste text to hash..."
            ariaLabel="Text to hash"
          />
        </Card>
      }
      right={
        <Card
          title="Digests"
          className="flex-1"
          headerRight={
            <span className="font-mono text-[11px] text-text-muted">
              {showHmac && hmacSecret ? 'Web Crypto HMAC' : 'Web Crypto SHA'}
            </span>
          }
          bodyClassName="overflow-y-auto divide-y divide-border-hairline"
          footer={
            <div className="w-full py-1 space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="compare-hash-input" className="text-[12px] text-text-muted">
                  Compare hash
                </label>
                {matchedAlgorithm && matchedAlgorithm !== 'none' && (
                  <span className="flex items-center gap-1 font-mono text-[11px] text-positive">
                    <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Matches {showHmac && hmacSecret ? `HMAC-${matchedAlgorithm}` : matchedAlgorithm}
                  </span>
                )}
                {matchedAlgorithm === 'none' && (
                  <span className="flex items-center gap-1 font-mono text-[11px] text-negative">
                    <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.5} />
                    No match
                  </span>
                )}
              </div>
              <input
                id="compare-hash-input"
                type="text"
                value={compareHash}
                onChange={(e) => setCompareHash(e.target.value)}
                placeholder="Paste expected hex digest to verify..."
                className="w-full h-8 px-2.5 rounded-control bg-surface-raised border border-border-hairline font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
              />
            </div>
          }
        >
          {HASH_ALGORITHMS.map(({ id, bits }) => {
            const val = digests[id];
            const isMatch = matchedAlgorithm === id;
            const label = showHmac && hmacSecret ? `HMAC-${id}` : id;
            return (
              <div
                key={id}
                className={`p-4 space-y-2 transition-colors duration-150 ${
                  isMatch ? 'bg-positive/8' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[12px]">
                    <span className="text-text-primary font-medium">{label}</span>
                    <span className="text-text-muted tabular-nums">{bits}-bit</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!val}
                    onClick={() => {
                      void copy(val, id);
                      onNotify(`Copied ${label}`);
                    }}
                  >
                    {copiedKey === id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <div className="p-2.5 rounded-control bg-surface-deep border border-border-hairline font-mono text-[12px] leading-[19px] text-text-secondary break-all select-all">
                  {val || '—'}
                </div>
              </div>
            );
          })}
        </Card>
      }
    />
  );
}
