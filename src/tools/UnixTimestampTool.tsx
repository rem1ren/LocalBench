import { useState, useEffect, useMemo, useCallback } from 'react';
import { Check, Copy, Pause, Play } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SplitPane } from '../components/ui/SplitPane';
import { formatRelativeDuration } from '../lib/cron';
import { useClipboard } from '../hooks/useClipboard';

type EpochUnit = 'seconds' | 'milliseconds';

function parseFlexibleTimestamp(raw: string): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return null;
    // Treat >= 1e12 (or <= -1e12) as milliseconds, otherwise seconds
    const ms = Math.abs(num) >= 1e11 ? num : num * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getLocalOffsetLabel(date: Date): string {
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${String(m).padStart(2, '0')}`;
}

function formatLocalDateTime(date: Date): string {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(
    date.getHours()
  )}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function toDatetimeLocalValue(date: Date): string {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(
    date.getHours()
  )}:${pad2(date.getMinutes())}`;
}

export function UnixTimestampTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [paused, setPaused] = useState(false);
  const [unit, setUnit] = useState<EpochUnit>('seconds');
  const [input, setInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const { copiedKey, copy } = useClipboard();

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setNowMs(Date.now()), unit === 'milliseconds' ? 100 : 1000);
    return () => window.clearInterval(id);
  }, [paused, unit]);

  const parsedDate = useMemo(() => parseFlexibleTimestamp(input), [input]);

  const liveClockValue = unit === 'seconds' ? String(Math.floor(nowMs / 1000)) : String(nowMs);

  const formats = useMemo(() => {
    if (!parsedDate) return [];
    const offsetLabel = getLocalOffsetLabel(parsedDate);
    return [
      { key: 'iso', label: 'ISO 8601 (UTC)', value: parsedDate.toISOString() },
      { key: 'local', label: `Local time (${offsetLabel})`, value: formatLocalDateTime(parsedDate) },
      { key: 'sec', label: 'Unix seconds', value: String(Math.floor(parsedDate.getTime() / 1000)) },
      { key: 'ms', label: 'Unix milliseconds', value: String(parsedDate.getTime()) },
      { key: 'rfc', label: 'RFC 2822', value: parsedDate.toUTCString() },
      { key: 'rel', label: 'Relative', value: formatRelativeDuration(parsedDate.getTime(), nowMs) },
    ];
  }, [parsedDate, nowMs]);

  const handleUseNow = useCallback(() => {
    const t = Date.now();
    setNowMs(t);
    setInput(unit === 'seconds' ? String(Math.floor(t / 1000)) : String(t));
    onNotify('Set to current time');
  }, [unit, onNotify]);

  const handleCopyIso = useCallback(() => {
    if (!parsedDate) return null;
    const iso = parsedDate.toISOString();
    void copy(iso, 'iso-primary');
    onNotify('Copied ISO 8601 timestamp');
    return iso;
  }, [parsedDate, copy, onNotify]);

  const handleClear = useCallback(() => setInput(''), []);

  const applyOffset = (deltaMs: number) => {
    const base = parsedDate ?? new Date();
    const next = base.getTime() + deltaMs;
    setInput(unit === 'seconds' ? String(Math.floor(next / 1000)) : String(next));
  };

  const setStartOfDay = () => {
    const base = parsedDate ? new Date(parsedDate.getTime()) : new Date();
    base.setHours(0, 0, 0, 0);
    setInput(unit === 'seconds' ? String(Math.floor(base.getTime() / 1000)) : String(base.getTime()));
  };

  useEffect(() => {
    onRegisterActions({
      copyPrimary: handleCopyIso,
      clear: handleClear,
      loadSample: handleUseNow,
    });
  }, [onRegisterActions, handleCopyIso, handleClear, handleUseNow]);

  useEffect(() => {
    setHeaderActions(
      <>
        <Button variant="secondary" onClick={handleUseNow}>
          Use current time
        </Button>
        <Button variant="primary" onClick={handleCopyIso} disabled={!parsedDate}>
          {copiedKey === 'iso-primary' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            'Copy ISO'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, handleUseNow, handleCopyIso, parsedDate, copiedKey]);

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      {/* Top live clock bar */}
      <Card bodyClassName="px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div>
            <div className="text-[12px] text-text-muted">Current Unix epoch</div>
            <div className="font-mono text-[24px] leading-8 font-medium text-text-primary tabular-nums">
              {liveClockValue}
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] text-text-muted">
            <span className={`w-1.5 h-1.5 rounded-full ${paused ? 'bg-text-muted' : 'bg-positive'}`} />
            {paused ? 'Paused' : 'Live'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <SegmentedControl
            size="sm"
            options={[
              { value: 'seconds', label: 'Seconds' },
              { value: 'milliseconds', label: 'Milliseconds' },
            ]}
            value={unit}
            onChange={setUnit}
            ariaLabel="Clock unit"
          />
          <Button
            variant="secondary"
            size="icon"
            aria-label={paused ? 'Resume live clock' : 'Pause live clock'}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? (
              <Play className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <Pause className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              void copy(liveClockValue, 'clock');
              onNotify('Copied current epoch');
            }}
          >
            {copiedKey === 'clock' ? (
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
      </Card>

      {/* 50/50 workbench */}
      <SplitPane
        left={
          <Card
            title="Input"
            className="flex-1"
            bodyClassName="p-4 flex flex-col gap-4 overflow-y-auto"
          >
            <div>
              <label htmlFor="epoch-input" className="block text-[12px] text-text-muted mb-1.5">
                Unix epoch (seconds or ms) or ISO 8601 date
              </label>
              <input
                id="epoch-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="1796414400 or 2026-12-05T03:00:00Z"
                className="w-full h-10 px-3 rounded-control bg-surface-deep border border-border-hairline font-mono text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent tabular-nums"
              />
            </div>

            <div>
              <div className="text-[12px] text-text-muted mb-2">Quick offsets</div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => applyOffset(-3600_000)}>
                  -1h
                </Button>
                <Button variant="secondary" size="sm" onClick={() => applyOffset(3600_000)}>
                  +1h
                </Button>
                <Button variant="secondary" size="sm" onClick={() => applyOffset(86400_000)}>
                  +24h
                </Button>
                <Button variant="secondary" size="sm" onClick={() => applyOffset(7 * 86400_000)}>
                  +7d
                </Button>
                <Button variant="secondary" size="sm" onClick={setStartOfDay}>
                  Start of day
                </Button>
              </div>
            </div>

            <div>
              <label htmlFor="datetime-picker" className="block text-[12px] text-text-muted mb-1.5">
                Date and time picker (local)
              </label>
              <input
                id="datetime-picker"
                type="datetime-local"
                value={parsedDate ? toDatetimeLocalValue(parsedDate) : ''}
                onChange={(e) => {
                  const d = new Date(e.target.value);
                  if (!Number.isNaN(d.getTime())) {
                    setInput(
                      unit === 'seconds'
                        ? String(Math.floor(d.getTime() / 1000))
                        : String(d.getTime())
                    );
                  }
                }}
                className="w-full h-9 px-3 rounded-control bg-surface-deep border border-border-hairline font-mono text-[13px] text-text-primary focus:outline-none focus:border-accent tabular-nums"
              />
            </div>

            {!parsedDate && input.trim() && (
              <div className="font-mono text-[12px] text-negative">
                Unable to parse timestamp. Enter a numeric epoch or valid ISO date string.
              </div>
            )}
          </Card>
        }
        right={
          <Card
            title="Converted formats"
            className="flex-1"
            bodyClassName="overflow-y-auto divide-y divide-border-hairline"
          >
            {formats.length === 0 ? (
              <div className="p-4 font-mono text-[12px] text-text-muted">
                Enter a valid timestamp on the left to inspect converted formats
              </div>
            ) : (
              formats.map((row) => (
                <div
                  key={row.key}
                  className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-surface-raised/40 transition-colors duration-100"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] text-text-muted">{row.label}</div>
                    <div className="font-mono text-[13px] text-text-primary tabular-nums truncate mt-0.5">
                      {row.value}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Copy ${row.label}`}
                    onClick={() => {
                      void copy(row.value, row.key);
                      onNotify(`Copied ${row.label}`);
                    }}
                  >
                    {copiedKey === row.key ? (
                      <Check className="w-3.5 h-3.5 text-positive" strokeWidth={1.75} />
                    ) : (
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                    )}
                  </Button>
                </div>
              ))
            )}
          </Card>
        }
      />
    </div>
  );
}
