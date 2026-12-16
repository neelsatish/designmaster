---
type: foundation
keywords: [type scale, modular scale, font size, clamp, fluid type, hierarchy]
tags: [foundation]
---
# Type scale

Pick one ratio and stick to it. Fluid sizes with `clamp()` so phones and desktops both look intended.

| Ratio | Use |
|---|---|
| 1.125 (major second) | Dense apps, dashboards |
| 1.2 (minor third) | Most product UI |
| 1.25 (major third) | Marketing pages |
| 1.333 (perfect fourth) | Editorial, bold launches |
| 1.5+ | Posters, kinetic type, luxury |

## Fluid starter (1.25 ratio, 16px base)
```css
:root {
  --step--1: clamp(0.83rem, 0.80rem + 0.15vw, 0.90rem);
  --step-0:  clamp(1.00rem, 0.96rem + 0.20vw, 1.13rem);
  --step-1:  clamp(1.25rem, 1.17rem + 0.39vw, 1.48rem);
  --step-2:  clamp(1.56rem, 1.42rem + 0.68vw, 1.95rem);
  --step-3:  clamp(1.95rem, 1.72rem + 1.14vw, 2.58rem);
  --step-4:  clamp(2.44rem, 2.07rem + 1.84vw, 3.42rem);
  --step-5:  clamp(3.05rem, 2.48rem + 2.86vw, 4.55rem);
  --display: clamp(3.5rem, 2rem + 7vw, 8rem);
}
```
Three steps do most of the work: `--step-0` for body, one heading step, and `--step--1` for meta. More than five sizes on one screen is noise.

Related: [[Typography]], [[Design tokens]].
