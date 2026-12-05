import type { ReactNode } from 'react';

export function highlightJwt(token: string): ReactNode {
  const parts = token.split('.');
  if (parts.length === 1) {
    return <span className="text-syntax-header">{parts[0]}</span>;
  }
  return (
    <>
      <span className="text-syntax-header">{parts[0]}</span>
      {parts.slice(1).map((part, idx) => {
        const cls =
          idx === 0
            ? 'text-syntax-payload'
            : idx === 1
              ? 'text-syntax-signature'
              : 'text-text-muted';
        return (
          <span key={idx}>
            <span className="text-text-muted">.</span>
            <span className={cls}>{part}</span>
          </span>
        );
      })}
    </>
  );
}

const JSON_TOKEN_REGEX =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

export function highlightJson(
  json: string,
  lineAnnotations?: Record<string, string>
): ReactNode {
  const lines = json.split('\n');
  return lines.map((line, lineIdx) => {
    const tokens: ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    JSON_TOKEN_REGEX.lastIndex = 0;

    let detectedKey: string | null = null;

    while ((match = JSON_TOKEN_REGEX.exec(line)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(
          <span key={`p-${lastIndex}`} className="text-text-muted">
            {line.slice(lastIndex, match.index)}
          </span>
        );
      }
      const raw = match[0];
      let cls = 'text-syntax-number';
      if (raw.startsWith('"')) {
        if (raw.endsWith(':')) {
          cls = 'text-syntax-header';
          detectedKey = raw.slice(1, raw.lastIndexOf('"'));
        } else {
          cls = 'text-syntax-payload';
        }
      } else if (raw === 'true' || raw === 'false' || raw === 'null') {
        cls = 'text-syntax-signature';
      }
      tokens.push(
        <span key={`t-${match.index}`} className={cls}>
          {raw}
        </span>
      );
      lastIndex = match.index + raw.length;
    }

    if (lastIndex < line.length) {
      tokens.push(
        <span key={`e-${lastIndex}`} className="text-text-muted">
          {line.slice(lastIndex)}
        </span>
      );
    }

    const annotation = detectedKey && lineAnnotations?.[detectedKey];

    return (
      <div key={lineIdx} className="leading-[21px]">
        {tokens.length > 0 ? tokens : '\u00A0'}
        {annotation && (
          <span className="ml-3 text-[11px] text-text-muted select-none">// {annotation}</span>
        )}
      </div>
    );
  });
}

export function highlightYaml(yaml: string): ReactNode {
  return yaml.split('\n').map((line, idx) => {
    const commentIdx = line.indexOf('#');
    const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
    const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

    const kvMatch = codePart.match(/^(\s*-?\s*)([^:\s][^:]*)(:)(\s*)(.*)$/);
    if (kvMatch) {
      const [, indent, key, colon, space, val] = kvMatch;
      const valCls = /^(true|false|null|~)$/i.test(val.trim())
        ? 'text-syntax-signature'
        : /^-?\d+(\.\d+)?$/.test(val.trim())
          ? 'text-syntax-number'
          : 'text-syntax-payload';
      return (
        <div key={idx} className="leading-[21px]">
          <span className="text-text-muted">{indent}</span>
          <span className="text-syntax-header">{key}</span>
          <span className="text-text-muted">{colon}</span>
          <span>{space}</span>
          <span className={valCls}>{val}</span>
          {commentPart && <span className="text-text-muted">{commentPart}</span>}
        </div>
      );
    }

    return (
      <div key={idx} className="leading-[21px]">
        <span className="text-syntax-payload">{codePart}</span>
        {commentPart && <span className="text-text-muted">{commentPart}</span>}
        {line.length === 0 && '\u00A0'}
      </div>
    );
  });
}

export function highlightToml(toml: string): ReactNode {
  return toml.split('\n').map((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('#')) {
      return (
        <div key={idx} className="leading-[21px] text-text-muted">
          {line}
        </div>
      );
    }
    if (/^\[.*\]$/.test(trimmed)) {
      return (
        <div key={idx} className="leading-[21px] text-syntax-signature font-medium">
          {line}
        </div>
      );
    }
    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      const left = line.slice(0, eqIdx);
      const right = line.slice(eqIdx + 1);
      const rTrim = right.trim();
      const valCls = /^(true|false)$/.test(rTrim)
        ? 'text-syntax-signature'
        : /^-?\d+(\.\d+)?$/.test(rTrim)
          ? 'text-syntax-number'
          : 'text-syntax-payload';
      return (
        <div key={idx} className="leading-[21px]">
          <span className="text-syntax-header">{left}</span>
          <span className="text-text-muted">=</span>
          <span className={valCls}>{right}</span>
        </div>
      );
    }
    return (
      <div key={idx} className="leading-[21px] text-text-primary">
        {line || '\u00A0'}
      </div>
    );
  });
}

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'APPLY',
  'ON', 'AS', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'TOP', 'DISTINCT', 'GROUP', 'BY', 'HAVING',
  'ORDER', 'ASC', 'DESC', 'OFFSET', 'FETCH', 'NEXT', 'ROWS', 'ONLY', 'LIMIT', 'WITH', 'NOLOCK',
  'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'ALTER', 'DROP', 'TABLE',
  'VIEW', 'INDEX', 'PROCEDURE', 'EXEC', 'EXECUTE', 'DECLARE', 'BEGIN', 'END', 'IF', 'ELSE',
  'CASE', 'WHEN', 'THEN', 'UNION', 'ALL', 'EXISTS', 'BETWEEN', 'LIKE', 'COUNT', 'SUM', 'AVG',
  'MIN', 'MAX', 'COALESCE', 'ISNULL', 'CAST', 'CONVERT', 'OVER', 'PARTITION', 'ROW_NUMBER',
  'GETDATE', 'GETUTCDATE', 'DATEADD', 'DATEDIFF', 'GO', 'OPTION', 'RECOMPILE', 'MERGE', 'USING',
  'MATCHED', 'OUTPUT', 'INSERTED', 'DELETED', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'DEFAULT',
]);

const SQL_TOKEN_REGEX =
  /(--[^\n]*|\/\*[\s\S]*?\*\/|N?'(?:''|[^'])*'|\[[^\]]+\]|@@?[a-zA-Z_][a-zA-Z0-9_]*|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g;

export function highlightSql(sql: string): ReactNode {
  return sql.split('\n').map((line, lineIdx) => {
    const tokens: ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    SQL_TOKEN_REGEX.lastIndex = 0;

    while ((match = SQL_TOKEN_REGEX.exec(line)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(
          <span key={`p-${lastIndex}`} className="text-text-muted">
            {line.slice(lastIndex, match.index)}
          </span>
        );
      }
      const raw = match[0];
      let cls = 'text-text-primary';
      if (raw.startsWith('--') || raw.startsWith('/*')) {
        cls = 'text-text-muted';
      } else if (raw.startsWith("'") || raw.startsWith("N'")) {
        cls = 'text-syntax-payload';
      } else if (raw.startsWith('[')) {
        cls = 'text-text-primary';
      } else if (raw.startsWith('@')) {
        cls = 'text-syntax-signature';
      } else if (/^\d/.test(raw)) {
        cls = 'text-syntax-number';
      } else if (SQL_KEYWORDS.has(raw.toUpperCase())) {
        cls = 'text-syntax-header';
      }
      tokens.push(
        <span key={`t-${match.index}`} className={cls}>
          {raw}
        </span>
      );
      lastIndex = match.index + raw.length;
    }

    if (lastIndex < line.length) {
      tokens.push(
        <span key={`e-${lastIndex}`} className="text-text-muted">
          {line.slice(lastIndex)}
        </span>
      );
    }

    return (
      <div key={lineIdx} className="leading-[21px]">
        {tokens.length > 0 ? tokens : '\u00A0'}
      </div>
    );
  });
}
