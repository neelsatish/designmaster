---
type: style
aliases: [Kinetic type, Type-led motion]
keywords: [kinetic, typography, type, motion, poster, bold, statement, music, event, animated text]
best_for: [event launches, music, agency showreels, video titles, manifestos]
avoid_for: [forms, long reading, dashboards]
mode: either
energy: 8
motion: 9
density: 3
tags: [style]
---

# Kinetic Typography

Type is the image and it moves: giant words that split, slide, scale and mask with the scroll or the beat.

**Knobs:** energy 8/10, motion 9/10, density 3/10, either mode. See [[Choosing a style]].

## Use it for
- event launches
- music
- agency showreels
- video titles
- manifestos

## Keep it away from
- forms
- long reading
- dashboards

## Signature moves
- Variable fonts animated on weight or width axes
- Words split into lines/letters and masked in (overflow:hidden parent)
- Viewport-sized type (15-25vw) as the hero
- Marquees and scroll-linked horizontal text, one per page

## Starter tokens
```css
:root { --bg:#0a0a0a; --ink:#f5f5f0; --accent:#ff3d00; --display:'Inter Tight','Neue Haas',sans-serif; }
```
Palette: [[Palettes#Swiss signal]]. Type: [[Font pairings#Variable display]]. Wire them through [[Design tokens]].

## Motion
The hero is motion: mask reveals with 60-90ms stagger, expo-out (cubic-bezier(.16,1,.3,1)) 700-1000ms. See [[Kinetic type motion]]. Base timings in [[Easing and duration]].

## Never
- Animating body text
- Every heading animated
- Anything on the [[AI slop tells]] list

## Related
[[Brutalist Raw]], [[Swiss Minimal]], [[Editorial Magazine]]
