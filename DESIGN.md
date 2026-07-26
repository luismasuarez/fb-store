---
name: FB Store
description: Dashboard for Facebook Marketplace store automation
colors:
  market-green: "oklch(0.841 0.238 128.85)"
  market-green-bright: "oklch(0.768 0.233 130.85)"
  market-green-foreground: "oklch(0.405 0.101 131.063)"
  surface-bg: "oklch(1 0 0)"
  surface-bg-dark: "oklch(0.148 0.004 228.8)"
  surface-card: "oklch(1 0 0)"
  surface-card-dark: "oklch(0.218 0.008 223.9)"
  body-text: "oklch(0.148 0.004 228.8)"
  body-text-dark: "oklch(0.987 0.002 197.1)"
  muted-text: "oklch(0.56 0.021 213.5)"
  muted-bg: "oklch(0.963 0.002 197.1)"
  muted-bg-dark: "oklch(0.275 0.011 216.9)"
  destructive-red: "oklch(0.577 0.245 27.325)"
  destructive-red-dark: "oklch(0.704 0.191 22.216)"
  border-subtle: "oklch(0.925 0.005 214.3)"
  border-subtle-dark: "oklch(1 0 0 / 10%)"
  sidebar-bg: "oklch(0.987 0.002 197.1)"
  sidebar-bg-dark: "oklch(0.218 0.008 223.9)"
  sidebar-primary: "oklch(0.648 0.2 131.684)"
  sidebar-primary-dark: "oklch(0.768 0.233 130.85)"
typography:
  display:
    fontFamily: "'Outfit Variable', sans-serif"
    fontSize: "clamp(1.5rem, 4vw, 2rem)"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "'Outfit Variable', sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.4
  body:
    fontFamily: "'Outfit Variable', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Outfit Variable', sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "'Outfit Variable', sans-serif"
    fontSize: "0.625rem"
    fontWeight: 400
    lineHeight: 1.3
rounded:
  sm: "0.375rem"
  md: "0.5rem"
  lg: "0.625rem"
  xl: "0.875rem"
  "2xl": "1.125rem"
  "3xl": "1.375rem"
  "4xl": "1.625rem"
components:
  button-primary:
    backgroundColor: "{colors.market-green}"
    textColor: "{colors.market-green-foreground}"
    rounded: "{rounded['2xl']}"
    padding: "0.75rem 1rem"
    height: "2rem"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.body-text}"
    rounded: "{rounded['2xl']}"
    padding: "0.75rem 1rem"
    height: "2rem"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.body-text}"
    rounded: "{rounded['2xl']}"
    padding: "0.5rem"
    height: "2rem"
  button-destructive:
    backgroundColor: "{colors.destructive-red} / 10%"
    textColor: "{colors.destructive-red}"
    rounded: "{rounded['2xl']}"
    padding: "0.75rem 1rem"
    height: "2rem"
  input:
    backgroundColor: "{colors.muted-bg} / 50%"
    textColor: "{colors.body-text}"
    rounded: "{rounded['2xl']}"
    padding: "0.25rem 0.625rem"
    height: "2rem"
  card:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.body-text}"
    rounded: "min({rounded['4xl']}, 24px)"
    padding: "1.25rem"
  badge:
    backgroundColor: "{colors.market-green}"
    textColor: "{colors.market-green-foreground}"
    rounded: "{rounded['2xl']}"
    padding: "0.125rem 0.5rem"
    height: "1.25rem"
  switch:
    backgroundColor: "{colors.muted-bg} / 90%"
    rounded: "{rounded['2xl']}"
    height: "1.25rem"
    width: "2rem"
  sidebar-menu-button:
    backgroundColor: "transparent"
    textColor: "{colors.body-text}"
    rounded: "{rounded.xl}"
    padding: "0.5rem 0.75rem"
    height: "2rem"
---

# Design System: FB Store

## Overview

**Creative North Star: "The Workshop"**

FB Store's design language treats the dashboard as a craftsman's bench — a focused, organized workspace where raw materials (scraped posts) are processed into finished goods (Marketplace listings). Everything is within arm's reach, surfaces are clean and uncluttered, and the tools themselves are unobtrusive.

The system operates in two distinct atmosphere: a **dark workshop** (default) that feels like a late-night session — immersive, reduced visual noise, data forward — and a **bright workshop** for daytime use. In both modes, the green accent acts as a signal light: active, successful, ready. Red and amber are reserved for errors and warnings.

The Workshop is approachable, not intimidating. Curved edges keep it from feeling cold or industrial. Typography is generous and airy (Outfit's open counters and geometric clarity). Motion is restrained — a subtle press, a gentle fade, nothing theatrical.

**Key Characteristics:**
- Soft, generous rounding (`rounded-2xl` at 1.125rem is the default — even buttons and inputs)
- One typeface family (Outfit Variable) across all roles; hierarchy expressed through size and weight, not face changes
- Dark-first by default, light as an explicit opt-out
- The green accent is sparse and intentional — never decorative, always informational
- Subtle glass-morphism on overlays (backdrop blur + saturation on popovers, dropdowns, dialogs)
- Card-based layout with consistent internal spacing (`[--card-spacing:--spacing(5)]` = 1.25rem)
- Shadows are low and ambient (not lifted or dramatic); elevation is communicated through tonal layering rather than lift

## Colors

The palette is anchored by **Market Green** — an energetic, transactional green that signals activity, success, and readiness. It appears only where something is actionable, live, or complete. Neutrals carry a cool-blue undertone (OKLCH hue ~200-230) that gives even the light mode a slightly technical feel.

### Primary
- **Market Green** (`oklch(0.841 0.238 128.85)` / dark: `oklch(0.768 0.233 130.85)`): The single accent. Used for primary buttons, active nav indicators, status dots, icon highlights, and anything that signals "go." In dark mode it brightens to maintain legibility.
- **Market Green Foreground** (`oklch(0.405 0.101 131.063)`): Text on Market Green backgrounds. A deep, saturated forest hue.
- **Sidebar Primary** (`oklch(0.648 0.2 131.684)` / dark: `oklch(0.768 0.233 130.85)`): The logo icon and brand mark in the sidebar. Slightly more subdued than the full primary in light mode to avoid competing with content-area accents.

### Neutral
- **Surface Background** (`oklch(1 0 0)` / dark: `oklch(0.148 0.004 228.8)`): The page canvas. White in light, a deep blue-black (not pure black) in dark.
- **Surface Card** (`oklch(1 0 0)` / dark: `oklch(0.218 0.008 223.9)`): Card and elevated surface backgrounds. In dark mode, one step lighter than the page canvas.
- **Body Text** (`oklch(0.148 0.004 228.8)` / dark: `oklch(0.987 0.002 197.1)`): Primary text color. Near-black with a blue tilt; near-white in dark mode.
- **Muted Text** (`oklch(0.56 0.021 213.5)`): Secondary text, placeholders, labels, metadata. Medium blue-gray.
- **Muted Background** (`oklch(0.963 0.002 197.1)` / dark: `oklch(0.275 0.011 216.9)`): Subtle surface tint for secondary states, skeleton loading, tab list backgrounds.
- **Border Subtle** (`oklch(0.925 0.005 214.3)` / dark: `oklch(1 0 0 / 10%)`): Low-contrast borders and dividers. Almost invisible in dark mode — a ghost of a line.

### Semantic
- **Destructive Red** (`oklch(0.577 0.245 27.325)` / dark: `oklch(0.704 0.191 22.216)`): Error states, destructive actions, failure indicators. Used sparingly.
- **Success Green** (emerald-500 equivalent): Positive feedback — new posts found, completed operations. Distinct from Market Green by being cooler and more saturated.

### Named Rules
**The Signal Green Rule.** Market Green covers ≤5% of any screen. It is not a decorative accent, it is a signal. If a green element is not telling the operator something (active, ready, complete, clickable), it does not belong.

## Typography

**Display Font:** Outfit Variable (with system sans-serif fallback)
**Body Font:** Outfit Variable (with system sans-serif fallback)

**Character:** Outfit's geometric clarity with open, airy counters gives the dashboard a friendly, approachable feel — technical without feeling cold. Using a single family across all roles creates a uniform texture where hierarchy is communicated purely through size and weight, not face changes.

### Hierarchy
- **Display** (Semibold 600, `clamp(1.5rem, 4vw, 2rem)`, 1.2): Dashboard welcome or empty-state headlines only. Rare.
- **Title** (Medium 500, 1rem / 16px, 1.4): Card titles, dialog headers, section titles. Uses `font-heading` class but maps to the same font-family.
- **Body** (Regular 400, 0.875rem / 14px, 1.5): The default text size for all content — table cells, descriptions, form labels, paragraph text.
- **Label** (Medium 500, 0.75rem / 12px, 1.4): Stat card metric labels, sidebar group labels, badge text.
- **Caption** (Regular 400, 0.625rem / 10px, 1.3): "Coming soon" notices, tertiary metadata.

### Named Rules
**The Single Voice Rule.** One typeface. Hierarchy is expressed exclusively through size and weight. No serif-for-headings, no mono-for-code. Outfit does everything.

## Layout

The layout is a fixed sidebar + fluid content area pattern. The sidebar is 16rem (256px) wide in desktop, collapsing to icon-only (3rem) or off-canvas on mobile (18rem). The content area fills remaining viewport width with `p-6 lg:p-8` (1.5rem → 2rem) padding.

Content inside the content area uses a responsive grid: `grid gap-4 sm:grid-cols-2 lg:grid-cols-4` for stat cards, and full-width single-column for everything else. Cards sit within a `space-y-8` (2rem) vertical rhythm.

No fixed-width containers — content stretches to fill available space. Tables overflow with horizontal scroll rather than wrapping. All whitespace is on the Tailwind v4 spacing scale (multiples of 0.25rem).

## Elevation & Depth

This system is predominantly **tonally flat** — depth is communicated through color layering rather than shadows. The sidebar sits on its own color surface (`--sidebar`), visually distinct from the content area without a drop shadow between them.

Shadows exist but are restrained:
- **Card shadow:** `shadow-sm` — a subtle ambient shadow below cards and elevated surfaces. Barely perceptible; its role is to separate card from canvas, not to lift.
- **Popover/Dropdown shadow:** `shadow-lg` — stronger shadow for floating panels (select dropdowns, context menus, dialogs). Combined with the glass-morphism backdrop (`backdrop-blur-2xl backdrop-saturate-150` on the pseudo-element).
- **Dialog overlay:** `shadow-xl` — the highest elevation. Only modal dialogs reach this level.
- **No hover-lift.** Buttons do not rise on hover. The hover state is a color change, not a shadow change.

### Named Rules
**The Flat-By-Default Rule.** Elevation is the exception, not the rule. Flat surfaces sit in the workshop; only temporary floating elements (popovers, menus, dialogs) cast shadows.

## Shapes

Corner rounding is one of the system's defining characteristics — **generous and consistent**.

The radius scale:
- **Buttons, Inputs, Badges, Select triggers, Tabs, Switch:** `rounded-2xl` (1.125rem) — the default corner for all interactive elements
- **Cards:** `rounded-[min(var(--radius-4xl),24px)]` (capped at 24px) — the most rounded surface
- **Sidebar menu items:** `rounded-xl` (0.875rem) — slightly tighter than interactive elements
- **Popovers, Dropdowns, Dialogs, Select content:** `rounded-2xl` (1.125rem)
- **Tooltips:** `rounded-xl` (0.875rem)
- **Skeleton loaders:** `rounded-2xl` (1.125rem)
- **Dialog close button:** sits on a `rounded-xl` circular `bg-secondary` background

No sharp corners anywhere in the system. Every surface has at least `rounded-sm` (0.375rem), but in practice every interactive element starts at `rounded-xl` (0.875rem).

Borders are hairline (`ring-1`) and low-contrast: `ring-foreground/5` in light mode, `ring-foreground/10` in dark. They are not structural — they provide just enough definition on hover or for card edges.

## Components

### Buttons

The button is the most polymorphic component in the system.

- **Shape:** Rounded (`rounded-2xl`, 1.125rem). All variants share this shape.
- **States:** Hover uses opacity or mix (`hover:bg-primary/80`), focus uses a colored ring (`focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30`), active presses down 1px (`active:translate-y-px`). Disabled at 50% opacity.
- **Sizes:** `xs` (h-6, 24px), `sm` (h-7, 28px), `default` (h-8, 32px), `lg` (h-9, 36px), plus icon-only variants.

**Primary** — Market Green background, dark green text (`bg-primary text-primary-foreground`). Use for the single primary action in a view.

**Outline** — Transparent background with a border, gray-blue text (`border-border bg-background`). Use for secondary actions alongside a primary.

**Secondary** — Gray-blue tinted background (`bg-secondary`). Use when the distinction between primary and outline is too strong.

**Ghost** — Transparent with hover fill (`hover:bg-muted`). Use for toolbar icons, sidebar triggers, inline actions.

**Destructive** — Tinted red background, red text (`bg-destructive/10 text-destructive`). Use for delete, remove, and irreversible actions.

**Link** — Text-only with underline on hover (`text-primary underline-offset-4 hover:underline`). Use for inline navigation.

### Cards

Cards are the primary content container across the dashboard.

- **Shape:** Generously rounded (up to 24px, `rounded-[min(var(--radius-4xl),24px)]`).
- **Background:** Uses `--card` color (white in light, layered dark in dark).
- **Border:** Thin, subtle ring (`ring-1 ring-foreground/5`, dark: `ring-foreground/10`).
- **Shadow:** `shadow-sm` — low ambient.
- **Internal padding:** 1.25rem (`py-5`, `px-(--card-spacing)` where `--card-spacing: --spacing(5)`).
- **Card title:** `font-heading text-base font-medium` — uses Outfit at 16px medium weight.

Cards have a consistent structure: optional `CardHeader` (title + optional description/action), `CardContent`, and optional `CardFooter`. The header can show an icon alongside the title (icons are always small, 16px, in Market Green).

### Inputs

- **Shape:** `rounded-2xl` (1.125rem), matching buttons.
- **Style:** Filled with a subtle tint (`bg-input/50`), no visible border at rest. The fill is barely perceptible — it distinguishes input from card surface without drawing attention.
- **Focus:** A cyan-blue ring appears (`focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30`).
- **Error:** Red border with red ring (`aria-invalid:border-destructive aria-invalid:ring-destructive`).
- **Disabled:** 50% opacity, no pointer events.
- **Height:** `h-8` (32px), matching default button size.

### Select

- **Trigger shape:** `rounded-2xl` (1.125rem), same as input.
- **Trigger style:** Same filled tint as input (`bg-input/50`), with a chevron icon in muted text.
- **Dropdown panel:** Glass-morphism style — `bg-popover/70` with `backdrop-blur-2xl backdrop-saturate-150` on a pseudo-element. Shadow `shadow-lg ring-1 ring-foreground/5`.
- **Items:** `rounded-xl` (0.875rem) highlight on hover/focus.

### Badges

- **Shape:** `rounded-2xl` (1.125rem).
- **Height:** `h-5` (20px) — compact.
- **Variants:** Default (Market Green), Secondary (muted tint), Destructive (red tint), Outline (border), Ghost, Link. Same variant pattern as buttons.

### Tabs

- **Shape:** `rounded-2xl` (1.125rem) for the list container, individual triggers also `rounded-2xl`.
- **Default variant:** "Pill" style — muted background for the list, white/card background for the active tab (`data-active:bg-background`).
- **Line variant:** No container background; active tab gets an underline indicator. Use for section navigation within cards.

### Switch

- **Shape:** `rounded-2xl` (1.125rem).
- **Style:** Thin border (2px), filled in checked state with Market Green (`data-checked:bg-primary`). Unchecked state is a subtle filled gray (`data-unchecked:bg-input/90`).
- **Thumb:** White circle (`bg-background`), same `rounded-2xl` shape. In dark mode, checked thumb uses `bg-primary-foreground` (dark green), unchecked uses `bg-foreground` (white).
- **Sizes:** Default (h-5, 20px) and `sm` (h-4, 16px).

### Sidebar

- **Width:** 16rem (256px) expanded, 3rem (48px) collapsed, 18rem (288px) on mobile.
- **Background:** Uses dedicated `--sidebar` color — subtly distinct from the content area.
- **Items:** `rounded-xl` (0.875rem) menu buttons. Active state gets a filled accent background (`data-active:bg-sidebar-accent`) and medium font weight.
- **Header:** Logo icon in Sidebar Primary green + "FB Store" wordmark in semibold.
- **Collapse behavior:** Animated width transition (`duration-200 ease-linear`). On mobile, opens as a sheet overlay.

### Dialog

- **Overlay:** Black at 30% with backdrop blur (`bg-black/30 supports-backdrop-filter:backdrop-blur-sm`).
- **Panel:** Same glass-morphism style as dropdowns — `bg-popover` with shadow `shadow-xl ring-1 ring-foreground/5`.
- **Shape:** `rounded-[min(var(--radius-4xl),24px)]` (capped at 24px).
- **Close button:** Ghost variant button, `bg-secondary` for visibility, positioned top-right.
- **Title:** `font-heading text-base font-medium` — same as card titles.
- **Animation:** Fade-in with zoom-in-95 entrance, fade-out with zoom-out-95 exit.

### Tables

- **Style:** Clean, minimal. No vertical borders, only horizontal dividers (`border-b` on rows).
- **Cells:** Compact padding (`p-2`), `whitespace-nowrap` to prevent text wrapping in data columns.
- **Row hover:** Subtle background tint (`hover:bg-muted/50`).
- **Header:** Left-aligned, medium weight, `whitespace-nowrap`.

### Tooltips

- **Shape:** `rounded-xl` (0.875rem).
- **Style:** Dark background (`bg-foreground`), light text — effectively inverted from the surface.
- **Position:** Flexible (side-based), with an arrow indicator.
- **Animation:** Fade-in with zoom-in-95.

### Skeleton / Loading

- **Shape:** `rounded-2xl` (1.125rem) — matches the radius of whatever content it's placeholder-ing.
- **Style:** Muted background color with a `animate-pulse` opacity pulse. No shimmer effect.

### Breadcrumb

- **Style:** Inline, text-sm, separated by a small chevron icon or slash in muted text. Current page is rendered as text (not a link).

### Named Rules
**The Consistent Corner Rule.** Every interactive element shares the same `rounded-2xl` (1.125rem) corner radius. Cards and modals may round further (up to 24px), but no interactive control is sharper than 1.125rem.

## Do's and Don'ts

### Do:
- **Do** use Market Green sparingly — it is a signal, not a theme. One green element per card or section is plenty.
- **Do** keep the sidebar collapsed when working in full-data views; every pixel of horizontal space matters for table content.
- **Do** use ghost buttons for toolbar and sidebar actions; use filled buttons only for primary calls to action.
- **Do** wrap card titles in `font-heading` to maintain the typographic hierarchy.
- **Do** use the same corner radius for all interactive elements within the same surface.

### Don't:
- **Don't** add decorative shadows to cards or buttons. Shadows are for floating elements only.
- **Don't** use a different font family — not for headings, not for code, not for quotes. Outfit covers everything.
- **Don't** place two green accent elements in the same card unless one is an icon and the other is a status indicator.
- **Don't** use the destructive red variant for anything less than an irreversible action.
- **Don't** wrap table cell content unless the column is explicitly a description column.
- **Don't** invent new corner radii — stick to the `rounded-2xl` (interactive) / `up to 24px` (container) duality.
