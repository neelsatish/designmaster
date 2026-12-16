---
type: style
aliases: [Clay, Soft 3D]
keywords: [clay, claymorphism, soft, 3d, puffy, friendly, kids, rounded, toy, cute]
best_for: [kids education, onboarding, wellness apps, consumer fintech for young users]
avoid_for: [enterprise, news, developer tools]
mode: light
energy: 6
motion: 6
density: 3
tags: [style]
---

# Claymorphism

Puffy, inflated shapes with double inner shadows and pastel fills; everything looks squeezable.

**Knobs:** energy 6/10, motion 6/10, density 3/10, light mode. See [[Choosing a style]].

## Use it for
- kids education
- onboarding
- wellness apps
- consumer fintech for young users

## Keep it away from
- enterprise
- news
- developer tools

## Signature moves
- Large radii (24-40px) and inner shadows: inset -6px -6px 12px darker + inset 6px 6px 12px lighter
- Pastel fills with a slightly darker outer drop shadow of the same hue
- 3D clay illustrations or rendered icons, not line icons
- Rounded type (Nunito, Baloo, Fredoka) at heavy weights
- Buttons squash on press (scale .96, shadow shrinks)

## Starter tokens
```css
:root { --bg:#f3efff; --c1:#ffc8dd; --c2:#bde0fe; --c3:#caffbf; --ink:#2b2140; --radius:32px; --clay:inset -6px -6px 12px rgba(0,0,0,.08), inset 6px 6px 12px rgba(255,255,255,.7), 0 12px 24px rgba(80,60,140,.15); }
```
Palette: [[Palettes#Pastel candy]]. Type: [[Font pairings#Rounded friendly]]. Wire them through [[Design tokens]].

## Motion
Bouncy springs, squash and stretch on press, gentle idle bob (2-3px, 3s) on mascots. Base timings in [[Easing and duration]].

## Never
- Hairline borders
- Dark mode
- Dense tables
- Anything on the [[AI slop tells]] list

## Related
[[Playful Toy]], [[Neumorphism Soft]], [[Neo-Brutalism]]
