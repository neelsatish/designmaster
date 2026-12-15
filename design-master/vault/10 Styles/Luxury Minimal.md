---
type: style
aliases: [Luxury, Premium, High fashion]
keywords: [luxury, premium, elegant, fashion, jewelry, hotel, high-end, boutique, refined, exclusive]
best_for: [fashion, jewellery, hotels, real estate, fragrance, architecture studios]
avoid_for: [discount retail, dashboards]
mode: either
energy: 3
motion: 3
density: 2
tags: [style]
---

# Luxury Minimal

Restraint as wealth: huge whitespace, thin high-contrast serif, full-bleed photography, almost no UI chrome.

**Knobs:** energy 3/10, motion 3/10, density 2/10, either mode. See [[Choosing a style]].

## Use it for
- fashion
- jewellery
- hotels
- real estate
- fragrance
- architecture studios

## Keep it away from
- discount retail
- dashboards

## Signature moves
- Didone or high-contrast serif at large sizes, wide letterspacing on small caps labels
- Full-bleed photography with lots of negative space
- Text buttons with underlines instead of filled buttons
- Muted palette: ivory, black, one metallic tone

## Starter tokens
```css
:root { --bg:#faf8f4; --ink:#111; --muted:#7a7268; --gold:#b08d57; --radius:0; }
```
Palette: [[Palettes#Champagne noir]]. Type: [[Font pairings#Didone luxe]]. Wire them through [[Design tokens]].

## Motion
Slow and smooth: 600-900ms image crossfades, gentle Ken Burns (scale 1 -> 1.04 over 8s), cursor-led reveals only on the hero. Base timings in [[Easing and duration]].

## Never
- Badges, stickers, emoji
- Busy grids
- Bright accent colours
- Anything on the [[AI slop tells]] list

## Related
[[Editorial Magazine]], [[Japanese Minimal]], [[Art Deco]]
