---
name: LocalBench Design System
colors:
  surface-deep: "#0f0f10"
  background: "#141415"
  surface-card: "#19191b"
  surface-raised: "#232325"
  border-hairline: "rgba(237, 237, 237, 0.08)"
  text-primary: "#ededed"
  text-secondary: "#a1a1a6"
  text-muted: "#85858b"
  primary: "#ededed"
  on-primary: "#141415"
  accent: "#38bdf8"
  positive: "#4cc38a"
  negative: "#e5484d"
  syntax-header: "#e87a70"
  syntax-payload: "#7aa2f7"
  syntax-signature: "#4cc38a"
typography:
  page-title:
    fontFamily: "Geist, IBM Plex Sans, Inter, sans-serif"
    fontSize: "1.25rem"
    lineHeight: "1.4"
    fontWeight: 500
  section-title:
    fontFamily: "Geist, IBM Plex Sans, Inter, sans-serif"
    fontSize: "0.875rem"
    lineHeight: "1.4"
    fontWeight: 500
  body:
    fontFamily: "Geist, IBM Plex Sans, Inter, sans-serif"
    fontSize: "0.875rem"
    lineHeight: "1.45"
    fontWeight: 400
  caption:
    fontFamily: "Geist, IBM Plex Sans, Inter, sans-serif"
    fontSize: "0.8125rem"
    lineHeight: "1.5"
    fontWeight: 400
  meta:
    fontFamily: "JetBrains Mono, Geist Mono, monospace"
    fontSize: "0.75rem"
    lineHeight: "1.35"
    fontWeight: 400
  code:
    fontFamily: "JetBrains Mono, Geist Mono, monospace"
    fontSize: "0.8125rem"
    lineHeight: "1.6"
    fontWeight: 400
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
rounded:
  keycap: "4px"
  control: "8px"
  card: "12px"
  panel: "16px"
---

# LocalBench Design System

## Overview
LocalBench is a fast, privacy-first, all-in-one developer toolbox that runs 100% client-side in the browser with zero network requests.

- **Product:** Offline-capable browser utilities (JWT decoder, JSON/YAML/TOML converter, encoders, diff, timestamps, regex) built for software engineers.
- **Character:** Precise, calm, technical.
- **World:** Calibration instruments, dark-room code editors, and mechanical keyboards.
- **Moments:** The syntax-highlighted code/token workbench and live decoded output carry the color and craft; all surrounding chrome stays quiet.
- **Signature:** Crisp miniature keyboard keycaps (`Ctrl+K`, `Ctrl+Shift+C`, `Esc` on Windows/Linux; `Cmd+K`, `Cmd+Shift+C`, `Esc` on macOS) across search, toolbars, and the status bar.

## Colors
Built on a pure **Graphite** neutral ramp so engineers can look at the app for hours without visual fatigue. Surfaces remain strictly neutral; color is reserved for code syntax, active focus, and semantic status.

### Dark Mode (Default)
- **Deepest surface (`#0f0f10`):** Sidebar and sunken editor wells.
- **Page background (`#141415`):** Main workspace canvas.
- **Card surface (`#19191b`):** Output cards, editor containers, and floating modals.
- **Raised surface (`#232325`):** Active sidebar rows, inputs, secondary buttons, and keycaps.
- **Hairline border (`rgba(237, 237, 237, 0.08)`):** All dividers, card edges, and input outlines (`1px solid`).
- **Text hierarchy:** Primary `#ededed`, secondary `#a1a1a6`, muted `#85858b` (meta, counts, icons).
- **Primary action:** Off-white `#ededed` fill with `#141415` dark text for deliberate contrast without neon saturation.
- **Accent (`#38bdf8`):** Used sparingly for keyboard focus rings, selection markers, and active input cursors.
- **Semantic states:** Positive/valid/local `#4cc38a`; negative/invalid/error `#e5484d`.
- **Syntax tokens:** Coral `#e87a70` (JWT header / keys), soft blue `#7aa2f7` (JWT payload / strings), muted emerald `#4cc38a` (JWT signature / valid values).

### Light Mode (Optional Toggle)
- **Page background:** `#fafafa` | **Sidebar:** `#f4f4f5` | **Card:** `#ffffff` | **Raised/Input:** `#f4f4f5`
- **Hairline:** `rgba(23, 23, 23, 0.08)`
- **Text:** Primary `#171717`, secondary `#525252`, muted `#737373`
- **Primary action:** `#171717` fill with `#ffffff` text.
- **Semantic states:** Positive `#16a34a`, negative `#dc2626`.

### Strict Color Rules
- Never use hue-to-hue gradients, gradient text, colored glows, colored drop shadows, or radial ambient blobs.
- Never tint app surfaces blue or purple.

## Typography
- **Interface family:** `Geist` (fallback `IBM Plex Sans`, `Inter`, sans-serif).
- **Monospace family:** `JetBrains Mono` (fallback `Geist Mono`, monospace) for code editors, JSON/YAML output, hashes, timestamps, character/byte counts, and keycaps.
- **Weights:** `400` (regular) and `500` (medium) across the entire interface; `600` only if needed on the brand wordmark. Never use `700`–`900` heavy headings.
- **Case & punctuation:** Strictly **sentence case** everywhere (e.g., `Pinned`, `Encoders`, `Encoded token`, `Header`). No uppercase tracked section labels. No exclamation marks. No trailing periods on short titles, subtitles, labels, or status lines.
- **Figures:** Always enable `font-variant-numeric: tabular-nums` on counts, line numbers, timestamps, and byte sizes.
- **Tracking:** `0` letter-spacing on all text under `16px` (never negative tracking on small text). No italics for emphasis.

## Spacing
Every margin, padding, gap, and fixed height sits on a strict **4px grid** (`4, 8, 12, 16, 20, 24, 32`).

- **Inside controls:** `4px` to `12px`.
- **Between navigation rows:** `4px` gap; row height `32px`.
- **Sidebar section spacing:** `24px` above a section label, `8px` below it so labels group tightly with their own items.
- **Sidebar padding:** `16px`.
- **Card internal padding:** `16px` to `20px`.
- **Workspace content padding:** `24px` with `16px` gutter between split panes and `12px` vertical gap between stacked output cards.
- **Workspace top bar height:** `60px`.
- **Bottom status bar height:** `28px`.

## Rounded
Follow the nested radius rule (`inner radius = outer radius - padding`, minimum `4px`):
- **Keycaps, inline code tags, small chips:** `4px`
- **Inputs, buttons, navigation rows:** `8px`
- **Workbench cards and editor panels:** `12px`
- **Floating modals (Command Palette):** `16px`
- Avoid pill-shaped (`9999px`) badges and buttons; use quiet mono metadata or crisp `4px`–`8px` controls instead.

## Elevation
- **Dark mode:** Depth comes exclusively from surface step contrast (`#0f0f10` -> `#141415` -> `#19191b` -> `#232325`) and `1px` hairlines. Active rows and dark buttons may use a subtle top highlight (`inset 0 1px 0 rgba(255, 255, 255, 0.12)`). Floating Command Palette modal uses a soft neutral backdrop dim (`rgba(0, 0, 0, 0.6)`) and `1px` hairline.
- **Light mode:** Hairlines plus minimal neutral shadows (`0 1px 2px rgba(0, 0, 0, 0.05)` on cards, `0 8px 24px rgba(0, 0, 0, 0.06)` on floating modals).

## Components
- **Buttons:** `32px` height in toolbars, `12px`–`16px` horizontal padding, `8px` radius, `13px`–`14px` medium text.
  - *Primary:* `#ededed` background, `#141415` text.
  - *Secondary:* `#232325` background, `1px` hairline border, `#ededed` text.
  - *Ghost/Icon:* Transparent default, `#232325` on hover, `#a1a1a6` icon transitioning to `#ededed`.
- **Keycaps (Signature Detail):** Inline `<kbd>` badge (`4px` radius, `#232325` background, `1px` hairline, `11px`–`12px` JetBrains Mono, `#a1a1a6` text, `2px 6px` padding). Adapts to the host OS (`Ctrl+K` / `Ctrl+Shift+C` on Windows/Linux; `Cmd+K` / `Cmd+Shift+C` on macOS) alongside `Esc` (clear/dismiss).
- **Icons:** `Lucide` outline set exclusively, `16px` size, `1.5px` stroke, colored `#85858b` (never multicolored, never emojis). Fixed `16px` icon box with `8px` gap to label so every label aligns on a single vertical line.
- **Sidebar Navigation:** `248px` fixed width. Brand mark + wordmark + quiet `6px` `#4cc38a` dot with muted mono `Local` text at top; `Ctrl+K` search trigger below; grouped tool rows (`32px` height); compact footer with theme toggle, shortcuts icon, and muted mono `0 network requests`.
- **Workbench Cards:** Header bar (`40px` tall, `1px` bottom hairline) with sentence-case title on the left and quiet mono metadata (`248 chars`) + compact copy/paste actions on the right. Monospace code body with muted line numbers (`#85858b`).
- **Status Bar:** Full-width `28px` bottom bar with `1px` top hairline. Left: shield icon + `Client-side only · Data stays in browser`. Right: OS-aware keycap hints (`Ctrl+K` / `Cmd+K` Switch tool · `Ctrl+Shift+C` / `Cmd+Shift+C` Copy · `Esc` Clear).
- **Motion:** Single easing curve `cubic-bezier(0.22, 1, 0.36, 1)`. `120ms`–`160ms` for hover/focus color and surface transitions (`transition-colors`), `180ms` for command palette fade/rise (`6px`). No pulsing dots, no bounce springs, no `transition-all`.

## Layout & Responsiveness
- **Desktop (`>= 1024px`, primary target):** Full-viewport app shell (`100vh`) with fixed `248px` left sidebar and fluid main workspace (content max-width `1600px`). Active tools use a 50/50 resizable horizontal split pane (Input on left, Decoded/Formatted Output on right) with a `1px` draggable divider.
- **Tablet (`768px`–`1023px`):** Collapsible slide-over sidebar toggled via header menu button; split pane remains two-column or stacks vertically depending on tool density.
- **Mobile (`< 768px`):** Sidebar collapses into a drawer; `Ctrl+K` search button remains accessible in the top bar; split panes stack vertically (Input on top, Output below) with `16px` page padding and minimum `12px` readable text.
