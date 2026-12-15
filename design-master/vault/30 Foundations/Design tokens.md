---
type: foundation
keywords: [tokens, design tokens, css variables, theme, system, variables, custom properties]
tags: [foundation]
---
# Design tokens

Write tokens before components. Components never contain raw hex, px spacing or ms durations.

## The minimum set
- **Colour:** `--bg`, `--surface`, `--raised`, `--border`, `--ink`, `--ink-2` (muted), `--accent`, `--on-accent`, `--success`, `--warning`, `--danger`.
- **Type:** `--font-display`, `--font-text`, `--font-mono`, and the steps from [[Type scale]].
- **Space:** `--space-1..10` from [[Spacing and grid]].
- **Shape:** `--radius-sm`, `--radius`, `--radius-lg`, `--border-w`.
- **Depth:** `--shadow-1..3` or `--edge` ([[Depth and elevation]]).
- **Motion:** `--ease-out`, `--ease-in-out`, `--spring`, `--dur-1..3` ([[Easing and duration]]).

A full starter file is in [[tokens.css starter]]. Tailwind projects map these in `theme.extend` or `@theme`.

## Naming
Role, then variant: `--surface-raised`, `--ink-muted`. Never `--grey-light`.
