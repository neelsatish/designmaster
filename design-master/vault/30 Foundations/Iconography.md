---
type: foundation
keywords: [icons, iconography, svg, lucide, phosphor, symbols, glyphs]
tags: [foundation]
---
# Iconography

- **One set, one weight.** Lucide, Phosphor, Tabler or Heroicons; stroke 1.5px at 24px (1.75-2 at 16-20px). Never mix sets.
- **Size on the grid:** 16, 20, 24, 32. Align optically with cap height of adjacent text.
- **Icons label, they do not decorate.** If removing it loses nothing, remove it.
- **Brand and app icons** (GitHub, Slack, Figma) use the real logo, full colour, never redrawn.
- **No emoji as UI icons.** They render differently per OS and read as AI-made.
- Inline SVG with `currentColor` so they follow text colour and themes.
- Icon-only buttons need an `aria-label` and a tooltip.

Related: [[AI slop tells]].
