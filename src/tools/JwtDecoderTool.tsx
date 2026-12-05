import { useState, useEffect, useMemo, useCallback } from 'react';
import { Copy, Check, ClipboardPaste, ShieldCheck, ShieldAlert, KeyRound } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CodeEditor } from '../components/ui/CodeEditor';
import { SplitPane } from '../components/ui/SplitPane';
import {
  decodeBase64,
  createHs256Jwt,
  verifyJwtSignature,
  type JwtVerificationResult,
} from '../lib/crypto';
import { highlightJson, highlightJwt } from '../lib/highlight';
import { formatRelativeDuration } from '../lib/cron';
import { readFromClipboard, useClipboard } from '../hooks/useClipboard';

const FALLBACK_SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfOWY0YzJhOGUiLCJuYW1lIjoiQWxleCBSaXZlcmEiLCJyb2xlIjoicHJpbmNpcGFsX2VuZ2luZWVyIiwib3JnIjoibG9jYWxiZW5jaCIsImlhdCI6MTc5NjQxNDQwMCwiZXhwIjoxNzk2NDIyNDQwfQ._P4T8zgjRV3zXTJ9VnUl1FvN2uJerrIRqNR_Yybne8o';

interface DecodedJwt {
  valid: boolean;
  error?: string;
  headerObj?: Record<string, unknown>;
  payloadObj?: Record<string, unknown>;
  headerPretty: string;
  payloadPretty: string;
  signaturePart: string;
}

function decodeJwtToken(raw: string): DecodedJwt {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, headerPretty: '', payloadPretty: '', signaturePart: '' };
  }
  const parts = trimmed.split('.');
  if (parts.length !== 3) {
    return {
      valid: false,
      error: `Expected 3 dot-separated segments (found ${parts.length})`,
      headerPretty: '',
      payloadPretty: '',
      signaturePart: '',
    };
  }
  try {
    const headerJson = decodeBase64(parts[0]);
    const payloadJson = decodeBase64(parts[1]);
    const headerObj = JSON.parse(headerJson) as Record<string, unknown>;
    const payloadObj = JSON.parse(payloadJson) as Record<string, unknown>;
    return {
      valid: true,
      headerObj,
      payloadObj,
      headerPretty: JSON.stringify(headerObj, null, 2),
      payloadPretty: JSON.stringify(payloadObj, null, 2),
      signaturePart: parts[2],
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Unable to parse Base64URL JSON segments',
      headerPretty: '',
      payloadPretty: '',
      signaturePart: parts[2] ?? '',
    };
  }
}

function formatEpochShort(sec: number): string {
  const d = new Date(sec * 1000);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toISOString().replace('T', ' ').replace('.000Z', ' UTC');
}

export function JwtDecoderTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [token, setToken] = useState(FALLBACK_SAMPLE_JWT);
  const [secret, setSecret] = useState('');
  const [secretIsBase64, setSecretIsBase64] = useState(false);
  const [verifyState, setVerifyState] = useState<JwtVerificationResult>({
    status: 'idle',
    message: 'Enter secret to verify',
  });
  const { copiedKey, copy } = useClipboard();

  const buildFreshSample = useCallback(async () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const sample = await createHs256Jwt(
      { alg: 'HS256', typ: 'JWT' },
      {
        sub: 'usr_9f4c2a8e',
        name: 'Alex Rivera',
        role: 'principal_engineer',
        org: 'localbench',
        iat: nowSec,
        exp: nowSec + 2 * 3600 + 14 * 60,
      },
      'localbench-dev-secret'
    );
    setToken(sample);
  }, []);

  useEffect(() => {
    void buildFreshSample();
  }, [buildFreshSample]);

  const decoded = useMemo(() => decodeJwtToken(token), [token]);
  const alg = typeof decoded.headerObj?.alg === 'string' ? decoded.headerObj.alg : undefined;

  useEffect(() => {
    let cancelled = false;
    if (!decoded.valid) {
      setVerifyState({ status: 'idle', message: 'Enter secret to verify' });
      return;
    }
    void verifyJwtSignature(token, secret, alg, secretIsBase64).then((res) => {
      if (!cancelled) setVerifyState(res);
    });
    return () => {
      cancelled = true;
    };
  }, [token, secret, alg, secretIsBase64, decoded.valid]);

  const claimAnnotations = useMemo(() => {
    if (!decoded.payloadObj) return undefined;
    const out: Record<string, string> = {};
    for (const key of ['iat', 'exp', 'nbf']) {
      const val = decoded.payloadObj[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        out[key] = formatEpochShort(val);
      }
    }
    return out;
  }, [decoded.payloadObj]);

  const expiryStatus = useMemo(() => {
    const exp = decoded.payloadObj?.exp;
    if (typeof exp !== 'number' || !Number.isFinite(exp)) return null;
    const expMs = exp * 1000;
    const now = Date.now();
    const expired = expMs <= now;
    return {
      expired,
      text: expired
        ? `Expired ${formatRelativeDuration(expMs, now)}`
        : `Valid · Expires ${formatRelativeDuration(expMs, now)}`,
    };
  }, [decoded.payloadObj]);

  const handleCopyPayload = useCallback(() => {
    if (!decoded.payloadPretty) return null;
    void copy(decoded.payloadPretty, 'payload');
    onNotify('Copied decoded payload');
    return decoded.payloadPretty;
  }, [decoded.payloadPretty, copy, onNotify]);

  const handleClear = useCallback(() => {
    setToken('');
    setSecret('');
  }, []);

  const handleSample = useCallback(() => {
    void buildFreshSample();
    onNotify('Loaded sample HS256 token (secret: localbench-dev-secret)');
  }, [buildFreshSample, onNotify]);

  useEffect(() => {
    onRegisterActions({
      copyPrimary: handleCopyPayload,
      clear: handleClear,
      loadSample: handleSample,
    });
  }, [onRegisterActions, handleCopyPayload, handleClear, handleSample]);

  useEffect(() => {
    setHeaderActions(
      <>
        <Button variant="secondary" onClick={handleSample}>
          Sample
        </Button>
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
        <Button variant="primary" onClick={handleCopyPayload} disabled={!decoded.payloadPretty}>
          {copiedKey === 'payload' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            'Copy payload'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, handleSample, handleClear, handleCopyPayload, decoded.payloadPretty, copiedKey]);

  const handlePaste = async () => {
    const text = await readFromClipboard();
    if (text !== null) {
      setToken(text.trim());
      onNotify('Pasted token from clipboard');
    }
  };

  return (
    <SplitPane
      left={
        <Card
          title="Encoded token"
          className="flex-1"
          headerRight={
            <>
              <span className="font-mono text-[12px] text-text-muted tabular-nums">
                {token.trim().length} chars
              </span>
              <Button variant="secondary" size="sm" onClick={handlePaste}>
                <ClipboardPaste className="w-3.5 h-3.5 text-text-muted" strokeWidth={1.5} />
                Paste
              </Button>
            </>
          }
          footer={
            <div className="flex items-center justify-between w-full font-mono text-[11px]">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-text-muted">
                  <span className="w-2 h-2 rounded-full bg-syntax-header" />
                  Header
                </span>
                <span className="flex items-center gap-1.5 text-text-muted">
                  <span className="w-2 h-2 rounded-full bg-syntax-payload" />
                  Payload
                </span>
                <span className="flex items-center gap-1.5 text-text-muted">
                  <span className="w-2 h-2 rounded-full bg-syntax-signature" />
                  Signature
                </span>
              </div>
              {decoded.error ? (
                <span className="text-negative truncate">{decoded.error}</span>
              ) : token.trim() ? (
                <span className="text-positive">Valid structure</span>
              ) : (
                <span className="text-text-muted">Waiting for token</span>
              )}
            </div>
          }
        >
          <CodeEditor
            value={token}
            onChange={setToken}
            placeholder="Paste a JWT token (header.payload.signature)..."
            ariaLabel="Encoded JWT token"
            renderOverlay={highlightJwt}
            wrapLines
          />
        </Card>
      }
      right={
        <div className="flex flex-col gap-3 flex-1 min-h-0 overflow-y-auto">
          {/* Header card */}
          <Card
            title="Header"
            headerLeft={
              alg && (
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-keycap bg-surface-raised border border-border-hairline text-text-secondary">
                  {alg}
                </span>
              )
            }
            headerRight={
              <Button
                variant="ghost"
                size="icon"
                aria-label="Copy header JSON"
                disabled={!decoded.headerPretty}
                onClick={() => {
                  void copy(decoded.headerPretty, 'header');
                  onNotify('Copied header JSON');
                }}
              >
                {copiedKey === 'header' ? (
                  <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
              </Button>
            }
            className="shrink-0"
          >
            <div className="p-3 bg-surface-deep/60 font-mono text-[13px] overflow-x-auto">
              {decoded.valid ? (
                highlightJson(decoded.headerPretty)
              ) : (
                <span className="text-text-muted text-[12px]">
                  {decoded.error ?? 'Decoded header will appear here'}
                </span>
              )}
            </div>
          </Card>

          {/* Payload card */}
          <Card
            title="Payload"
            headerRight={
              <div className="flex items-center gap-2.5">
                {expiryStatus && (
                  <span
                    className={`flex items-center gap-1.5 font-mono text-[11px] tabular-nums ${
                      expiryStatus.expired ? 'text-negative' : 'text-positive'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        expiryStatus.expired ? 'bg-negative' : 'bg-positive'
                      }`}
                    />
                    {expiryStatus.text}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Copy payload JSON"
                  disabled={!decoded.payloadPretty}
                  onClick={handleCopyPayload}
                >
                  {copiedKey === 'payload' ? (
                    <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                </Button>
              </div>
            }
            className="flex-1 min-h-[180px]"
            bodyClassName="overflow-auto bg-surface-deep/60"
          >
            <div className="p-3 font-mono text-[13px]">
              {decoded.valid ? (
                highlightJson(decoded.payloadPretty, claimAnnotations)
              ) : (
                <span className="text-text-muted text-[12px]">
                  {decoded.error ?? 'Decoded claims will appear here'}
                </span>
              )}
            </div>
          </Card>

          {/* Signature card */}
          <Card
            title="Signature"
            headerRight={
              <span
                className={`flex items-center gap-1.5 font-mono text-[11px] ${
                  verifyState.status === 'valid'
                    ? 'text-positive'
                    : verifyState.status === 'invalid'
                      ? 'text-negative'
                      : 'text-text-muted'
                }`}
              >
                {verifyState.status === 'valid' ? (
                  <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                ) : verifyState.status === 'invalid' ? (
                  <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.5} />
                ) : (
                  <KeyRound className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                {verifyState.message}
              </span>
            }
            className="shrink-0"
          >
            <div className="p-3 space-y-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder={
                    alg?.startsWith('RS') || alg?.startsWith('ES')
                      ? 'Paste SPKI PEM public key...'
                      : 'Enter HMAC secret (try: localbench-dev-secret)'
                  }
                  aria-label="Signature verification secret or public key"
                  className="flex-1 h-8 px-2.5 rounded-control bg-surface-raised border border-border-hairline font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
                />
                {alg?.startsWith('HS') && (
                  <label className="flex items-center gap-1.5 text-[12px] text-text-secondary select-none cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={secretIsBase64}
                      onChange={(e) => setSecretIsBase64(e.target.checked)}
                      className="rounded border-border-strong bg-surface-raised accent-accent"
                    />
                    Base64 secret
                  </label>
                )}
              </div>
              {decoded.signaturePart && (
                <div className="font-mono text-[11px] text-text-muted break-all">
                  Raw signature: <span className="text-syntax-signature">{decoded.signaturePart}</span>
                </div>
              )}
            </div>
          </Card>
        </div>
      }
    />
  );
}
