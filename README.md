<div align="center">

# LocalBench

**A fast, keyboard-first, 100% client-side developer toolbox.**

Decode JWTs, convert JSON/YAML/TOML, format T-SQL, inspect diffs, compute Web Crypto hashes, and test regexes — without ever sending a single byte over the network.

[![React](https://img.shields.io/badge/React-19-19191b?style=flat-square&logo=react&logoColor=ededed)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-19191b?style=flat-square&logo=typescript&logoColor=ededed)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-19191b?style=flat-square&logo=vite&logoColor=ededed)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-19191b?style=flat-square&logo=tailwindcss&logoColor=ededed)](https://tailwindcss.com)
[![Privacy](https://img.shields.io/badge/Network_Requests-0-4cc38a?style=flat-square&labelColor=19191b)](#privacy--zero-network-guarantee)
[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-19191b?style=flat-square&labelColor=19191b)](LICENSE)

[Features](#included-tools-12) · [Screenshots](#screenshots) · [Keyboard Shortcuts](#keyboard-shortcuts) · [Quick Start](#quick-start) · [Desktop App](#desktop-app-windows--macos) · [Documentation](#project-documentation)

<br />

<img src="docs/screenshots/jwt-decoder-dark.png" alt="LocalBench JWT decoder in Dark Graphite theme" width="100%" />

</div>

---

## Why LocalBench

Software engineers routinely paste sensitive bearer tokens, connection configs, HMAC secrets, and production SQL queries into ad-filled online utilities. **LocalBench** replaces those tabs with a single, distraction-free workbench that runs entirely inside your browser.

- **Zero runtime network requests** — No backend, no telemetry, no analytics, and no external CDN or Google Fonts requests. Fonts (`Geist` and `JetBrains Mono`) and icons (`lucide-react`) are bundled directly into the static build.
- **Native browser cryptography** — JWT signature verification (`HS256`/`HS384`/`HS512`, `RS*`, `ES*`), `SHA` digests, `HMAC`, and random identifiers run on the native Web Crypto API (`crypto.subtle` and `crypto.getRandomValues`).
- **Keyboard-first workflow** — Jump between all 12 tools and quick actions with `Ctrl+K` (`Cmd+K` on macOS), copy outputs with `Ctrl+Shift+C` (`Cmd+Shift+C` on macOS), and clear active editors with `Esc`.
- **Calm Graphite interface** — Pure neutral Dark and Light Graphite themes with resizable split panes, syntax highlighting, `tabular-nums`, and a viewport-locked status bar.
- **Zero-cost static hosting & desktop build** — Compiles to a pure static bundle deployable anywhere (Cloudflare Pages, GitHub Pages, Netlify, or local `vite preview`), or packages into standalone Windows (`.exe`) and macOS (`.dmg` / `.zip`) desktop apps via Electron.

---

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/sql-formatter-dark.png" alt="SQL formatter in Dark Graphite theme" width="100%" />
      <br />
      <sub><strong>SQL formatter (Dark Graphite)</strong> — Defaults to SQL Server (T-SQL) with syntax highlighting and casing controls</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/text-diff-light.png" alt="Text diff in Light Graphite theme" width="100%" />
      <br />
      <sub><strong>Text diff (Light Graphite)</strong> — Split and unified diff views with inline word-level highlights</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/regex-tester-dark.png" alt="Regex tester in Dark Graphite theme" width="100%" />
      <br />
      <sub><strong>Regex tester (Dark Graphite)</strong> — Live match highlighting, named capture groups, and replace preview</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/command-palette-dark.png" alt="Command Palette overlay opened with Ctrl+K" width="100%" />
      <br />
      <sub><strong>Command Palette (<code>Ctrl+K</code>)</strong> — Fuzzy search across all 12 tools and quick actions</sub>
    </td>
  </tr>
</table>

---

## Included Tools (12)

### Encoders & Auth
| Tool | Capabilities |
| --- | --- |
| **JWT decoder** | Color-coded 3-segment editor, decoded Header & Payload JSON, inline `iat`/`exp`/`nbf` UTC annotations, live expiry status, and client-side HMAC (`HS256`/`384`/`512`) & SPKI PEM (`RS*`/`ES*`) signature verification |
| **Base64** | UTF-8 safe encode and decode, URL-safe (`RFC 4648`) mode, optional padding removal (`=`), live byte counters, and relative size delta |
| **URL encode** | `encodeURIComponent` / `encodeURI` encode & decode with an interactive parsed query parameter table and per-row copy |
| **UUID & ULID** | Cryptographic generator for `UUID v4`, `UUID v7` (`RFC 9562`), `ULID`, and `NanoID` with batch quantity controls plus a live identifier inspector and 128-bit layout breakdown |
| **Hash generator** | Simultaneous `SHA-256`, `SHA-512`, `SHA-1`, and `SHA-384` digests via Web Crypto, optional HMAC secret key mode, uppercase/lowercase toggle, and hash comparator |

### Formatters & Diff
| Tool | Capabilities |
| --- | --- |
| **JSON to YAML** | Bidirectional conversion across `JSON`, `YAML`, and `TOML` with one-click format swap, 2/4-space indentation, syntax highlighting, and live validation |
| **JSON formatter** | Pretty-print with 2/4 spaces, interactive collapsible Tree inspector, Minified view, recursive key sorting, and key/depth/size diagnostics |
| **Text diff** | Split and Unified diff views with word-level inline highlights, ignore-whitespace toggle, swap inputs, addition/deletion counters, and previous/next change navigation |
| **SQL formatter** | Defaults to **SQL Server (`T-SQL`)** with support for `PostgreSQL`, `MySQL`, and `SQLite`, `UPPER`/`lower` keyword casing, 2/4-space indentation, and syntax highlighting |

### Time & Pattern
| Tool | Capabilities |
| --- | --- |
| **Unix timestamp** | Live ticking epoch clock (`Seconds` / `Milliseconds`, Pause/Resume), flexible epoch or ISO 8601 parsing, quick offsets (`-1h`, `+1h`, `+24h`, `+7d`, `Start of day`), and converted format table |
| **Cron explainer** | 5-field POSIX cron parser with plain-English explanations, interactive 5-column field breakdown, next 6 scheduled runs (`Local` / `UTC`), common presets, and quick reference |
| **Regex tester** | Live match highlighting, clickable flags (`g`, `i`, `m`, `s`, `u`), match count and execution timing, expandable named/indexed capture groups, and live replace preview |

---

## Keyboard Shortcuts

LocalBench automatically adapts its shortcuts and keycap hints to your operating system (Windows/Linux `Ctrl` or macOS `Cmd`).

| Windows / Linux | macOS | Action |
| --- | --- | --- |
| `Ctrl+K` | `Cmd+K` | Open or close the Command Palette (fuzzy search all 12 tools + quick actions) |
| `Ctrl+Shift+C` | `Cmd+Shift+C` | Copy the active tool's primary output to clipboard |
| `Esc` | `Esc` | Dismiss an open modal/drawer, or clear the active tool input |
| `?` | `?` | Open the Keyboard Shortcuts reference modal |
| `↑` / `↓` / `Enter` | `↑` / `↓` / `Enter` | Navigate and select items inside the Command Palette |

Preferences (Dark/Light theme, pinned sidebar tools, last active tool, and preferred SQL dialect) are stored locally in `localStorage` under the `localbench:*` namespace.

---

## Privacy & Zero-Network Guarantee

LocalBench enforces a strict client-side boundary:

1. No analytics, crash reporting, or third-party scripts.
2. No external font or icon CDNs (`@fontsource/geist` and `@fontsource/jetbrains-mono` are bundled into `dist/assets/`).
3. User inputs, tokens, and secrets remain exclusively in browser memory and are never serialized into URLs or sent over the network.

---

## Quick Start

### Prerequisites
- **Node.js** `>= 20`
- **npm** `>= 10`

### Installation & Local Development

```bash
git clone https://github.com/rem1ren/LocalBench.git
cd LocalBench
npm install
npm run dev
```

> **Windows PowerShell note:** If execution policy restricts `npm.ps1` / `npx.ps1`, run commands with `npm.cmd` and `npx.cmd`:
>
> ```powershell
> npm.cmd install
> npm.cmd run dev
> ```

Open `http://localhost:5173` in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with HMR |
| `npm run typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `npm run build` | Type-check and generate the production static bundle in `dist/` |
| `npm run preview` | Serve the production build locally for verification |
| `npm run electron:dev` | Launch the Electron desktop app against the Vite dev server |
| `npm run desktop:exe` | Build a standalone portable Windows `.exe` in `release/` |
| `npm run desktop:dist` | Build both portable `.exe` and NSIS installer `.exe` in `release/` |
| `npm run desktop:mac` | Build macOS `.dmg` and `.zip` (`arm64` + `x64`) in `release/` (run on macOS) |
| `npm run desktop:dmg` | Build macOS `.dmg` (`arm64` + `x64`) in `release/` (run on macOS) |

### Desktop App (Windows & macOS)

LocalBench can also be run or packaged as an offline desktop application for Windows and macOS using Electron (`electron/` and `electron-builder.yml`):

```powershell
# Windows: run in desktop development mode
npm.cmd run electron:dev

# Windows: package standalone portable .exe into release/
npm.cmd run desktop:exe
```

```bash
# macOS: run in desktop development mode
npm run electron:dev

# macOS (Apple Silicon & Intel): package .dmg and .zip into release/
npm run desktop:mac
```

---

## Tech Stack

- **Framework:** React 19 + TypeScript (strict mode)
- **Build Tool:** Vite 6 (with split vendor chunks for React, parsers, and `sql-formatter`)
- **Desktop Packaging:** Electron + `electron-builder` (Windows portable & NSIS `.exe`, macOS `arm64`/`x64` `.dmg` & `.zip`)
- **Styling:** Tailwind CSS v4 with semantic CSS custom properties for Graphite Dark/Light themes
- **Fonts & Icons:** `@fontsource/geist`, `@fontsource/jetbrains-mono`, `lucide-react`
- **Parsing Libraries:** `sql-formatter`, `js-yaml`, `smol-toml`, `diff`
- **Cryptography:** Native Browser Web Crypto API (`crypto.subtle`, `crypto.getRandomValues`)

---

## Deployment

`npm run build` produces a self-contained static site in `dist/` with no server requirements.

- **Cloudflare Pages:** Connect the repository, set build command to `npm run build`, and output directory to `dist`.
- **Netlify:** Set build command to `npm run build` and publish directory to `dist`.
- **GitHub Pages:** Automated via [.github/workflows/pages.yml](.github/workflows/pages.yml) on pushes to the `production` branch (`actions/upload-pages-artifact` + `actions/deploy-pages`).

---

## Project Structure & Documentation

```text
LocalBench/
├── AGENTS.md                 # Agent & contributor guide, rules, and doc standards
├── .agents/                  # Source-of-truth product, design, and technical specs
│   ├── DESIGN.md             # Canonical Graphite design system & YAML tokens
│   ├── PRD.md                # Product requirements & 12-tool functional spec
│   ├── DOMAIN.md             # Domain entities, naming conventions, and glossary
│   └── ARCHITECTURE.md       # Stack, zero-network strategy, and state patterns
├── docs/
│   └── screenshots/          # Application screenshots used in README.md
├── electron/                 # Electron main & preload scripts for desktop packaging
├── index.html                # Minimal entry point (no external CDN links)
└── src/
    ├── components/           # Shared layout shell, overlays, and UI primitives
    ├── hooks/                # Theme, clipboard, and localStorage hooks
    ├── lib/                  # Web Crypto, UUID/ULID/NanoID, Cron, and highlighters
    ├── tools/                # Tool registry and all 12 tool modules
    └── types/                # Shared TypeScript interfaces
```

### Project Documentation
- [AGENTS.md](AGENTS.md) — Contributor & AI agent onboarding, non-negotiable rules, and markdown conventions
- [.agents/DESIGN.md](.agents/DESIGN.md) — Visual design system, Graphite color ramps, typography, and spacing grid
- [.agents/PRD.md](.agents/PRD.md) — Full product specification and acceptance criteria
- [.agents/DOMAIN.md](.agents/DOMAIN.md) — Canonical naming table and technical standards glossary
- [.agents/ARCHITECTURE.md](.agents/ARCHITECTURE.md) — System architecture and zero-network bundle strategy

---

## License

Copyright © 2026 remiren (`@rem1ren`).

LocalBench is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](LICENSE) for the full license text.

- You may inspect, run, modify, and redistribute the source code under the terms of `AGPL-3.0`.
- Any distributed builds or publicly hosted/networked instances of modified versions must retain the original copyright and license notices and make their complete corresponding source code available under `AGPL-3.0`.
