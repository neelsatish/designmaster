---
type: motion
keywords: [entrance, page load, hero animation, intro, reveal, stagger, load sequence]
tags: [motion]
---
# Entrances and page load

The hero arrives once, in reading order. The page is complete and readable without it.

## Recipe (about 1.1s)
1. 0ms: the visual settles (opacity 0 -> 1, scale 1.04 -> 1, 900ms `--ease-out`).
2. 100ms: the h1 line by line, each line masked from below (`translateY(100%)` inside `overflow:hidden`), 70ms stagger, 700ms.
3. +200ms: the lead fades up 8px.
4. +100ms: the buttons fade up 8px.
5. Nav: present from frame one (never animate navigation in).

```css
@media (prefers-reduced-motion: no-preference) {
  [data-enter] { animation: enter 700ms var(--ease-out) both; animation-delay: calc(var(--i, 0) * 70ms + 100ms); }
  @keyframes enter { from { opacity: 0; transform: translateY(12px); } }
}
```
Set `style="--i:0"`, `--i:1` ... in reading order.

## Rules
- Only above-the-fold content enters. Below the fold, things are simply there.
- No loading screens unless loading is genuinely long (then show real progress).
- Keep LCP fast: the hero text must be in the HTML, visible within 1s even if the animation runs.

Split text: [[Kinetic type motion]] or the GSAP SplitText recipe in [[GSAP recipes]].
