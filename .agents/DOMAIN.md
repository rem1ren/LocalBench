# LocalBench — Domain Model & Glossary

This document defines the canonical domain concepts, naming conventions, data types, and technical standards used across LocalBench. All code identifiers, UI copy, and future documentation should align with these definitions.

---

## 1. Canonical UI Naming & Taxonomy

All UI labels use **strict sentence case** (only the first word and standard acronyms/proper nouns are capitalized).

### Navigation Groups
| Group ID | Display Label | Included Tools |
| --- | --- | --- |
| `pinned` | `Pinned` | Dynamic user-pinned subset (default: `JWT decoder`, `JSON to YAML`) |
| `encoders` | `Encoders` | `Base64`, `URL encode`, `UUID & ULID`, `Hash generator` |
| `formatters` | `Formatters` | `JSON formatter`, `Text diff`, `SQL formatter` |
| `time-pattern` | `Time & pattern` | `Unix timestamp`, `Cron explainer`, `Regex tester` |

### Canonical Tool IDs & Labels
| Tool ID | Display Title | Primary Action Label |
| --- | --- | --- |
| `jwt-decoder` | `JWT decoder` | `Copy payload` |
| `json-to-yaml` | `JSON to YAML` | `Copy output` |
| `base64` | `Base64` | `Copy output` |
| `url-encode` | `URL encode` | `Copy result` |
| `uuid-ulid` | `UUID & ULID` | `Copy all` |
| `hash-generator` | `Hash generator` | `Copy SHA-256` |
| `json-formatter` | `JSON formatter` | `Copy formatted` |
| `text-diff` | `Text diff` | `Copy diff` |
| `sql-formatter` | `SQL formatter` | `Copy SQL` |
| `unix-timestamp` | `Unix timestamp` | `Copy ISO` |
| `cron-explainer` | `Cron explainer` | `Copy expression` |
| `regex-tester` | `Regex tester` | `Copy pattern` |

---

## 2. Core Domain Entities

### `ToolDefinition`
Static metadata registered for each utility in `src/tools/registry.ts`:
- `id: ToolId` — Stable slug used for state, persistence, and routing/hash.
- `title: string` — Sentence-case tool name shown in sidebar, workspace header, and Command Palette.
- `subtitle: string` — Single-line description without a trailing period.
- `category: ToolCategory` — One of `'encoders' | 'formatters' | 'time-pattern'`.
- `icon: LucideIcon` — Single uniform `16px` (`1.5px` stroke) icon from `lucide-react`.
- `keywords: string[]` — Search synonyms for `Ctrl+K` (`Cmd+K` on macOS) fuzzy matching (e.g., `tsql`, `mssql`, `hmac`, `epoch`).
- `primaryActionLabel: string` — Label for the primary toolbar button / `Ctrl+Shift+C` (`Cmd+Shift+C` on macOS) action.

### `ToolActionHandle`
Imperative bridge exposed by each active tool to the global shell so global shortcuts and Command Palette actions work uniformly across every tool:
- `copyPrimary(): string | null` — Returns/copies the active tool's primary output (`Ctrl+Shift+C` / `Cmd+Shift+C`).
- `clear(): void` — Resets the active tool's input (`Esc` when no modal is open).
- `loadSample?(): void` — Populates the tool with a realistic local example.

### `AppPreferences`
Persisted locally in `localStorage` under the `localbench:` namespace:
- `localbench:theme` — `'dark' | 'light'` (default `'dark'`).
- `localbench:pinned` — `ToolId[]` (default `['jwt-decoder', 'json-to-yaml']`).
- `localbench:active-tool` — `ToolId` (default `'jwt-decoder'`).
- `localbench:sql-dialect` — `'tsql' | 'postgresql' | 'mysql' | 'sqlite'` (default `'tsql'`).

---

## 3. Technical Glossary & Standards

- **Base64 / Base64URL (RFC 4648):** Binary-to-text encoding using 64 ASCII characters. Standard Base64 uses `+`, `/`, and `=` padding; URL-safe Base64 substitutes `-` and `_` and commonly strips `=`. All string inputs are UTF-8 encoded before Base64 conversion.
- **Cron Expression (5-Field POSIX):** Space-delimited schedule `<minute> <hour> <day-of-month> <month> <day-of-week>` where minute is `0–59`, hour is `0–23`, day of month is `1–31`, month is `1–12`, and day of week is `0–6` (`0` = Sunday; `7` accepted as alias for Sunday).
- **Graphite Ramp:** LocalBench's strictly neutral (zero blue/purple saturation) surface palette (`#0f0f10`, `#141415`, `#19191b`, `#232325` in dark mode; `#f4f4f5`, `#fafafa`, `#ffffff` in light mode).
- **HMAC (Hash-based Message Authentication Code):** Keyed cryptographic digest (`HMAC-SHA256`, `HMAC-SHA384`, `HMAC-SHA512`, `HMAC-SHA1`) computed natively via the browser's Web Crypto API (`crypto.subtle`).
- **JWT / JWS (RFC 7519 / RFC 7515):** Compact token formatted as `base64url(header).base64url(payload).base64url(signature)`. Standard NumericDate claims (`iat`, `exp`, `nbf`) represent seconds since the Unix epoch (`1970-01-01T00:00:00Z`).
- **NanoID:** Compact, URL-safe, cryptographically random string ID (21 chars from `A-Za-z0-9_-` by default, ~126 bits of entropy).
- **T-SQL (Transact-SQL / SQL Server):** Microsoft SQL Server's SQL dialect — the **default dialect** in LocalBench's SQL formatter. Characterized by `TOP (N)`, `[dbo].[Object]` square-bracket identifiers, `@parameter` variables, `OFFSET ... FETCH NEXT`, `CROSS APPLY`, `WITH (NOLOCK)`, and `GO` batch separators.
- **ULID (Universally Unique Lexicographically Sortable Identifier):** 128-bit identifier encoded as 26 Crockford Base32 characters: 48-bit millisecond Unix timestamp prefix + 80 bits of cryptographic randomness.
- **Unix Epoch Timestamp:** Elapsed time since `1970-01-01T00:00:00Z`, represented in **seconds** (10 digits for contemporary dates) or **milliseconds** (13 digits).
- **UUID v4 / UUID v7 (RFC 9562):** 128-bit identifiers formatted as `8-4-4-4-12` hex digits. `v4` is purely random (122 random bits); `v7` embeds a 48-bit big-endian Unix millisecond timestamp for database-friendly monotonic sorting.
- **Web Crypto API (`window.crypto.subtle`):** Browser-native cryptographic primitive used by JWT Signature verification and Hash generator so cryptographic operations run without external servers or insecure polyfills.
- **Workbench:** The main interactive area below the `60px` header and above the `28px` status bar, typically composed of a 50/50 split pane or a top control card paired with two structured columns.
