# LocalBench — System Architecture

## 1. Architectural Overview
LocalBench is a **zero-backend Single Page Application (SPA)** built with Vite, React, TypeScript, and Tailwind CSS. Every byte of UI, fonts, icons, and parsing/cryptographic logic is bundled locally at build time so the deployed application operates with **0 runtime network requests** and works completely offline.

```text
+-------------------------------------------------------------------+
| LocalBench SPA (100% Client-Side, Static Hosting)                 |
+-------------------------------------------------------------------+
| App Shell (h-screen, flex-col)                                    |
|  +- Sidebar (248px / Mobile Drawer)   +- Workspace (flex-1)       |
|  |   - Brand + Local dot              |   - Tool Header (60px)    |
|  |   - Ctrl+K search trigger          |   - Active Tool Module    |
|  |   - Pinned + Category nav          |     (1 of 12 lazy/direct  |
|  |   - Theme, Shortcuts, 0-net footer |      tool workbenches)    |
|  +- Bottom Status Bar (28px, pinned to viewport bottom)           |
|  +- Global Overlays: CommandPalette (Ctrl+K), ShortcutsModal (?)  |
+-------------------------------------------------------------------+
| Browser Native APIs & Local Libraries                             |
|  - Web Crypto (crypto.subtle, crypto.getRandomValues)             |
|  - localStorage (theme, pinned tools, active tool, SQL dialect)   |
|  - Clipboard API (navigator.clipboard)                            |
|  - Pure-JS libs: js-yaml, smol-toml, diff, sql-formatter          |
+-------------------------------------------------------------------+
```

---

## 2. Technology Stack

| Layer | Choice | Rationale |
| --- | --- | --- |
| Build tool | **Vite 6** | Instant HMR, fast tree-shaken static bundle, zero config overhead |
| UI framework | **React 19 + TypeScript (strict)** | Composable shell + strongly typed tool registry & parsers |
| Styling | **Tailwind CSS v4** + CSS custom properties | Exact `.agents/DESIGN.md` Graphite tokens for Dark & Light themes |
| Icons | **lucide-react** | Uniform `16px`, `1.5px` stroke monochrome outline icons (no CDN) |
| Fonts (self-hosted) | **`@fontsource/geist` & `@fontsource/jetbrains-mono`** | Bundled locally inside `dist/assets/` — guarantees **0 external Google Fonts requests** |
| Data / Parsing libs | `js-yaml`, `smol-toml`, `diff`, `sql-formatter` | Mature, lightweight, pure client-side libraries |
| Cryptography & IDs | Native **Web Crypto API** (`crypto.subtle`, `crypto.getRandomValues`) | Zero dependencies for SHA-1/256/384/512, HMAC, JWT verification, UUID v4/v7, ULID, NanoID |
| Desktop shell (optional) | **Electron + electron-builder** | Packages the same `dist/` bundle into standalone Windows `.exe` (portable & NSIS) and macOS `.dmg` / `.zip` (`arm64` & `x64`) binaries with zero user runtime dependencies |

---

## 3. Directory Structure

```text
LocalBench/
├── AGENTS.md                     # Root guide for agents & contributors
├── .agents/                      # Source-of-truth project specifications
│   ├── DESIGN.md                 # Stitch + unslop visual design system
│   ├── PRD.md                    # Product requirements & functional spec
│   ├── DOMAIN.md                 # Domain model & technical glossary
│   └── ARCHITECTURE.md           # This file
├── index.html                    # Minimal entry point (no external CDN links)
├── package.json
├── tsconfig.json
├── tsconfig.electron.json        # TypeScript config for Electron main & preload
├── vite.config.ts
├── electron-builder.yml          # Windows (.exe) & macOS (.dmg/.zip) packaging config
├── build/
│   └── icon.png                  # 512x512 Graphite app icon
├── electron/
│   ├── main.ts                   # Electron window, menu removal & zero-network guard
│   └── preload.cts               # Sandboxed preload bridge
└── src/
    ├── main.tsx                  # Font imports & React root mount
    ├── index.css                 # Graphite theme CSS variables, Tailwind, keycap & scrollbar rules
    ├── App.tsx                   # AppShell state, keyboard bindings, modals, toast feedback
    ├── types/
    │   ├── desktop.d.ts          # Window.localbenchDesktop Electron preload typing
    │   └── tool.ts               # ToolId, ToolCategory, ToolDefinition, ToolActionHandle
    ├── hooks/
    │   ├── useLocalStorage.ts    # Safe JSON-backed localStorage hook
    │   ├── useTheme.ts           # Dark/Light class synchronization on <html>
    │   └── useClipboard.ts       # Copy helper with transient status feedback
    ├── components/
    │   ├── layout/
    │   │   ├── Sidebar.tsx       # 248px desktop rail + responsive drawer
    │   │   ├── ToolHeader.tsx    # 60px header with pin button & action slot
    │   │   └── StatusBar.tsx     # 28px pinned viewport footer
    │   ├── overlays/
    │   │   ├── CommandPalette.tsx # Ctrl+K fuzzy search modal
    │   │   └── ShortcutsModal.tsx # Keyboard shortcuts reference modal
    │   └── ui/
    │       ├── Button.tsx        # Primary / Secondary / Ghost (32px, 8px radius)
    │       ├── Keycap.tsx        # Signature <kbd> component (4px radius, JetBrains Mono)
    │       ├── Card.tsx          # WorkbenchCard with 40px header & hairline footer
    │       ├── CodeEditor.tsx    # Monospace editor with synchronized line numbers & optional overlay
    │       ├── SegmentedControl.tsx # Quiet raised segmented tabs
    │       └── SplitPane.tsx     # 50/50 or 60/40 resizable split layout with 1px draggable divider
    ├── lib/
    │   ├── crypto.ts             # Web Crypto SHA/HMAC + JWT HS256/384/512 verification
    │   ├── ids.ts                # UUID v4, UUID v7, ULID, NanoID generators + inspector
    │   ├── cron.ts               # 5-field cron parser, English explainer, next-N run calculator
    │   ├── platform.ts           # OS detection & Windows/macOS shortcut labels
    │   └── highlight.ts          # Lightweight syntax tokenizers (JSON, YAML, TOML, SQL, JWT)
    └── tools/
        ├── registry.ts           # Single source of truth for all 12 tools & metadata
        ├── JwtDecoderTool.tsx
        ├── JsonToYamlTool.tsx
        ├── Base64Tool.tsx
        ├── UrlEncodeTool.tsx
        ├── UuidUlidTool.tsx
        ├── HashGeneratorTool.tsx
        ├── JsonFormatterTool.tsx
        ├── TextDiffTool.tsx
        ├── SqlFormatterTool.tsx
        ├── UnixTimestampTool.tsx
        ├── CronExplainerTool.tsx
        └── RegexTesterTool.tsx
```

---

## 4. Key Architectural Patterns

### 4.1 Token-Driven Dark & Light Theming
All colors are defined as semantic CSS variables (`--surface-deep`, `--bg-canvas`, `--surface-card`, `--surface-raised`, `--border-hairline`, `--text-primary`, `--text-secondary`, `--text-muted`, `--btn-primary-bg`, `--btn-primary-text`, `--accent`, `--positive`, `--negative`, `--syntax-header`, `--syntax-payload`, `--syntax-signature`) in `src/index.css`. Switching `.light` / `.dark` on `<html>` updates the entire application instantaneously without prop drilling.

### 4.2 Imperative Tool Action Bridge
Each tool registers `{ copyPrimary, clear, loadSample }` with `App.tsx` via a lightweight ref callback (`onRegisterActions`). This allows:
- Global `Ctrl+Shift+C` to always copy the active tool's primary output.
- Global `Esc` to clear the active tool when no overlay is open.
- Command Palette quick actions (`Copy active output`, `Clear active input`) to operate cleanly on whichever tool is active.

### 4.3 Zero-Network Guarantee
- No `<link href="https://fonts.googleapis.com/...">` or `<script src="https://cdn...">` tags in `index.html`.
- `@fontsource/geist` and `@fontsource/jetbrains-mono` bundle WOFF2 font files locally in `dist/assets/`.
- Every calculation (`crypto.subtle`, `sql-formatter`, `js-yaml`, `smol-toml`, `diff`, cron scheduler, regex matcher) runs strictly in browser memory.

### 4.4 Safety & Responsiveness Guards
- **Regex zero-length loop guard:** Explicitly advances `lastIndex` when `match[0].length === 0` and caps displayed matches (e.g., 500) so patterns like `a*` never freeze the UI thread.
- **Cron iteration cap:** Caps forward minute search to 4 years (`~2.1M` minutes skipped efficiently by stepping month/day/hour/minute rather than brute-forcing every minute) so impossible dates like `Feb 31` fail fast and cleanly.
- **Viewport-locked flex shell:** Outer wrapper uses `h-screen overflow-hidden flex flex-col`; inner main area uses `flex-1 min-h-0 flex` so split-pane cards scroll independently while keeping header and `28px` status bar pinned.

---

## 5. Deployment

### Web (Static Hosting)
Running `npm.cmd run build` outputs a self-contained static directory in `dist/`. Deploy directly to:
- **Cloudflare Pages:** Build command `npm run build`, output directory `dist`.
- **GitHub Pages:** Static workflow ([`.github/workflows/pages.yml`](../.github/workflows/pages.yml)) publishing `dist/` from the `production` branch.
- **Netlify:** Publish directory `dist`.

### Desktop (Windows `.exe` & macOS `.dmg` / `.zip`)
The Electron wrapper packages the same `dist/` frontend alongside `dist-electron/` (`electron/main.ts` + `electron/preload.cts`), enforcing `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, and a `session.defaultSession.webRequest` block on all non-local requests. On macOS (`darwin`), `electron/main.ts` configures a standard application menu (including the `Edit` menu required for native `Cmd+C`/`Cmd+V`/`Cmd+X`/`Cmd+A` in inputs) while keeping the menu bar hidden on Windows/Linux.
- `npm run electron:dev` — Run Vite dev server + Electron window together.
- `npm.cmd run desktop:exe` — Build a standalone portable `.exe` in `release/`.
- `npm.cmd run desktop:dist` — Build both portable `.exe` and NSIS setup `.exe` in `release/`.
- `npm run desktop:mac` — Build macOS `.dmg` and `.zip` (`arm64` + `x64`) in `release/` (run on macOS).
- `npm run desktop:dmg` — Build macOS `.dmg` (`arm64` + `x64`) in `release/` (run on macOS).
