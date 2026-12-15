---
type: motion
keywords: [reduced motion, prefers-reduced-motion, accessibility, vestibular, motion sensitivity]
tags: [motion]
---
# Reduced motion

`prefers-reduced-motion: reduce` means: no movement across the screen, no parallax, no zoom, no autoplay loops. Opacity and colour changes are still fine.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important; animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important; scroll-behavior: auto !important;
  }
}
```
Better: write motion inside `@media (prefers-reduced-motion: no-preference)` so the default is static.

- JS: `matchMedia('(prefers-reduced-motion: reduce)').matches` - skip timelines, show end states.
- GSAP: `gsap.matchMedia()`; Motion: `<MotionConfig reducedMotion="user">`.
- Shaders/video: show a poster frame; provide a pause button for any loop over 5 seconds regardless (WCAG 2.2.2).
