import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export type ToolId =
  | 'jwt-decoder'
  | 'json-to-yaml'
  | 'base64'
  | 'url-encode'
  | 'uuid-ulid'
  | 'hash-generator'
  | 'json-formatter'
  | 'text-diff'
  | 'sql-formatter'
  | 'unix-timestamp'
  | 'cron-explainer'
  | 'regex-tester';

export type ToolCategory = 'encoders' | 'formatters' | 'time-pattern';

export interface ToolDefinition {
  id: ToolId;
  title: string;
  subtitle: string;
  category: ToolCategory;
  icon: LucideIcon;
  keywords: string[];
  primaryActionLabel: string;
}

export interface ToolActionHandle {
  copyPrimary: () => string | null;
  clear: () => void;
  loadSample?: () => void;
}

export interface ToolComponentProps {
  onRegisterActions: (actions: ToolActionHandle) => void;
  onNotify: (message: string) => void;
  setHeaderActions: (node: ReactNode) => void;
}
