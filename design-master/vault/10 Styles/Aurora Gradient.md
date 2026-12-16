---
type: style
aliases: [Gradient mesh, Aurora UI, Mesh gradient]
keywords: [aurora, gradient, mesh, glow, ai, vibrant, dreamy, web3, launch, colourful]
best_for: [AI launches, creative tools, music, event pages]
avoid_for: [dashboards, documentation, finance back-office]
mode: dark
energy: 6
motion: 6
density: 3
tags: [style]
---

# Aurora Gradient

Soft luminous colour fields that drift behind crisp content, like light through fog. Easy to overdo: one field, not everywhere.

**Knobs:** energy 6/10, motion 6/10, density 3/10, dark mode. See [[Choosing a style]].

## Use it for
- AI launches
- creative tools
- music
- event pages

## Keep it away from
- dashboards
- documentation
- finance back-office

## Signature moves
- One large blurred mesh (3-4 colour stops) behind the hero only
- Grain overlay (2-4% noise) to kill banding
- Content on solid or near-solid surfaces above the glow
- Pick hues off the brand, never the default purple #667eea -> #764ba2

## Starter tokens
```css
:root { --bg:#07070c; --a:#7c3aed; --b:#06b6d4; --c:#f472b6; --ink:#f8fafc; --grain:url(noise.png); }
```
Palette: [[Palettes#Aurora night]]. Type: [[Font pairings#Grotesk solo]]. Wire them through [[Design tokens]].

## Motion
Slow drift of the field (20-60s loop) or a shader ground; cursor-following light is allowed on the hero only. Base timings in [[Easing and duration]].

## Never
- Gradient text everywhere
- Gradient on every button
- Banding without grain
- Anything on the [[AI slop tells]] list

## Related
[[Glassmorphism]], [[Cosmic Sci-Fi]], [[Monochrome Dark]]
