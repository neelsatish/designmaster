---
type: style
aliases: [Hacker, Terminal, Console]
keywords: [terminal, cli, hacker, console, developer, mono, command, code, devtool, infra]
best_for: [CLIs and dev tools, infra products, security, developer portfolios]
avoid_for: [consumer lifestyle, older non-technical audiences]
mode: dark
energy: 5
motion: 4
density: 8
tags: [style]
---

# Terminal CLI

The interface is a terminal: monospace everything, prompt glyphs, ASCII boxes, blinking cursor, one phosphor colour.

**Knobs:** energy 5/10, motion 4/10, density 8/10, dark mode. See [[Choosing a style]].

## Use it for
- CLIs and dev tools
- infra products
- security
- developer portfolios

## Keep it away from
- consumer lifestyle
- older non-technical audiences

## Signature moves
- Mono font at every level; hierarchy from weight, colour and ASCII rules
- Prompt lines ($ npm i ...) as real copyable commands
- Box-drawing characters for panels and tables
- Single phosphor accent (green #39ff14 or amber #ffb000) on near-black

## Starter tokens
```css
:root { --bg:#0c0c0c; --ink:#d4d4d4; --dim:#6b6b6b; --accent:#39ff14; --font:'JetBrains Mono',ui-monospace,monospace; }
```
Palette: [[Palettes#Phosphor]]. Type: [[Font pairings#Mono solo]]. Wire them through [[Design tokens]].

## Motion
Typewriter output at 20-40 chars/s for one hero command, blinking block cursor (1s steps), instant everything else. Base timings in [[Easing and duration]].

## Never
- Fake code that does not run
- Typing animation on every line
- Anything on the [[AI slop tells]] list

## Related
[[Monochrome Dark]], [[Brutalist Raw]], [[Cyberpunk HUD]]
