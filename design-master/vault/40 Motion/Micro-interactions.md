---
type: motion
keywords: [micro-interactions, hover, press, feedback, toggle, button animation, states, haptic]
tags: [motion]
---
# Micro-interactions

The response layer. Every interactive element answers within 100ms.

## Default set
```css
.btn { transition: transform var(--dur-1) var(--ease-std), background-color var(--dur-2) var(--ease-std), box-shadow var(--dur-2) var(--ease-std); }
.btn:hover { background: var(--accent-hover); }
.btn:active { transform: translateY(1px) scale(0.98); }
.card-link { transition: transform var(--dur-2) var(--ease-out), box-shadow var(--dur-2) var(--ease-out); }
.card-link:hover { transform: translateY(-2px); box-shadow: var(--shadow-2); }
.media { overflow: hidden; } .media img { transition: transform 600ms var(--ease-out); }
.media:hover img { transform: scale(1.03); }
.link { background: linear-gradient(currentColor 0 0) 0 100% / 0 1px no-repeat; transition: background-size var(--dur-2) var(--ease-out); }
.link:hover { background-size: 100% 1px; }
```

## Catalogue
- **Press:** scale .96-.98 or translate 1-4px; style-specific (offset shadow collapses for [[Neo-Brutalism]], 3D bottom border for [[Playful Toy]]).
- **Toggle:** knob slides with a spring, track colour crossfades.
- **Checkbox:** tick draws with `stroke-dashoffset` in 200ms.
- **Copy button:** icon swaps to a tick for 1.5s, `aria-live` announces "Copied".
- **Like/favourite:** scale 1 -> 1.25 -> 1 with a burst of 6-8 particles (playful styles only).
- **Loading button:** label fades, spinner in place, width locked to avoid layout shift.
- **Success:** tick morph; **error:** 3-cycle horizontal shake of 4px over 300ms plus text.
- **Drag:** lift (scale 1.02 + shadow), siblings make room with layout animation.
- **Tooltip:** 150ms delay in, 0 delay out, 4px slide from its anchor.
- **Number change:** tween with tabular nums; roll digits for counters.

## Rules
- Hover is an enhancement; everything works on touch.
- Never animate `width`, `height`, `top`, `left` for these - use `transform` and `opacity`.
- No `transition: all`.
