---
type: motion
keywords: [gsap, scrolltrigger, splittext, timeline, flip, tween, javascript animation]
tags: [motion, recipe]
---
# GSAP recipes

GSAP 3 and all its plugins (ScrollTrigger, SplitText, Flip, MorphSVG, DrawSVG) are free to use. Load from npm (`gsap`) or a CDN. Wrap everything in `gsap.matchMedia()` so reduced motion gets the static state.

## Setup
```js
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
gsap.registerPlugin(ScrollTrigger, SplitText);
const mm = gsap.matchMedia();
mm.add("(prefers-reduced-motion: no-preference)", () => { /* all motion here */ });
```

## Hero entrance timeline
```js
const tl = gsap.timeline({ defaults: { ease: "expo.out", duration: 0.9 } });
const split = SplitText.create(".hero h1", { type: "lines", mask: "lines" });
tl.from(".hero-visual", { scale: 1.04, autoAlpha: 0 })
  .from(split.lines, { yPercent: 105, stagger: 0.07 }, 0.1)
  .from(".hero p", { y: 8, autoAlpha: 0 }, "-=0.6")
  .from(".hero .btn", { y: 8, autoAlpha: 0, stagger: 0.05 }, "-=0.6");
```

## Pinned scroll scene
```js
gsap.timeline({
  scrollTrigger: { trigger: ".scene", start: "top top", end: "+=250%", pin: true, scrub: 0.6 }
})
  .from(".part-a", { x: -200, autoAlpha: 0 })
  .from(".part-b", { x: 200, autoAlpha: 0 }, "<")
  .to(".label", { autoAlpha: 1, stagger: 0.2 });
```

## Horizontal gallery
```js
const track = document.querySelector(".track");
gsap.to(track, { x: () => -(track.scrollWidth - innerWidth), ease: "none",
  scrollTrigger: { trigger: ".gallery", pin: true, scrub: 1, end: () => "+=" + track.scrollWidth, invalidateOnRefresh: true } });
```

## Flip (layout change)
```js
const state = Flip.getState(".item");
container.classList.toggle("grid");
Flip.from(state, { duration: 0.5, ease: "power2.inOut", stagger: 0.02, absolute: true });
```

## Counters
```js
gsap.from(".stat b", { textContent: 0, duration: 1.2, ease: "power1.out", snap: { textContent: 1 } });
```

Clean up in frameworks: `useGSAP()` from `@gsap/react`, or `ctx = gsap.context(...)` and `ctx.revert()` on unmount.
