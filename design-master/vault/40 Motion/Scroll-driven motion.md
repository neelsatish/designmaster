---
type: motion
keywords: [scroll, scroll-driven, scrolltrigger, parallax, sticky, pinned, storytelling, scrollytelling]
tags: [motion]
---
# Scroll-driven motion

Scroll motion is for the one signature moment, never for every card.

## Good uses
- A pinned section where a product assembles, a diagram builds or chapters change (sticky container 200-400vh tall).
- A progress line for reading or a step indicator.
- Horizontal gallery driven by vertical scroll (one per page).
- Text that lights up word by word as it crosses the centre (statement moment).

## Never
- Fading/sliding every section in on scroll.
- Parallax on text; scroll-jacking or smooth-scroll libraries that steal native scroll (unless the whole piece is an experience site and it is asked for).

## CSS scroll-driven (no JS)
```css
@supports (animation-timeline: view()) {
  .statement span { animation: light linear both; animation-timeline: view(); animation-range: entry 40% cover 55%; }
  @keyframes light { from { opacity: .15; } to { opacity: 1; } }
}
.progress { position: fixed; inset: 0 0 auto; height: 2px; transform-origin: 0 50%;
  animation: grow linear both; animation-timeline: scroll(root); }
@keyframes grow { from { transform: scaleX(0); } }
```

## Pinned scene with GSAP
See [[GSAP recipes]] (ScrollTrigger pin + scrub).

Always provide the static end state under [[Reduced motion]].
