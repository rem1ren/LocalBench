export interface CronFieldMeta {
  index: number;
  name: string;
  rangeLabel: string;
  raw: string;
  description: string;
  values: number[];
  isWildcard: boolean;
}

export interface ParsedCron {
  valid: boolean;
  error?: string;
  expression: string;
  explanation: string;
  fields: CronFieldMeta[];
}

export const CRON_PRESETS: { label: string; expression: string }[] = [
  { label: 'Every 15 min (work hours)', expression: '*/15 9-17 * * 1-5' },
  { label: 'Every minute', expression: '* * * * *' },
  { label: 'Every 5 minutes', expression: '*/5 * * * *' },
  { label: 'Hourly on the hour', expression: '0 * * * *' },
  { label: 'Daily at midnight', expression: '0 0 * * *' },
  { label: 'Weekdays at 09:00', expression: '0 9 * * 1-5' },
  { label: 'Weekly on Sunday 02:00', expression: '0 2 * * 0' },
  { label: 'Monthly on the 1st at 00:00', expression: '0 0 1 * *' },
];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DOW_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const DOW_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function replaceAliases(token: string, map: string[], offset: number): string {
  let out = token.toUpperCase();
  map.forEach((name, idx) => {
    out = out.replace(new RegExp(`\\b${name.toUpperCase()}\\b`, 'g'), String(idx + offset));
  });
  return out;
}

function parseFieldValues(
  raw: string,
  min: number,
  max: number,
  aliasMap?: { names: string[]; offset: number },
  isDow = false
): { values: number[]; error?: string } {
  const cleaned = aliasMap ? replaceAliases(raw.trim(), aliasMap.names, aliasMap.offset) : raw.trim();
  if (!cleaned) return { values: [], error: 'Empty field' };

  const set = new Set<number>();
  const parts = cleaned.split(',');

  for (const part of parts) {
    if (!part) return { values: [], error: `Invalid list in "${raw}"` };
    const [rangePart, stepPart, extra] = part.split('/');
    if (extra !== undefined) return { values: [], error: `Invalid step syntax "${part}"` };

    let step = 1;
    if (stepPart !== undefined) {
      if (!/^\d+$/.test(stepPart)) return { values: [], error: `Invalid step "${stepPart}"` };
      step = parseInt(stepPart, 10);
      if (step <= 0) return { values: [], error: 'Step must be greater than 0' };
    }

    let start = min;
    let end = max;

    if (rangePart === '*') {
      start = min;
      end = max;
    } else if (rangePart.includes('-')) {
      const [sStr, eStr, extraDash] = rangePart.split('-');
      if (extraDash !== undefined || !/^\d+$/.test(sStr) || !/^\d+$/.test(eStr)) {
        return { values: [], error: `Invalid range "${rangePart}"` };
      }
      start = parseInt(sStr, 10);
      end = parseInt(eStr, 10);
      if (isDow && end === 7) end = 7;
      if (start < min || end > (isDow ? 7 : max) || start > end) {
        return { values: [], error: `Range "${rangePart}" out of bounds (${min}–${max})` };
      }
    } else {
      if (!/^\d+$/.test(rangePart)) return { values: [], error: `Invalid value "${rangePart}"` };
      const single = parseInt(rangePart, 10);
      if (single < min || single > (isDow ? 7 : max)) {
        return { values: [], error: `Value "${single}" out of bounds (${min}–${max})` };
      }
      start = single;
      end = stepPart !== undefined ? max : single;
    }

    for (let v = start; v <= end; v += step) {
      set.add(isDow && v === 7 ? 0 : v);
    }
  }

  return { values: Array.from(set).sort((a, b) => a - b) };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function describeField(raw: string, kind: 'min' | 'hour' | 'dom' | 'month' | 'dow'): string {
  const t = raw.trim();
  if (t === '*') {
    switch (kind) {
      case 'min':
        return 'Every minute';
      case 'hour':
        return 'Every hour';
      case 'dom':
        return 'Every day';
      case 'month':
        return 'Every month';
      case 'dow':
        return 'Every day of week';
    }
  }
  if (/^\*\/(\d+)$/.test(t)) {
    const step = t.slice(2);
    switch (kind) {
      case 'min':
        return `Every ${step} minutes`;
      case 'hour':
        return `Every ${step} hours`;
      case 'dom':
        return `Every ${step} days`;
      case 'month':
        return `Every ${step} months`;
      case 'dow':
        return `Every ${step} days of week`;
    }
  }
  if (/^(\d+)-(\d+)$/.test(t)) {
    const [, a, b] = t.match(/^(\d+)-(\d+)$/)!;
    const s = parseInt(a, 10);
    const e = parseInt(b, 10);
    if (kind === 'hour') return `${pad2(s)}:00–${pad2(e)}:59`;
    if (kind === 'month') return `${MONTH_NAMES[s - 1] ?? a}–${MONTH_NAMES[e - 1] ?? b}`;
    if (kind === 'dow') return `${DOW_FULL[s % 7]}–${DOW_FULL[e % 7]}`;
    return `${a} through ${b}`;
  }
  if (/^\d+$/.test(t)) {
    const v = parseInt(t, 10);
    if (kind === 'min') return `At minute :${pad2(v)}`;
    if (kind === 'hour') return `At ${pad2(v)}:00`;
    if (kind === 'dom') return `On day ${v}`;
    if (kind === 'month') return MONTH_FULL[v - 1] ?? t;
    if (kind === 'dow') return DOW_FULL[v % 7] ?? t;
  }
  return `Matching ${t}`;
}

function buildHumanExplanation(fields: CronFieldMeta[]): string {
  const [min, hour, dom, month, dow] = fields;
  const parts: string[] = [];

  // Time clause
  if (min.raw === '*' && hour.raw === '*') {
    parts.push('Every minute');
  } else if (/^\*\/(\d+)$/.test(min.raw) && hour.raw === '*') {
    parts.push(`Every ${min.raw.slice(2)} minutes`);
  } else if (/^\*\/(\d+)$/.test(min.raw) && /^(\d+)-(\d+)$/.test(hour.raw)) {
    const [, h1, h2] = hour.raw.match(/^(\d+)-(\d+)$/)!;
    parts.push(`Every ${min.raw.slice(2)} minutes, between ${pad2(Number(h1))}:00 and ${pad2(Number(h2))}:59`);
  } else if (/^\d+$/.test(min.raw) && /^\d+$/.test(hour.raw)) {
    parts.push(`At ${pad2(Number(hour.raw))}:${pad2(Number(min.raw))}`);
  } else if (min.raw === '0' && hour.raw === '*') {
    parts.push('Every hour, on the hour');
  } else if (min.raw === '0' && /^\*\/(\d+)$/.test(hour.raw)) {
    parts.push(`Every ${hour.raw.slice(2)} hours, on the hour`);
  } else {
    parts.push(`${min.description}, ${hour.description.toLowerCase()}`);
  }

  // Day of month
  if (!dom.isWildcard) {
    if (/^\d+$/.test(dom.raw)) {
      const n = Number(dom.raw);
      const suffix = n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th';
      parts.push(`on the ${n}${suffix} of the month`);
    } else {
      parts.push(`on days ${dom.raw} of the month`);
    }
  }

  // Month
  if (!month.isWildcard) {
    if (/^\d+$/.test(month.raw)) {
      parts.push(`in ${MONTH_FULL[Number(month.raw) - 1] ?? month.raw}`);
    } else if (/^(\d+)-(\d+)$/.test(month.raw)) {
      const [, m1, m2] = month.raw.match(/^(\d+)-(\d+)$/)!;
      parts.push(`${MONTH_FULL[Number(m1) - 1] ?? m1} through ${MONTH_FULL[Number(m2) - 1] ?? m2}`);
    } else {
      parts.push(`in months ${month.raw}`);
    }
  }

  // Day of week
  if (!dow.isWildcard) {
    if (/^(\d+)-(\d+)$/.test(dow.raw)) {
      const [, d1, d2] = dow.raw.match(/^(\d+)-(\d+)$/)!;
      parts.push(`${DOW_FULL[Number(d1) % 7]} through ${DOW_FULL[Number(d2) % 7]}`);
    } else if (/^\d+$/.test(dow.raw)) {
      parts.push(`only on ${DOW_FULL[Number(dow.raw) % 7]}`);
    } else {
      const names = dow.values.map((v) => DOW_FULL[v]).join(', ');
      parts.push(`on ${names}`);
    }
  }

  return parts.join(', ');
}

export function parseCron(expression: string): ParsedCron {
  const trimmed = expression.trim();
  const tokens = trimmed.split(/\s+/).filter(Boolean);

  if (tokens.length !== 5) {
    return {
      valid: false,
      error: `Expected 5 space-separated fields (found ${tokens.length})`,
      expression: trimmed,
      explanation: 'Invalid cron expression',
      fields: [],
    };
  }

  const specs: {
    name: string;
    rangeLabel: string;
    min: number;
    max: number;
    kind: 'min' | 'hour' | 'dom' | 'month' | 'dow';
    aliasMap?: { names: string[]; offset: number };
    isDow?: boolean;
  }[] = [
    { name: 'Minute', rangeLabel: '0–59', min: 0, max: 59, kind: 'min' },
    { name: 'Hour', rangeLabel: '0–23', min: 0, max: 23, kind: 'hour' },
    { name: 'Day (month)', rangeLabel: '1–31', min: 1, max: 31, kind: 'dom' },
    {
      name: 'Month',
      rangeLabel: '1–12',
      min: 1,
      max: 12,
      kind: 'month',
      aliasMap: { names: MONTH_NAMES, offset: 1 },
    },
    {
      name: 'Day (week)',
      rangeLabel: '0–6',
      min: 0,
      max: 6,
      kind: 'dow',
      aliasMap: { names: DOW_NAMES, offset: 0 },
      isDow: true,
    },
  ];

  const fields: CronFieldMeta[] = [];

  for (let i = 0; i < 5; i++) {
    const spec = specs[i];
    const parsed = parseFieldValues(tokens[i], spec.min, spec.max, spec.aliasMap, spec.isDow);
    if (parsed.error || parsed.values.length === 0) {
      return {
        valid: false,
        error: `${spec.name}: ${parsed.error ?? 'No matching values'}`,
        expression: trimmed,
        explanation: 'Invalid cron expression',
        fields: [],
      };
    }
    fields.push({
      index: i,
      name: spec.name,
      rangeLabel: spec.rangeLabel,
      raw: tokens[i],
      description: describeField(tokens[i], spec.kind),
      values: parsed.values,
      isWildcard: tokens[i] === '*',
    });
  }

  return {
    valid: true,
    expression: tokens.join(' '),
    explanation: buildHumanExplanation(fields),
    fields,
  };
}

export function getNextCronRuns(
  parsed: ParsedCron,
  count = 6,
  tz: 'local' | 'utc' = 'local',
  fromDate = new Date()
): Date[] {
  if (!parsed.valid || parsed.fields.length !== 5) return [];

  const [minF, hourF, domF, monthF, dowF] = parsed.fields;
  const minSet = new Set(minF.values);
  const hourSet = new Set(hourF.values);
  const domSet = new Set(domF.values);
  const monthSet = new Set(monthF.values);
  const dowSet = new Set(dowF.values);

  const runs: Date[] = [];
  const cursor = new Date(fromDate.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  const maxYear = cursor.getFullYear() + 4;
  let guard = 0;

  while (runs.length < count && guard < 100000) {
    guard++;
    const year = tz === 'utc' ? cursor.getUTCFullYear() : cursor.getFullYear();
    if (year > maxYear) break;

    const month = (tz === 'utc' ? cursor.getUTCMonth() : cursor.getMonth()) + 1;
    if (!monthSet.has(month)) {
      if (tz === 'utc') {
        cursor.setUTCMonth(cursor.getUTCMonth() + 1, 1);
        cursor.setUTCHours(0, 0, 0, 0);
      } else {
        cursor.setMonth(cursor.getMonth() + 1, 1);
        cursor.setHours(0, 0, 0, 0);
      }
      continue;
    }

    const dom = tz === 'utc' ? cursor.getUTCDate() : cursor.getDate();
    const dow = tz === 'utc' ? cursor.getUTCDay() : cursor.getDay();
    // Standard POSIX cron: if both dom and dow are restricted, either matches; if one is wildcard, both must match
    const dayMatches =
      !domF.isWildcard && !dowF.isWildcard
        ? domSet.has(dom) || dowSet.has(dow)
        : domSet.has(dom) && dowSet.has(dow);

    if (!dayMatches) {
      if (tz === 'utc') {
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        cursor.setUTCHours(0, 0, 0, 0);
      } else {
        cursor.setDate(cursor.getDate() + 1);
        cursor.setHours(0, 0, 0, 0);
      }
      continue;
    }

    const hour = tz === 'utc' ? cursor.getUTCHours() : cursor.getHours();
    if (!hourSet.has(hour)) {
      if (tz === 'utc') {
        cursor.setUTCHours(cursor.getUTCHours() + 1, 0, 0, 0);
      } else {
        cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      }
      continue;
    }

    const minute = tz === 'utc' ? cursor.getUTCMinutes() : cursor.getMinutes();
    if (!minSet.has(minute)) {
      cursor.setTime(cursor.getTime() + 60_000);
      continue;
    }

    runs.push(new Date(cursor.getTime()));
    cursor.setTime(cursor.getTime() + 60_000);
  }

  return runs;
}

export function formatRelativeDuration(targetMs: number, nowMs = Date.now()): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  const past = diffSec < 0;

  let text: string;
  if (abs < 60) {
    text = `${abs}s`;
  } else if (abs < 3600) {
    const m = Math.floor(abs / 60);
    text = `${m}m`;
  } else if (abs < 86400) {
    const h = Math.floor(abs / 3600);
    const m = Math.floor((abs % 3600) / 60);
    text = m > 0 ? `${h}h ${m}m` : `${h}h`;
  } else {
    const d = Math.floor(abs / 86400);
    const h = Math.floor((abs % 86400) / 3600);
    text = h > 0 ? `${d}d ${h}h` : `${d}d`;
  }

  return past ? `${text} ago` : `in ${text}`;
}
