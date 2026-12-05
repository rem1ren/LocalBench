# LocalBench — Agent & Contributor Guide

Welcome to **LocalBench**, a 100% client-side, privacy-first developer toolbox built with Vite, React, TypeScript, and Tailwind CSS.

This root `AGENTS.md` is the entry point for AI coding agents and human contributors. Always consult the specification documents in `.agents/` before making architectural, product, or visual changes.

---

## 1. Project Documentation Map (`.agents/`)

All project specifications live inside `.agents/`:

| File | Purpose | When to Read / Update |
| --- | --- | --- |
| [`.agents/DESIGN.md`](.agents/DESIGN.md) | Canonical design system (YAML tokens, Graphite dark/light palette, typography, 4px spacing grid, nested radii, motion, keycap signature) | Read before any UI edit; update if adding/changing tokens or visual rules |
| [`.agents/PRD.md`](.agents/PRD.md) | Product requirements, global shell rules, keyboard shortcuts, and functional specs for all 12 tools | Read before adding features; update whenever scope or tool behavior changes |
| [`.agents/DOMAIN.md`](.agents/DOMAIN.md) | Canonical tool IDs, sentence-case naming table, core types, and technical standards glossary | Read to keep naming & standards consistent; update when adding tools or entities |
| [`.agents/ARCHITECTURE.md`](.agents/ARCHITECTURE.md) | Tech stack, zero-network bundle strategy, directory layout, state & imperative action patterns | Read before refactoring or adding dependencies; update when structure changes |

---

## 2. Project Initialization & Commands

### Prerequisites
- Node.js `>= 20` and npm `>= 10`
- **Windows PowerShell note:** If PowerShell execution policy blocks `npm.ps1` / `npx.ps1`, invoke **`npm.cmd`** and **`npx.cmd`** instead.

### Setup & Development
```powershell
# Install dependencies
npm.cmd install

# Start local dev server (http://localhost:5173)
npm.cmd run dev

# Type-check without emitting files
npx.cmd tsc --noEmit

# Build static production bundle (dist/)
npm.cmd run build

# Preview production build locally
npm.cmd run preview

# Run Electron desktop app against Vite dev server
npm.cmd run electron:dev

# Build standalone portable Windows .exe (outputs to release/)
npm.cmd run desktop:exe

# Build both portable .exe and NSIS setup .exe (outputs to release/)
npm.cmd run desktop:dist

# Build macOS .dmg and .zip (run on macOS; outputs to release/)
npm run desktop:mac

# Build macOS .dmg only (run on macOS; outputs to release/)
npm run desktop:dmg
```

---

## 3. Non-Negotiable Engineering & Design Rules

### Privacy & Zero-Network Contract
1. **Never introduce runtime network calls.** No analytics, no telemetry, no remote API fetches, and no CDN `<script>` / `<link>` tags in `index.html`.
2. **Self-host fonts and assets.** Keep `Geist` and `JetBrains Mono` bundled via `@fontsource/*` packages so the app runs offline with `0 network requests`.
3. **Never place user-pasted secrets in URLs.** Tokens, HMAC secrets, and queries stay strictly in React memory.

### Visual Craft Rules (`.agents/DESIGN.md` + `unslop`)
1. **Pure Graphite surfaces:** Dark (`#0f0f10` / `#141415` / `#19191b` / `#232325`) and Light (`#f4f4f5` / `#fafafa` / `#ffffff`) with `1px` `8%` hairlines. No blue/purple surface tints.
2. **Zero slop:** Never add hue gradients, gradient text, neon glows, colored shadows, ambient blobs, pulsing dots, emojis in UI chrome, or `transition-all`.
3. **Typography & copy:**
   - `Geist` for UI, `JetBrains Mono` for code, metadata, counts, and keycaps.
   - Weights `400` and `500` (`600` max on the brand wordmark). Never `700`–`900`.
   - **Strictly sentence case** across all labels, headings, buttons, and sidebar sections (no uppercase tracked labels).
   - No exclamation marks and no trailing periods on titles, subtitles, labels, or status lines.
   - Always apply `tabular-nums` to counts, line numbers, timestamps, and sizes.
4. **Icons:** Exclusively `lucide-react`, `16px` (`w-4 h-4`), `strokeWidth={1.5}`, monochrome muted tone, aligned in a single column.
5. **Cross-platform shortcuts:** Display `Ctrl+K` / `Ctrl+Shift+C` on Windows/Linux and `Cmd+K` / `Cmd+Shift+C` on macOS alongside `Esc`, `↑↓`, `Enter` inside `<Keycap>` (`4px` radius).
6. **Viewport-locked shell:** Keep the outer shell `h-screen overflow-hidden` so the `28px` bottom status bar never scrolls below the fold.
7. **SQL formatter default:** Always keep **SQL Server (`T-SQL`)** (`tsql`) as the default SQL dialect.

---

## 4. Adding a New Tool (Checklist)
1. Register the tool's metadata (`id`, `title`, `subtitle`, `category`, `icon`, `keywords`, `primaryActionLabel`) in `src/tools/registry.ts`.
2. Implement the tool component in `src/tools/<Name>Tool.tsx` using shared UI primitives (`Card`, `CodeEditor`, `SplitPane`, `Button`, `SegmentedControl`, `Keycap`).
3. Register its `{ copyPrimary, clear, loadSample }` handlers via `onRegisterActions` so `Ctrl+Shift+C`, `Esc`, and the `Ctrl+K` Command Palette integrate automatically.
4. Update `.agents/PRD.md`, `.agents/DOMAIN.md`, and `.agents/ARCHITECTURE.md` in the same change.

---

## 5. Guidelines for Writing & Maintaining Markdown Docs

When creating or editing markdown files in this repository:
1. **Placement:**
   - Keep `AGENTS.md` (and an optional human `README.md`) in the **repository root**.
   - Place all product, design, domain, and architecture specs inside **`.agents/`** using `UPPER_SNAKE_CASE.md` filenames (e.g., `.agents/PRD.md`, `.agents/DESIGN.md`, `.agents/ARCHITECTURE.md`).
2. **Structure & Tone:**
   - Lead with a clear `# H1` title and brief purpose statement.
   - Use scannable `##` / `###` hierarchy, Markdown tables for mappings/tokens, and fenced code blocks with explicit language tags (`text`, `powershell`, `ts`, `json`).
   - Write crisp, factual prose — no hype, filler adjectives, or exclamation marks.
3. **Source-of-Truth Discipline:**
   - Never duplicate full token tables or long specs across multiple markdown files; link to the owning document in `.agents/` instead.
   - Preserve YAML frontmatter in `.agents/DESIGN.md` so Google Stitch and design tooling can parse it cleanly.
   - Keep docs synchronized with code: any change to shortcuts, default dialects, dependencies, or tool capabilities must be reflected in the corresponding `.agents/*.md` file before finishing a task.
