---
type: foundation
keywords: [shadow, depth, elevation, layers, z-index, border, surface]
tags: [foundation]
---
# Depth and elevation

Pick one depth system per product:

| System | How | Styles |
|---|---|---|
| Flat + rules | 1px borders, no shadows | [[Swiss Minimal]], [[Paper and Ink]] |
| Soft shadows | layered, low-opacity, tinted by ground | [[SaaS Clean]], [[Luxury Minimal]] |
| Lit edge + surfaces | lighter surface + inset top highlight | [[Monochrome Dark]] |
| Hard offset | `4px 4px 0 #000` | [[Neo-Brutalism]] |
| Blur | backdrop-filter glass | [[Glassmorphism]], [[Spatial Depth]] |

## Good soft shadow (light ground)
```css
--shadow-1: 0 1px 2px rgb(16 24 40 / .06), 0 1px 3px rgb(16 24 40 / .10);
--shadow-2: 0 4px 8px -2px rgb(16 24 40 / .10), 0 2px 4px -2px rgb(16 24 40 / .06);
--shadow-3: 0 20px 24px -4px rgb(16 24 40 / .10), 0 8px 8px -4px rgb(16 24 40 / .04);
```
Shadows get bigger and softer with elevation; the higher the layer, the larger the offset and blur.

## z-index scale
`base 0, dropdown 10, sticky 20, overlay 30, modal 40, toast 50, tooltip 60`. Tokens, not 9999.
