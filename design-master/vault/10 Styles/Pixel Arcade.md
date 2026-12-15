---
type: style
aliases: [Pixel art, 8-bit, Retro game]
keywords: [pixel, 8-bit, 16-bit, arcade, retro game, indie game, sprite, nes, snes]
best_for: [indie games, game jams, retro communities, fun portfolios]
avoid_for: [professional services]
mode: dark
energy: 8
motion: 7
density: 5
tags: [style]
---

# Pixel Arcade

Pixel-perfect sprites, bitmap fonts, chunky borders and limited palettes. Neel's retro-iso and pixel-sprite work.

**Knobs:** energy 8/10, motion 7/10, density 5/10, dark mode. See [[Choosing a style]].

## Use it for
- indie games
- game jams
- retro communities
- fun portfolios

## Keep it away from
- professional services

## Signature moves
- image-rendering: pixelated; scale sprites by whole integers only
- Bitmap font for headings, readable sans for body
- Limited palette (16-32 colours), dithering instead of gradients
- Dialog-box UI with pixel borders

## Starter tokens
```css
:root { --bg:#1a1c2c; --a:#5d275d; --b:#b13e53; --c:#ef7d57; --d:#ffcd75; --e:#a7f070; --f:#41a6f6; --ink:#f4f4f4; }
```
Palette: [[Palettes#NES night]]. Type: [[Font pairings#Pixel bitmap]]. Wire them through [[Design tokens]].

## Motion
Frame-based: steps() timing, 8-12fps sprite cycles, screen shake on impact, no smooth easing on sprites. Base timings in [[Easing and duration]].

## Never
- Non-integer scaling
- Anti-aliased pixel fonts
- Smooth gradients
- Anything on the [[AI slop tells]] list

## Related
[[Retro Futurism]], [[Playful Toy]], [[Brutalist Raw]]
