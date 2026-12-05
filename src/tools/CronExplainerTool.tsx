import { useState, useMemo, useEffect, useCallback } from 'react';
import { Check } from 'lucide-react';
import type { ToolComponentProps } from '../types/tool';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { SplitPane } from '../components/ui/SplitPane';
import {
  CRON_PRESETS,
  formatRelativeDuration,
  getNextCronRuns,
  parseCron,
} from '../lib/cron';
import { useClipboard } from '../hooks/useClipboard';

const QUICK_REFERENCE: { token: string; meaning: string; example: string }[] = [
  { token: '*', meaning: 'Any value', example: '* * * * * (every minute)' },
  { token: ',', meaning: 'Value list separator', example: '0,15,30,45' },
  { token: '-', meaning: 'Range of values', example: '9-17 (09:00 to 17:59)' },
  { token: '/', meaning: 'Step interval', example: '*/15 (every 15 units)' },
  { token: '0-6', meaning: 'Day of week (Sun–Sat)', example: '1-5 (Mon through Fri)' },
];

function formatRunDate(date: Date, tz: 'local' | 'utc'): string {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  if (tz === 'utc') {
    return `${days[date.getUTCDay()]} ${date.getUTCFullYear()}-${pad2(
      date.getUTCMonth() + 1
    )}-${pad2(date.getUTCDate())} ${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())} UTC`;
  }
  return `${days[date.getDay()]} ${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate()
  )} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function CronExplainerTool({ onRegisterActions, onNotify, setHeaderActions }: ToolComponentProps) {
  const [expression, setExpression] = useState('*/15 9-17 * * 1-5');
  const [activeFieldIdx, setActiveFieldIdx] = useState<number>(0);
  const [tz, setTz] = useState<'local' | 'utc'>('local');
  const { copiedKey, copy } = useClipboard();

  const parsed = useMemo(() => parseCron(expression), [expression]);
  const nextRuns = useMemo(() => getNextCronRuns(parsed, 6, tz), [parsed, tz]);

  const handleCopy = useCallback(() => {
    if (!expression.trim()) return null;
    void copy(expression.trim(), 'cron');
    onNotify('Copied cron expression');
    return expression.trim();
  }, [expression, copy, onNotify]);

  const handleClear = useCallback(() => setExpression(''), []);

  useEffect(() => {
    onRegisterActions({
      copyPrimary: handleCopy,
      clear: handleClear,
      loadSample: () => setExpression('*/15 9-17 * * 1-5'),
    });
  }, [onRegisterActions, handleCopy, handleClear]);

  useEffect(() => {
    setHeaderActions(
      <>
        <select
          value={
            CRON_PRESETS.some((p) => p.expression === expression.trim()) ? expression.trim() : ''
          }
          onChange={(e) => {
            if (e.target.value) {
              setExpression(e.target.value);
              onNotify('Applied cron preset');
            }
          }}
          aria-label="Common cron presets"
          className="h-8 px-2.5 rounded-control bg-surface-raised border border-border-hairline text-[13px] font-medium text-text-primary focus:outline-none focus:border-accent cursor-pointer"
        >
          <option value="" disabled className="bg-surface-card text-text-muted">
            Common presets
          </option>
          {CRON_PRESETS.map((p) => (
            <option key={p.expression} value={p.expression} className="bg-surface-card text-text-primary">
              {p.label}
            </option>
          ))}
        </select>
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
        <Button variant="primary" onClick={handleCopy} disabled={!expression.trim()}>
          {copiedKey === 'cron' ? (
            <>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              Copied
            </>
          ) : (
            'Copy expression'
          )}
        </Button>
      </>
    );
  }, [setHeaderActions, expression, handleClear, handleCopy, copiedKey, onNotify]);

  const updateFieldAtCursor = (target: HTMLInputElement) => {
    const pos = target.selectionStart ?? 0;
    const before = target.value.slice(0, pos).trimStart();
    if (!before) {
      setActiveFieldIdx(0);
      return;
    }
    const idx = Math.min(4, before.split(/\s+/).length - (before.endsWith(' ') ? 0 : 1));
    setActiveFieldIdx(Math.max(0, idx));
  };

  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      {/* Full-width Expression Hero Card */}
      <Card bodyClassName="p-5 flex flex-col items-center gap-4">
        <div className="w-full max-w-[540px]">
          <input
            type="text"
            value={expression}
            onChange={(e) => {
              setExpression(e.target.value);
              updateFieldAtCursor(e.target);
            }}
            onClick={(e) => updateFieldAtCursor(e.currentTarget)}
            onKeyUp={(e) => updateFieldAtCursor(e.currentTarget)}
            placeholder="*/15 9-17 * * 1-5"
            aria-label="Cron expression"
            className="w-full h-12 px-4 rounded-control bg-surface-deep border border-border-hairline text-center font-mono text-[22px] tracking-[0.14em] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent tabular-nums"
          />
        </div>

        <div className="text-center">
          <div
            className={`text-[17px] leading-6 font-medium ${
              parsed.valid ? 'text-text-primary' : 'text-negative'
            }`}
          >
            {parsed.valid ? parsed.explanation : parsed.error ?? 'Enter a 5-field cron expression'}
          </div>
        </div>

        {/* 5-column interactive field breakdown strip */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(parsed.fields.length === 5
            ? parsed.fields
            : [
                { index: 0, name: 'Minute', rangeLabel: '0–59', raw: '—', description: 'Minute of hour' },
                { index: 1, name: 'Hour', rangeLabel: '0–23', raw: '—', description: 'Hour of day' },
                { index: 2, name: 'Day (month)', rangeLabel: '1–31', raw: '—', description: 'Day of month' },
                { index: 3, name: 'Month', rangeLabel: '1–12', raw: '—', description: 'Month of year' },
                { index: 4, name: 'Day (week)', rangeLabel: '0–6', raw: '—', description: 'Sunday is 0' },
              ]
          ).map((field) => {
            const active = activeFieldIdx === field.index;
            return (
              <button
                key={field.index}
                type="button"
                onClick={() => setActiveFieldIdx(field.index)}
                className={`p-3 rounded-control border text-left transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-surface-raised border-accent/60 active-row-highlight'
                    : 'bg-surface-deep/60 border-border-hairline hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] text-text-muted">
                  <span>{field.name}</span>
                  <span className="font-mono tabular-nums">{field.rangeLabel}</span>
                </div>
                <div className="font-mono text-[15px] font-medium text-text-primary mt-1 tabular-nums">
                  {field.raw}
                </div>
                <div className="text-[11px] text-text-secondary mt-0.5 truncate">
                  {field.description}
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Bottom 50/50 section */}
      <SplitPane
        left={
          <Card
            title="Next 6 scheduled runs"
            className="flex-1"
            headerRight={
              <SegmentedControl
                size="sm"
                options={[
                  { value: 'local', label: 'Local' },
                  { value: 'utc', label: 'UTC' },
                ]}
                value={tz}
                onChange={setTz}
                ariaLabel="Schedule timezone"
              />
            }
            bodyClassName="overflow-y-auto divide-y divide-border-hairline"
          >
            {nextRuns.length === 0 ? (
              <div className="p-4 font-mono text-[12px] text-text-muted">
                No upcoming runs found for this expression
              </div>
            ) : (
              nextRuns.map((run, idx) => (
                <div
                  key={run.getTime()}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 font-mono text-[12.5px] tabular-nums"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-4 text-right text-[11px] text-text-muted shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-text-primary truncate">{formatRunDate(run, tz)}</span>
                  </div>
                  <span className="text-[11px] text-positive shrink-0">
                    {formatRelativeDuration(run.getTime())}
                  </span>
                </div>
              ))
            )}
          </Card>
        }
        right={
          <Card
            title="Quick reference"
            className="flex-1"
            bodyClassName="overflow-y-auto"
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-hairline bg-surface-deep/40 text-[12px] text-text-muted">
                  <th className="py-2 px-4 font-medium w-20">Token</th>
                  <th className="py-2 px-4 font-medium">Meaning</th>
                  <th className="py-2 px-4 font-medium">Example</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline text-[12px]">
                {QUICK_REFERENCE.map((row) => (
                  <tr key={row.token}>
                    <td className="py-2.5 px-4 font-mono text-syntax-header font-medium">
                      {row.token}
                    </td>
                    <td className="py-2.5 px-4 text-text-primary">{row.meaning}</td>
                    <td className="py-2.5 px-4 font-mono text-text-muted">{row.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        }
      />
    </div>
  );
}
