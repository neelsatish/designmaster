---
type: style
aliases: [Frosted glass, Liquid glass]
keywords: [glass, glassmorphism, frosted, blur, translucent, ios, visionos, layered, liquid glass]
best_for: [OS-like dashboards, music and media apps, overlays, weather, spatial UI]
avoid_for: [text-heavy pages, low-end hardware targets, data tables]
mode: either
energy: 5
motion: 5
density: 4
tags: [style]
---

# Glassmorphism

Translucent frosted panels floating over a rich colourful or photographic background; depth through blur and light edges.

**Knobs:** energy 5/10, motion 5/10, density 4/10, either mode. See [[Choosing a style]].

## Use it for
- OS-like dashboards
- music and media apps
- overlays
- weather
- spatial UI

## Keep it away from
- text-heavy pages
- low-end hardware targets
- data tables

## Signature moves
- backdrop-filter: blur(16-24px) saturate(140-180%) over a background with real colour variation
- 1px inner highlight on the top edge (inset 0 1px 0 rgba(255,255,255,.25))
- Panel fill 8-16% white on dark, 55-70% white on light, never more transparent than text contrast allows
- Background must be interesting: gradient mesh, photo, or slow animated blobs
- Corner radius 16-28px, soft large shadows

## Starter tokens
```css
:root { --glass:rgba(255,255,255,.10); --glass-edge:inset 0 1px 0 rgba(255,255,255,.25); --blur:blur(20px) saturate(160%); --radius:22px; }
```
Palette: [[Palettes#Aurora night]]. Type: [[Font pairings#Grotesk solo]]. Wire them through [[Design tokens]].

## Motion
Floaty. Background blobs drift slowly (20-40s), panels scale from .96 with opacity on open, 250-350ms ease-out. Base timings in [[Easing and duration]].

## Never
- Glass over a flat single colour (looks grey)
- Body text on low-contrast glass
- Blur on dozens of elements (perf)
- Anything on the [[AI slop tells]] list

## Related
[[Aurora Gradient]], [[Spatial Depth]], [[Monochrome Dark]]
