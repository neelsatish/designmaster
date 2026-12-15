---
type: style
aliases: [Neumorphism, Soft UI]
keywords: [neumorphism, soft ui, embossed, extruded, monochrome, skeuo-lite, controls]
best_for: [smart home controls, music players, calculators, single-purpose widgets]
avoid_for: [forms with many fields, accessibility-critical apps, text-heavy UI]
mode: light
energy: 3
motion: 4
density: 3
tags: [style]
---

# Neumorphism Soft

Controls extruded from or pressed into one matte surface, lit from the top left. Use sparingly: it fails contrast easily.

**Knobs:** energy 3/10, motion 4/10, density 3/10, light mode. See [[Choosing a style]].

## Use it for
- smart home controls
- music players
- calculators
- single-purpose widgets

## Keep it away from
- forms with many fields
- accessibility-critical apps
- text-heavy UI

## Signature moves
- Background and element share one colour; depth only from twin shadows (light top-left, dark bottom-right)
- Pressed state swaps to inset shadows
- Add a coloured accent on active state so state never relies on shadow alone
- Strong text contrast (ink at 7:1) to compensate for low-contrast shapes

## Starter tokens
```css
:root { --bg:#e6e9ef; --ink:#1f2937; --hi:#ffffff; --lo:#b8bec9; --raise:8px 8px 16px var(--lo), -8px -8px 16px var(--hi); --press:inset 6px 6px 12px var(--lo), inset -6px -6px 12px var(--hi); --accent:#4f46e5; }
```
Palette: [[Palettes#Matte clay grey]]. Type: [[Font pairings#Grotesk solo]]. Wire them through [[Design tokens]].

## Motion
Shadow interpolation on press (150ms), knobs rotate with inertia. Base timings in [[Easing and duration]].

## Never
- Using it for a whole website
- Grey text on grey
- Borders
- Anything on the [[AI slop tells]] list

## Related
[[Claymorphism]], [[Skeuomorphic Tactile]], [[Swiss Minimal]]
