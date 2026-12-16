---
type: foundation
keywords: [color, colour, palette, oklch, scale, semantic, accent, brand, theme]
tags: [foundation]
---
# Color systems

## Structure
1. **Neutrals do 90% of the work.** A 10-12 step neutral scale, tinted 1-3% toward the brand hue so it does not feel dead grey.
2. **One accent** for the primary action, links and focus. A second accent only for a second, distinct job.
3. **Semantic colours** (success, warning, danger, info) used only for meaning, never decoration.
4. **Tokens are semantic, not literal:** `--surface`, `--ink`, `--accent`, not `--blue-500` in components.

## Building a scale in OKLCH
OKLCH keeps perceived lightness even across hues, so scales and dark mode behave.
```css
--accent-50:  oklch(97% 0.02 var(--h));
--accent-100: oklch(93% 0.05 var(--h));
--accent-300: oklch(80% 0.11 var(--h));
--accent-500: oklch(62% 0.17 var(--h));  /* the button */
--accent-700: oklch(48% 0.15 var(--h));  /* hover, text on light */
--accent-900: oklch(32% 0.09 var(--h));
```
Lower chroma at the ends; peak chroma near the middle.

## Proportion
Roughly 60% ground, 30% surface and ink, 10% accent. If the accent is everywhere it is no longer an accent.

## Choosing hues
- From the brand first. Then from the product's world (food: warm; health: calm greens/blues; finance: deep blue/green; play: saturated).
- Avoid the default AI palette (indigo-500 plus purple gradient) unless the brand truly is that.
- Check every text pair with `scripts/contrast.py` and [[Contrast and accessibility]].

Palettes: [[Palettes]]. Dark: [[Dark mode]].
