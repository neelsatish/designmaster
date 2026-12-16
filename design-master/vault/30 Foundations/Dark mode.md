---
type: foundation
keywords: [dark mode, dark theme, night, oled, surfaces, elevation, theme switch]
tags: [foundation]
---
# Dark mode

- **A surface ladder, not black and white.** Ground darkest, each raised layer lighter: e.g. `#000 / #0b0b0d / #151518 / #1c1c20 / #232328` ([[Myriad - dark monochrome]]).
- **Text is off-white** (`#fafafa` or `#ededed`), muted text around 65-70% lightness; check 4.5:1 on the lightest surface it sits on.
- **Elevation by lightness and a lit top edge**, not by shadows alone: `box-shadow: inset 0 1px 0 rgba(255,255,255,.05)`.
- **Desaturate accents** 10-20% and raise lightness so they do not vibrate on black.
- **Borders as white alpha** (`rgba(255,255,255,.06-.12)`) so they work on every surface.
- Images: lower brightness slightly (`filter: brightness(.9)`) or provide dark variants.
- Implement with tokens on `:root` and `[data-theme="dark"]` (or `prefers-color-scheme`), never by inverting.

Related: [[Color systems]], [[Depth and elevation]].
