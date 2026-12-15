---
type: style
aliases: [Brutalism, Anti-design]
keywords: [brutalist, brutalism, raw, anti, bold, harsh, underground, zine, art, experimental]
best_for: [art collectives, music labels, indie studios, personal sites, manifestos]
avoid_for: [banks, healthcare, anything needing trust from the general public]
mode: light
energy: 9
motion: 4
density: 7
tags: [style]
---

# Brutalist Raw

Honest HTML pushed loud: system or mono fonts, default-looking links, hard borders, clashing scale, no polish on purpose.

**Knobs:** energy 9/10, motion 4/10, density 7/10, light mode. See [[Choosing a style]].

## Use it for
- art collectives
- music labels
- indie studios
- personal sites
- manifestos

## Keep it away from
- banks
- healthcare
- anything needing trust from the general public

## Signature moves
- Visible structure: 2-4px black borders on everything, zero radius
- Type at extreme contrast: 160px words beside 12px mono metadata
- Raw colour blocks (pure #ff0, #00f) with no gradients
- Default blue underlined links kept on purpose
- Layout that looks like a spreadsheet or a terminal dump

## Starter tokens
```css
:root { --bg:#ffffff; --ink:#000000; --accent:#0000ff; --hi:#ffff00; --border:3px solid #000; --radius:0; }
```
Palette: [[Palettes#Concrete]]. Type: [[Font pairings#Mono brutal]]. Wire them through [[Design tokens]].

## Motion
Abrupt rather than smooth: steps() timing, instant state swaps, a marquee is allowed. Hover inverts colours. Base timings in [[Easing and duration]].

## Never
- Soft shadows
- Smooth spring easing
- Tasteful beige
- Anything on the [[AI slop tells]] list

## Related
[[Neo-Brutalism]], [[Terminal CLI]], [[Gen Z Maximal]]
