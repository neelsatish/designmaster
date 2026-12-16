---
type: motion
keywords: [performance, 60fps, jank, compositor, will-change, gpu, fps, animation performance]
tags: [motion]
---
# Motion performance

- Animate only `transform` and `opacity` (and `filter` sparingly). Never `width`, `height`, `top`, `left`, `margin`, `box-shadow` on many elements.
- `will-change: transform` only on elements about to animate; remove after.
- Avoid animating `backdrop-filter` and large blurs; they are the most expensive.
- Batch DOM reads then writes; use `requestAnimationFrame`, never `setInterval` for visual updates.
- Pause off-screen loops (IntersectionObserver) and hidden tabs (`visibilitychange`).
- Canvas/WebGL: cap DPR at 2, lower internal resolution for soft effects.
- Test on a mid-range phone or with 4x CPU throttle; drop the effect if it cannot hold 60fps.
- Keep CLS under 0.1: reserve space for media, lock button widths during loading.
