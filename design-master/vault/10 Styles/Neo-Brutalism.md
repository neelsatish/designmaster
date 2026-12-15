---
type: style
aliases: [Neubrutalism, Neo brutal]
keywords: [neo-brutalism, neubrutalism, playful, bold, startup, flat, offset shadow, fun, creator, indie]
best_for: [indie SaaS, creator tools, education apps, hackathon projects, newsletters]
avoid_for: [luxury, finance for older audiences, medical]
mode: light
energy: 8
motion: 5
density: 5
tags: [style]
---

# Neo-Brutalism

Brutalism made friendly: thick black outlines, hard offset shadows, saturated flat fills, chunky type.

**Knobs:** energy 8/10, motion 5/10, density 5/10, light mode. See [[Choosing a style]].

## Use it for
- indie SaaS
- creator tools
- education apps
- hackathon projects
- newsletters

## Keep it away from
- luxury
- finance for older audiences
- medical

## Signature moves
- 2-3px black outline plus a hard shadow offset (4px 4px 0 #000), no blur
- Saturated flat fills: lemon, pink, mint, cobalt, each card its own colour
- Buttons physically press: shadow shrinks to 0 and the element moves 4px on :active
- Bold grotesk headings at heavy weights (700-900)
- Stickers, badges and hand-placed rotations (-2 to 3deg) on a few elements only

## Starter tokens
```css
:root { --bg:#fffdf5; --ink:#111; --c1:#ffd23f; --c2:#ff6b9d; --c3:#7ae7c7; --c4:#4361ee; --shadow:4px 4px 0 #111; --radius:10px; }
```
Palette: [[Palettes#Sticker shop]]. Type: [[Font pairings#Chunky grotesk]]. Wire them through [[Design tokens]].

## Motion
Snappy and physical. 120ms press with translate, a spring (cubic-bezier(.34,1.56,.64,1)) on pop-ins, wiggle on success. Base timings in [[Easing and duration]].

## Never
- Blurred shadows
- Thin 1px greys
- Muted palettes
- Anything on the [[AI slop tells]] list

## Related
[[Brutalist Raw]], [[Playful Toy]], [[Memphis Pop]]
