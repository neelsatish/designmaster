---
type: style
aliases: [Sci-fi FUI, HUD, Futuristic UI]
keywords: [cyberpunk, hud, fui, sci-fi, game, futuristic, neon, tactical, esports]
best_for: [games, esports, security dashboards, sci-fi films]
avoid_for: [anything calm or trustworthy]
mode: dark
energy: 9
motion: 8
density: 8
tags: [style]
---

# Cyberpunk HUD

Film-style heads-up display: angular clipped panels, thin neon lines, data readouts, corner brackets.

**Knobs:** energy 9/10, motion 8/10, density 8/10, dark mode. See [[Choosing a style]].

## Use it for
- games
- esports
- security dashboards
- sci-fi films

## Keep it away from
- anything calm or trustworthy

## Signature moves
- clip-path chamfered corners on panels
- Corner bracket frames and tick-mark rulers
- Glitch, scanline and chromatic split on a few hero elements
- Data readouts in mono with live-updating numbers

## Starter tokens
```css
:root { --bg:#05060a; --line:#00f0ff; --hot:#ff003c; --warn:#fcee0a; --ink:#e6f7ff; }
```
Palette: [[Palettes#Night city]]. Type: [[Font pairings#Tech display + mono]]. Wire them through [[Design tokens]].

## Motion
High: panels draw their borders in, numbers count, glitch bursts on hover (100-200ms), radar sweeps. Base timings in [[Easing and duration]].

## Never
- Rounded friendly corners
- Long paragraphs
- Anything on the [[AI slop tells]] list

## Related
[[Retro Futurism]], [[Terminal CLI]], [[Cosmic Sci-Fi]]
