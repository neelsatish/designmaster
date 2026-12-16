---
type: style
aliases: [OLED dark, Dark mode monochrome, Logo-led monochrome]
keywords: [dark, oled, monochrome, black, developer, pro, tool, desktop app, linear, vercel, sleek]
best_for: [developer tools, desktop apps, AI products, chat and collaboration, pro creative tools]
avoid_for: [kids, food and hospitality, print-first brands]
mode: dark
energy: 4
motion: 5
density: 7
tags: [style]
---

# Monochrome Dark

Pure black base, stacked near-black surfaces, white-alpha hairlines and a lit top edge. Depth comes from neutrals, never from colour. Neel's Myriad look.

House source: [[Myriad - dark monochrome]]

**Knobs:** energy 4/10, motion 5/10, density 7/10, dark mode. See [[Choosing a style]].

## Use it for
- developer tools
- desktop apps
- AI products
- chat and collaboration
- pro creative tools

## Keep it away from
- kids
- food and hospitality
- print-first brands

## Signature moves
- Surface ladder: #000 -> #0b0b0d -> #151518 -> #1c1c20 -> #232328
- White washes for state (4%, 7%, 11%) instead of tinted colours
- 1px hairlines at rgba(255,255,255,.06) plus inset 0 1px 0 rgba(255,255,255,.05) lit edge
- Accent is white itself; status colours (green, amber, red) are the only hues
- Dense 13-15px UI type, tabular numbers, mono for ids and keys

## Starter tokens
```css
:root { --bg:#000; --surface:#0b0b0d; --raised:#151518; --border:#26262b; --text:#fafafa; --muted:#a1a1aa; --accent:#fff; --edge:inset 0 1px 0 rgba(255,255,255,.05); --radius:8px; }
```
Palette: [[Palettes#Myriad monochrome]]. Type: [[Font pairings#Inter + JetBrains Mono]]. Wire them through [[Design tokens]].

## Motion
Decelerate in (cubic-bezier(.2,0,0,1)), 140/220/320ms ladder, a gentle overshoot for small pops, glow ring on focus. Base timings in [[Easing and duration]].

## Never
- Purple-blue gradient hero
- Grey text below 4.5:1
- Coloured shadows
- Anything on the [[AI slop tells]] list

## Related
[[Bento Grid]], [[Terminal CLI]], [[Glassmorphism]]
