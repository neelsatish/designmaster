---
type: style
aliases: [Skeuomorphism, Tactile, Real materials]
keywords: [skeuomorphic, tactile, realistic, hardware, knobs, audio, camera, texture, physical]
best_for: [audio plugins, synths, camera apps, hardware companions, games]
avoid_for: [content sites, forms]
mode: either
energy: 6
motion: 6
density: 6
tags: [style]
---

# Skeuomorphic Tactile

Controls that look like real objects: brushed metal knobs, leather, glass lenses, LEDs. Modern take: restrained realism, not 2010 felt.

**Knobs:** energy 6/10, motion 6/10, density 6/10, either mode. See [[Choosing a style]].

## Use it for
- audio plugins
- synths
- camera apps
- hardware companions
- games

## Keep it away from
- content sites
- forms

## Signature moves
- Layered gradients and highlights to suggest material, with one consistent light source
- Physical affordances: knobs rotate, switches toggle, LEDs glow
- Micro-textures (noise, brushed lines) at low opacity

## Starter tokens
```css
:root { --bg:#1b1c1f; --metal:linear-gradient(#3a3c41,#232428); --led:#ff5a1f; --ink:#e9e9ea; }
```
Palette: [[Palettes#Brushed metal]]. Type: [[Font pairings#Grotesk solo]]. Wire them through [[Design tokens]].

## Motion
Physical: inertia on knobs, switches snap with overshoot, needles with damping (spring stiffness 180, damping 12). Base timings in [[Easing and duration]].

## Never
- Mixed light directions
- Fake stitching and felt
- Anything on the [[AI slop tells]] list

## Related
[[Neumorphism Soft]], [[Teenage Engineering]], [[Monochrome Dark]]
