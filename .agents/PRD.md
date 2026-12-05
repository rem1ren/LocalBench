# LocalBench — Product Requirements & Functional Specification (PRD / SPEC)

## 1. Product Vision
LocalBench is a fast, keyboard-first, privacy-preserving developer toolbox that runs **100% client-side in the browser**. Software engineers regularly paste JWTs, API secrets, database queries, and production configs into ad-filled online utilities. LocalBench eliminates that risk by keeping every transformation strictly local with **zero network requests**, instant startup, and calm, distraction-free craft.

## 2. Core Principles & Non-Goals

### Principles
- **Zero network requests at runtime:** No telemetry, no analytics, no remote API calls, and no external font/CDN fetches once bundled. All computation executes in-browser via standard Web APIs and bundled libraries.
- **Keyboard-first (Windows, Linux & macOS):** Primary shortcuts adapt by OS (`Ctrl+K`, `Ctrl+Shift+C` on Windows/Linux; `Cmd+K`, `Cmd+Shift+C` on macOS) alongside `Esc`, `↑`/`↓`, `Enter`.
- **Calm, zero-slop UI:** Adheres strictly to `.agents/DESIGN.md` — pure Graphite dark/light surfaces, `Geist` + `JetBrains Mono`, sentence-case copy, `4px` spacing grid, uniform `16px` Lucide icons, and no gradients, glows, or emojis.
- **Zero-cost static hosting:** Builds to a static bundle deployable on Cloudflare Pages, GitHub Pages, or Netlify with no backend.

### Non-Goals
- No user accounts, cloud sync, or server-side persistence.
- No remote HTTP client / webhook relay (anything requiring outbound traffic violates the privacy contract).
- No multi-user collaboration or sharing links that leak pasted secrets into URLs.

---

## 3. Global Shell & Cross-Cutting Requirements

### 3.1 App Shell Layout
- **Viewport lock (`h-screen`):** Desktop shell fills `100vh` without outer page scrolling; panes scroll internally so the `28px` status bar remains permanently visible at the bottom.
- **Left Sidebar (`248px` desktop; slide-over drawer `< 1024px`):**
  - Brand bar: terminal icon + `LocalBench` wordmark + `#4cc38a` `6px` dot + `Local`.
  - Command bar trigger: `Search tools` with right-aligned `Ctrl+K` (`Cmd+K` on macOS) keycap.
  - Grouped navigation (32px rows, single aligned icon column):
    - **Pinned** (dynamic, persisted in `localStorage`; defaults to `JWT decoder` and `JSON to YAML`).
    - **Encoders:** `Base64`, `URL encode`, `UUID & ULID`, `Hash generator`.
    - **Formatters:** `JSON formatter`, `Text diff`, `SQL formatter`.
    - **Time & pattern:** `Unix timestamp`, `Cron explainer`, `Regex tester`.
  - Footer: Light/Dark Graphite theme toggle, Keyboard Shortcuts modal trigger, and `0 network requests` indicator.
- **Workspace Header (`60px`):**
  - Left: mobile menu toggle (`< 1024px`), tool title (`20px`, weight `500`), pin/unpin toggle button, and one-line sentence-case subtitle (no trailing period).
  - Right: tool-specific secondary actions (`Sample`, `Clear`, toggles) and primary action (`#ededed` on `#141415` in dark mode).
- **Bottom Status Bar (`28px`):**
  - Left: shield-check icon + `Client-side only · Data stays in browser`.
  - Right: OS-aware keycap hints (`Ctrl+K` / `Cmd+K` Switch tool · `Ctrl+Shift+C` / `Cmd+Shift+C` Copy · `Esc` Clear).

### 3.2 Global Keyboard Shortcuts & Modals
- `Ctrl+K` (`Cmd+K` on macOS): Open/close the **Command Palette** modal (`560px`, centered). Fuzzy-searches all 12 tools (by title, category, keywords, description) plus quick actions (`Toggle light / dark theme`, `Clear active input`, `Copy active output`, `Open keyboard shortcuts`). Full `↑`/`↓`/`Enter`/`Esc` keyboard control.
- `Ctrl+Shift+C` (`Cmd+Shift+C` on macOS): Trigger the active tool's primary copy action with brief visual confirmation (`Copied`).
- `Esc`: Close open modal/drawer first; otherwise clear the active tool's input when focused in the workspace.
- `?` (when not typing in an input/textarea): Open the **Keyboard Shortcuts** modal.

### 3.3 Persistence (`localStorage`)
- Active theme (`dark` default | `light`).
- Pinned tool IDs (`string[]`, default `['jwt-decoder', 'json-to-yaml']`).
- Last active tool ID (`string`, default `'jwt-decoder'`).
- SQL formatter preferred dialect (default `'tsql'`).

---

## 4. Tool Specifications (12 Tools)

### 4.1 JWT decoder (`jwt-decoder`)
- **Subtitle:** `Decode and verify tokens locally in your browser`
- **Layout:** 50/50 split workbench (Left: `Encoded token`; Right: stacked `Header`, `Payload`, `Signature` cards).
- **Capabilities:**
  - Live Base64URL decoding of 3-segment JWTs with 3-color syntax overlay (`#e87a70` header, `#7aa2f7` payload, `#4cc38a` signature) and live character count.
  - `Header` card: syntax-highlighted JSON + copy button.
  - `Payload` card: syntax-highlighted JSON + inline human-readable annotations for standard numeric date claims (`iat`, `exp`, `nbf`) + live validity status (`Valid · Expires in …` or `Expired … ago`).
  - `Signature` card: client-side HMAC (`HS256`, `HS384`, `HS512`) verification via `crypto.subtle` using a user-supplied secret (with optional Base64-encoded secret toggle), plus clear feedback for asymmetric algorithms (`RS*`/`ES*`/`PS*`) when a PEM public key or secret is entered.
  - Actions: `Sample`, `Clear`, `Copy payload` (primary), `Paste`.

### 4.2 JSON to YAML (`json-to-yaml`)
- **Subtitle:** `Convert between JSON, YAML, and TOML locally`
- **Layout:** 50/50 split workbench with centered `28px` swap button on the divider.
- **Capabilities:**
  - Independent source/target format tabs (`JSON`, `YAML`, `TOML`) with live bidirectional conversion (`js-yaml` + `smol-toml`).
  - Indentation toggle (`2 spaces` / `4 spaces`), live line count, syntax-highlighted output, and bottom validation indicator (`Valid JSON` / parse error with line info).
  - Actions: `Sample`, `Clear`, `Copy output` (primary), `Swap`, `Paste`.

### 4.3 Base64 (`base64`)
- **Subtitle:** `Encode and decode Base64 and URL-safe Base64 locally`
- **Layout:** 50/50 split workbench.
- **Capabilities:**
  - Header segmented toggle (`Encode` / `Decode`), UTF-8 safe encoding/decoding via `TextEncoder`/`TextDecoder`.
  - Options: `URL-safe (RFC 4648)` (`-`/`_`) and `No padding (=)`.
  - Displays input byte size, output character count, and relative size delta (`+35.7% size` or `-26.3% size`).
  - Actions: `Sample`, `Clear`, `Copy output` (primary), `Paste`.

### 4.4 URL encode (`url-encode`)
- **Subtitle:** `Encode, decode, and inspect query parameters locally`
- **Layout:** 50/50 split (Left: input; Right: stacked `Decoded/Encoded output` and `Parsed query parameters` cards).
- **Capabilities:**
  - Mode toggle (`Encode` / `Decode`) and function toggle (`encodeURIComponent` / `encodeURI`).
  - Automatically parses URLs or raw query strings into a 2-column `Key` / `Value` table with per-row copy buttons.
  - Actions: `Sample`, `Clear`, `Copy result` (primary), `Paste`.

### 4.5 UUID & ULID (`uuid-ulid`)
- **Subtitle:** `Generate and inspect unique identifiers offline`
- **Layout:** Compact top control bar + 60/40 two-column workbench (`Generated identifiers` / `Inspect identifier`).
- **Capabilities:**
  - Cryptographically secure client-side generation (`crypto.getRandomValues`) for **UUID v4**, **UUID v7** (default, RFC 9562 time-ordered), **ULID** (Crockford Base32), and **NanoID** (21-char URL-safe).
  - Quantity stepper (`1`–`50`, default `5`), `Uppercase`, and `Remove hyphens` toggles.
  - Inspector parses any pasted UUID (v1–v8) or ULID and displays version, variant, embedded UTC timestamp (for UUID v7 & ULID), hex/byte length, and a visual bit-layout bar.
  - Actions: `Regenerate`, `Copy all` (primary), per-row copy & inspect click.

### 4.6 Hash generator (`hash-generator`)
- **Subtitle:** `Compute cryptographic digests and HMAC locally via Web Crypto`
- **Layout:** 50/50 split workbench (`Input text` / `Digests`).
- **Capabilities:**
  - Computes `SHA-256`, `SHA-512`, `SHA-1`, and `SHA-384` simultaneously using `crypto.subtle.digest` (and `HMAC-*` automatically when an optional HMAC secret key is entered).
  - `Lowercase` / `Uppercase` segmented toggle, byte counter, per-algorithm copy button.
  - `Compare hash` input that performs case-insensitive constant-style comparison against all computed digests and highlights the matching algorithm.

### 4.7 JSON formatter (`json-formatter`)
- **Subtitle:** `Format, validate, minify, and inspect JSON trees locally`
- **Layout:** 50/50 split workbench (`Raw JSON` / `Formatted` · `Tree` · `Minified`).
- **Capabilities:**
  - Live JSON validation with key count, max nesting depth, and byte size (`Valid JSON · 18 keys · Depth 3`) or exact error position.
  - View modes: `Formatted` (syntax highlighted with line numbers), `Tree` (interactive collapsible node inspector), and `Minified`.
  - Controls: `2 spaces` / `4 spaces` indent toggle, `Sort keys` recursive toggle.
  - Actions: `Sample`, `Clear`, `Copy formatted` (primary), `Paste`.

### 4.8 Text diff (`text-diff`)
- **Subtitle:** `Compare text or code side by side with inline highlights`
- **Layout:** Compact stats bar + full-width diff workbench card (editable mode & side-by-side / unified diff view).
- **Capabilities:**
  - Line-level and word-level inline diffing via `diff` (`diffLines`, `diffWordsWithSpace`).
  - View toggle (`Split` / `Unified`), `Ignore whitespace` toggle, `Swap`, `Clear`, `Sample`, and Edit/Compare toggle or direct dual editors + live diff panel.
  - Stats bar with `+N additions`, `-N deletions`, `N unchanged`, and previous/next change jump navigation.

### 4.9 SQL formatter (`sql-formatter`)
- **Subtitle:** `Format and standardize SQL queries across dialects locally`
- **Layout:** 50/50 split workbench (`Raw query` / formatted output).
- **Capabilities:**
  - Powered by `sql-formatter`.
  - **Default dialect: SQL Server (`T-SQL`)** (`tsql`), with `PostgreSQL`, `MySQL`, and `SQLite` available in the dialect selector.
  - Built-in realistic **SQL Server T-SQL** sample query (`WITH` CTE, `SELECT TOP (50)`, `[dbo]` bracketed names, `WITH (NOLOCK)`, `@MinTotal` parameter, `ORDER BY`).
  - Controls: dialect dropdown, keyword case (`UPPER` / `lower`), indent (`2 spaces` / `4 spaces`), syntax-highlighted SQL output.
  - Actions: `Sample`, `Clear`, `Copy SQL` (primary), `Paste`.

### 4.10 Unix timestamp (`unix-timestamp`)
- **Subtitle:** `Convert epoch timestamps and inspect time zones locally`
- **Layout:** Top live clock bar card + 50/50 split workbench (`Input` / `Converted formats`).
- **Capabilities:**
  - Live ticking Unix epoch clock (`Seconds` / `Milliseconds` toggle, `Pause`/`Resume`, quick copy).
  - Flexible input accepting Unix seconds, Unix milliseconds (auto-detected), or ISO 8601 date strings, plus quick offset buttons (`-1h`, `+1h`, `+24h`, `+7d`, `Start of day`) and date/time picker inputs.
  - Converted formats table with per-row copy: `ISO 8601 (UTC)`, `Local time` (with detected UTC offset), `Unix seconds`, `Unix milliseconds`, `RFC 2822`, and `Relative`.
  - Actions: `Use current time`, `Copy ISO` (primary).

### 4.11 Cron explainer (`cron-explainer`)
- **Subtitle:** `Parse cron schedules and preview upcoming run times`
- **Layout:** Full-width Expression Hero Card + 50/50 split (`Next 6 scheduled runs` / `Quick reference`).
- **Capabilities:**
  - Standard 5-field cron parser (`minute hour day-of-month month day-of-week`) supporting `*`, lists `,`, ranges `-`, steps `/`, and month/day names (`JAN`–`DEC`, `SUN`–`SAT`).
  - Live plain-English human description directly below the input.
  - 5-column interactive field breakdown strip highlighting the focused/hovered field.
  - Computes the exact **Next 6 scheduled runs** in `Local` or `UTC` time with relative countdowns (`in 12m`, etc.).
  - Preset selector (`Every 15 min (work hours)`, `Every minute`, `Hourly`, `Daily at midnight`, `Weekdays at 09:00`, `Weekly on Sunday`, `Monthly on 1st`).

### 4.12 Regex tester (`regex-tester`)
- **Subtitle:** `Test regular expressions with live match and group inspection`
- **Layout:** Full-width Pattern Bar Card + 50/50 split (`Test string` / stacked `Match details` & `Replace preview`).
- **Capabilities:**
  - Monospace pattern input framed by `/` delimiters, clickable flag toggles (`g`, `i`, `m`, `s`, `u`), live match count + execution timing (`3 matches · 0.4ms`), and safe zero-length match loop protection.
  - Test string editor with synchronized inline match highlight backdrop (`rgba(56, 189, 248, 0.18)`).
  - Expandable `Match details` list showing match index, character range (`start–end`), full match, indexed capture groups, and named capture groups.
  - Live `Replace preview` with replacement pattern input (`$<name>`, `$1`, etc.) and copy button.

---

## 5. Acceptance Criteria
1. All 12 tools work offline with realistic default samples and graceful empty/error states.
2. Zero outbound network requests after page load (verified in browser DevTools / production bundle).
3. Zero TypeScript errors (`tsc --noEmit`) and clean production build (`vite build`).
4. Visual compliance with `.agents/DESIGN.md` and `unslop` checklist (Graphite surfaces, sentence case, `tabular-nums`, OS-appropriate keycaps, no gradients/glows/emojis, pinned `28px` status bar).
