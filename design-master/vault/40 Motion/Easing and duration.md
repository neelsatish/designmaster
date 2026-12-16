---
type: motion
keywords: [easing, duration, cubic-bezier, spring, timing, curves, tokens]
tags: [motion]
---
# Easing and duration

## Tokens
```css
:root {
  --ease-out:    cubic-bezier(0.16, 1, 0.3, 1);    /* expo-out: entrances, reveals */
  --ease-std:    cubic-bezier(0.2, 0, 0, 1);       /* UI default: decelerate */
  --ease-in:     cubic-bezier(0.4, 0, 1, 1);       /* exits */
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);   /* on-screen moves */
  --ease-snap:   cubic-bezier(0.7, 0, 0.3, 1);     /* mechanical, Bauhaus, HUD */
  --spring:      cubic-bezier(0.34, 1.56, 0.64, 1);/* small overshoot pops */
  --dur-1: 120ms;  /* press, colour, small toggles */
  --dur-2: 220ms;  /* hover lifts, menus, tooltips */
  --dur-3: 360ms;  /* panels, sheets, modals */
  --dur-4: 700ms;  /* hero entrance, page moves */
}
```

## Duration by distance and size
| Change | Duration |
|---|---|
| Colour, opacity on small element | 100-150ms |
| Button press, toggle | 100-150ms |
| Hover lift, tooltip, dropdown | 150-250ms |
| Modal, drawer, sheet | 250-400ms (exit 20-30% faster) |
| Page or view transition | 300-500ms |
| Hero entrance (total) | 800-1200ms |
| Ambient loops | 2.5-60s |

Mobile runs 20-30% faster than desktop; large screens may run slightly slower.

## Springs (Motion, Framer, React Spring, Remotion)
- Snappy UI: stiffness 400, damping 30 (or `{ type: "spring", bounce: 0, duration: 0.3 }`).
- Gentle: stiffness 170, damping 26.
- Playful bounce: stiffness 300, damping 12-15 (or `bounce: 0.35`).
- Physical knobs/needles: stiffness 180, damping 12.

## By style
Calm styles ([[Paper and Ink]], [[Corporate Trust]]): `--ease-std`, short. Premium ([[Luxury Minimal]]): `--ease-out`, long. Playful ([[Playful Toy]], [[Neo-Brutalism]]): springs. Mechanical ([[Bauhaus Geometric]], [[Cyberpunk HUD]]): `--ease-snap` or `steps()`.
