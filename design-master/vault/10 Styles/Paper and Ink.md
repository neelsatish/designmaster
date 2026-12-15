---
type: style
aliases: [Paper UI, Warm flat, Cinder paper]
keywords: [paper, ink, warm, flat, calm, education, school, document, print, dependable, restrained]
best_for: [education software, document tools, government and civic, low-end hardware, note-taking]
avoid_for: [gaming, nightlife, luxury fashion]
mode: light
energy: 2
motion: 2
density: 6
tags: [style]
---

# Paper and Ink

Opaque warm paper surfaces, dark brown-black ink, square geometry and one ember accent. Restrained, dependable, fast on old machines. Neel's Cinder look.

House source: [[Cinder - paper and ember]]

**Knobs:** energy 2/10, motion 2/10, density 6/10, light mode. See [[Choosing a style]].

## Use it for
- education software
- document tools
- government and civic
- low-end hardware
- note-taking

## Keep it away from
- gaming
- nightlife
- luxury fashion

## Signature moves
- Paper #F7F1E7 background, Surface #FFFAF2 panels, ink #2E160A text and borders
- Square corners (radius 0), 1px ink dividers, 2px borders on important controls
- One ember accent (#B24E17) for primary actions, active nav and focus only
- No glass, blur, glow, gradients or decorative art; shadows rare and deliberate
- Familiar document metaphors: toolbars, rulers, margins

## Starter tokens
```css
:root { --paper:#F7F1E7; --surface:#FFFAF2; --raised:#EEE4D6; --ink:#2E160A; --ink-2:#5C4132; --ink-3:#806B5E; --accent:#B24E17; --spark:#D9631F; --radius:0; }
```
Palette: [[Palettes#Ember paper]]. Type: [[Font pairings#Humanist UI + Georgia]]. Wire them through [[Design tokens]].

## Motion
Almost none: 120-160ms colour and border changes, instant panel swaps, no idle motion. Motion must cost nothing on a 15-year-old PC. Base timings in [[Easing and duration]].

## Never
- Dark mode toggles
- Transparency
- Rounded pills
- Anything on the [[AI slop tells]] list

## Related
[[Editorial Magazine]], [[Swiss Minimal]], [[Organic Natural]]
