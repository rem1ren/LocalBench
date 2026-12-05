import {
  KeyRound,
  ArrowLeftRight,
  Binary,
  Link2,
  Fingerprint,
  Hash,
  Braces,
  FileDiff,
  Database,
  Clock,
  CalendarClock,
  Regex,
} from 'lucide-react';
import type { ToolCategory, ToolDefinition, ToolId } from '../types/tool';

export const DEFAULT_PINNED_TOOLS: ToolId[] = ['jwt-decoder', 'json-to-yaml'];

export const TOOL_CATEGORIES: { id: ToolCategory; label: string }[] = [
  { id: 'encoders', label: 'Encoders' },
  { id: 'formatters', label: 'Formatters' },
  { id: 'time-pattern', label: 'Time & pattern' },
];

export const TOOLS: ToolDefinition[] = [
  {
    id: 'jwt-decoder',
    title: 'JWT decoder',
    subtitle: 'Decode and verify tokens locally in your browser',
    category: 'encoders',
    icon: KeyRound,
    keywords: ['jwt', 'token', 'auth', 'bearer', 'hs256', 'rs256', 'claims', 'jws', 'signature'],
    primaryActionLabel: 'Copy payload',
  },
  {
    id: 'json-to-yaml',
    title: 'JSON to YAML',
    subtitle: 'Convert between JSON, YAML, and TOML locally',
    category: 'formatters',
    icon: ArrowLeftRight,
    keywords: ['json', 'yaml', 'yml', 'toml', 'convert', 'config'],
    primaryActionLabel: 'Copy output',
  },
  {
    id: 'base64',
    title: 'Base64',
    subtitle: 'Encode and decode Base64 and URL-safe Base64 locally',
    category: 'encoders',
    icon: Binary,
    keywords: ['base64', 'b64', 'rfc4648', 'encode', 'decode', 'utf8'],
    primaryActionLabel: 'Copy output',
  },
  {
    id: 'url-encode',
    title: 'URL encode',
    subtitle: 'Encode, decode, and inspect query parameters locally',
    category: 'encoders',
    icon: Link2,
    keywords: ['url', 'uri', 'percent', 'query', 'params', 'encodeURIComponent'],
    primaryActionLabel: 'Copy result',
  },
  {
    id: 'uuid-ulid',
    title: 'UUID & ULID',
    subtitle: 'Generate and inspect unique identifiers offline',
    category: 'encoders',
    icon: Fingerprint,
    keywords: ['uuid', 'v4', 'v7', 'ulid', 'nanoid', 'guid', 'id', 'rfc9562'],
    primaryActionLabel: 'Copy all',
  },
  {
    id: 'hash-generator',
    title: 'Hash generator',
    subtitle: 'Compute cryptographic digests and HMAC locally via Web Crypto',
    category: 'encoders',
    icon: Hash,
    keywords: ['hash', 'sha256', 'sha512', 'sha1', 'sha384', 'hmac', 'digest', 'checksum'],
    primaryActionLabel: 'Copy SHA-256',
  },
  {
    id: 'json-formatter',
    title: 'JSON formatter',
    subtitle: 'Format, validate, minify, and inspect JSON trees locally',
    category: 'formatters',
    icon: Braces,
    keywords: ['json', 'format', 'pretty', 'minify', 'tree', 'validate', 'sort'],
    primaryActionLabel: 'Copy formatted',
  },
  {
    id: 'text-diff',
    title: 'Text diff',
    subtitle: 'Compare text or code side by side with inline highlights',
    category: 'formatters',
    icon: FileDiff,
    keywords: ['diff', 'compare', 'patch', 'split', 'unified', 'changes'],
    primaryActionLabel: 'Copy diff',
  },
  {
    id: 'sql-formatter',
    title: 'SQL formatter',
    subtitle: 'Format and standardize SQL queries across dialects locally',
    category: 'formatters',
    icon: Database,
    keywords: ['sql', 'tsql', 'mssql', 'sql server', 'postgres', 'mysql', 'sqlite', 'query', 'format'],
    primaryActionLabel: 'Copy SQL',
  },
  {
    id: 'unix-timestamp',
    title: 'Unix timestamp',
    subtitle: 'Convert epoch timestamps and inspect time zones locally',
    category: 'time-pattern',
    icon: Clock,
    keywords: ['unix', 'epoch', 'timestamp', 'iso', 'utc', 'date', 'time', 'rfc2822'],
    primaryActionLabel: 'Copy ISO',
  },
  {
    id: 'cron-explainer',
    title: 'Cron explainer',
    subtitle: 'Parse cron schedules and preview upcoming run times',
    category: 'time-pattern',
    icon: CalendarClock,
    keywords: ['cron', 'schedule', 'crontab', 'timer', 'job', 'next runs'],
    primaryActionLabel: 'Copy expression',
  },
  {
    id: 'regex-tester',
    title: 'Regex tester',
    subtitle: 'Test regular expressions with live match and group inspection',
    category: 'time-pattern',
    icon: Regex,
    keywords: ['regex', 'regexp', 'pattern', 'match', 'capture', 'replace', 'groups'],
    primaryActionLabel: 'Copy pattern',
  },
];

export const TOOL_BY_ID: Record<ToolId, ToolDefinition> = Object.fromEntries(
  TOOLS.map((t) => [t.id, t])
) as Record<ToolId, ToolDefinition>;
