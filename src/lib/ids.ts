export type IdKind = 'uuid-v4' | 'uuid-v7' | 'ulid' | 'nanoid';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const NANOID_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';

function formatUuidBytes(bytes: Uint8Array): string {
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateUuidV4(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 9562 variant
  return formatUuidBytes(bytes);
}

let lastV7Ms = 0;
let v7Seq = 0;

export function generateUuidV7(nowMs = Date.now()): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);

  if (nowMs === lastV7Ms) {
    v7Seq = (v7Seq + 1) & 0x0fff;
  } else {
    lastV7Ms = nowMs;
    v7Seq = ((bytes[6] & 0x0f) << 8) | bytes[7];
  }

  // 48-bit big-endian Unix ms timestamp
  const ts = BigInt(nowMs);
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);

  // Version 7 + 12-bit sub-ms sequence / rand_a
  bytes[6] = 0x70 | ((v7Seq >> 8) & 0x0f);
  bytes[7] = v7Seq & 0xff;

  // RFC 9562 variant 10xxxxxx
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  return formatUuidBytes(bytes);
}

export function generateUlid(nowMs = Date.now()): string {
  // 10 chars (48 bits) timestamp
  let time = nowMs;
  const timeChars = new Array<string>(10);
  for (let i = 9; i >= 0; i--) {
    timeChars[i] = CROCKFORD[time % 32];
    time = Math.floor(time / 32);
  }

  // 16 chars (80 bits) cryptographic randomness
  const randBytes = new Uint8Array(16);
  crypto.getRandomValues(randBytes);
  const randChars = Array.from(randBytes, (b) => CROCKFORD[b & 31]);

  return timeChars.join('') + randChars.join('');
}

export function generateNanoId(length = 21): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let id = '';
  for (let i = 0; i < length; i++) {
    id += NANOID_ALPHABET[bytes[i] & 63];
  }
  return id;
}

export function generateIds(
  kind: IdKind,
  count: number,
  options: { uppercase?: boolean; removeHyphens?: boolean } = {}
): string[] {
  const safeCount = Math.max(1, Math.min(50, count));
  const out: string[] = [];
  for (let i = 0; i < safeCount; i++) {
    let id: string;
    switch (kind) {
      case 'uuid-v4':
        id = generateUuidV4();
        break;
      case 'uuid-v7':
        id = generateUuidV7();
        break;
      case 'ulid':
        id = generateUlid();
        break;
      case 'nanoid':
        id = generateNanoId();
        break;
    }
    if (options.removeHyphens && (kind === 'uuid-v4' || kind === 'uuid-v7')) {
      id = id.replace(/-/g, '');
    }
    if (options.uppercase && kind !== 'nanoid') {
      id = id.toUpperCase();
    }
    out.push(id);
  }
  return out;
}

export interface BitSegment {
  label: string;
  bits: number;
  colorClass: string;
}

export interface InspectedIdentifier {
  valid: boolean;
  kind: string;
  versionLabel: string;
  variantLabel: string;
  timestampIso: string | null;
  timestampDisplay: string | null;
  entropyBits: number | null;
  canonical: string;
  segments: BitSegment[];
  error?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
const ULID_REGEX = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i;

function formatUtcDisplay(date: Date): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pad3 = (n: number) => String(n).padStart(3, '0');
  return `${months[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()} · ${pad2(
    date.getUTCHours()
  )}:${pad2(date.getUTCMinutes())}:${pad2(date.getUTCSeconds())}.${pad3(date.getUTCMilliseconds())} UTC`;
}

export function inspectIdentifier(raw: string): InspectedIdentifier {
  const input = raw.trim();
  if (!input) {
    return {
      valid: false,
      kind: 'Empty',
      versionLabel: '—',
      variantLabel: '—',
      timestampIso: null,
      timestampDisplay: null,
      entropyBits: null,
      canonical: '',
      segments: [],
      error: 'Enter a UUID or ULID to inspect',
    };
  }

  if (UUID_REGEX.test(input)) {
    const hex = input.replace(/-/g, '').toLowerCase();
    const canonical = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(
      16,
      20
    )}-${hex.slice(20)}`;
    const version = parseInt(hex[12], 16);
    const variantNibble = parseInt(hex[16], 16);

    let variantLabel = 'Reserved';
    if ((variantNibble & 0x8) === 0) variantLabel = 'NCS backward compatibility';
    else if ((variantNibble & 0xc) === 0x8) variantLabel = 'RFC 9562 / RFC 4122';
    else if ((variantNibble & 0xe) === 0xc) variantLabel = 'Microsoft GUID';

    let versionLabel = `UUID v${version}`;
    let timestampIso: string | null = null;
    let timestampDisplay: string | null = null;
    let entropyBits: number | null = 122;
    let segments: BitSegment[] = [
      { label: 'Random (48b)', bits: 48, colorClass: 'bg-syntax-payload/75' },
      { label: 'Ver (4b)', bits: 4, colorClass: 'bg-syntax-header/80' },
      { label: 'Rand (12b)', bits: 12, colorClass: 'bg-syntax-payload/60' },
      { label: 'Var (2b)', bits: 2, colorClass: 'bg-syntax-signature/80' },
      { label: 'Random (62b)', bits: 62, colorClass: 'bg-syntax-payload/75' },
    ];

    if (version === 7) {
      versionLabel = 'UUID v7 · Time-ordered';
      const ms = Number(BigInt('0x' + hex.slice(0, 12)));
      const d = new Date(ms);
      if (!Number.isNaN(d.getTime())) {
        timestampIso = d.toISOString();
        timestampDisplay = formatUtcDisplay(d);
      }
      entropyBits = 74;
      segments = [
        { label: 'Timestamp (48b)', bits: 48, colorClass: 'bg-syntax-signature/80' },
        { label: 'Ver (4b)', bits: 4, colorClass: 'bg-syntax-header/80' },
        { label: 'Rand A (12b)', bits: 12, colorClass: 'bg-syntax-payload/65' },
        { label: 'Var (2b)', bits: 2, colorClass: 'bg-accent/80' },
        { label: 'Rand B (62b)', bits: 62, colorClass: 'bg-syntax-payload/80' },
      ];
    } else if (version === 4) {
      versionLabel = 'UUID v4 · Random';
      entropyBits = 122;
    } else if (version === 1) {
      versionLabel = 'UUID v1 · Gregorian time';
      entropyBits = 14;
    } else if (version === 5) {
      versionLabel = 'UUID v5 · SHA-1 namespace';
      entropyBits = 0;
    }

    return {
      valid: true,
      kind: 'UUID',
      versionLabel,
      variantLabel,
      timestampIso,
      timestampDisplay,
      entropyBits,
      canonical,
      segments,
    };
  }

  if (ULID_REGEX.test(input)) {
    const upper = input.toUpperCase();
    let ms = 0;
    for (let i = 0; i < 10; i++) {
      const idx = CROCKFORD.indexOf(upper[i]);
      ms = ms * 32 + idx;
    }
    const d = new Date(ms);
    return {
      valid: true,
      kind: 'ULID',
      versionLabel: 'ULID · Lexicographically sortable',
      variantLabel: 'Crockford Base32 (128-bit)',
      timestampIso: Number.isNaN(d.getTime()) ? null : d.toISOString(),
      timestampDisplay: Number.isNaN(d.getTime()) ? null : formatUtcDisplay(d),
      entropyBits: 80,
      canonical: upper,
      segments: [
        { label: 'Timestamp (48b)', bits: 48, colorClass: 'bg-syntax-signature/80' },
        { label: 'Randomness (80b)', bits: 80, colorClass: 'bg-syntax-payload/80' },
      ],
    };
  }

  return {
    valid: false,
    kind: 'Unknown',
    versionLabel: '—',
    variantLabel: '—',
    timestampIso: null,
    timestampDisplay: null,
    entropyBits: null,
    canonical: input,
    segments: [],
    error: 'Input is not a recognized UUID (36 chars) or ULID (26 chars)',
  };
}
