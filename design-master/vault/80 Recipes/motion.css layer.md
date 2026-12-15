---
type: recipe
keywords: [motion layer, hover, entrance, css animation, starter]
source: assets/motion.css
tags: [recipe]
---
# motion.css layer

The response layer and hero entrance as plain CSS, static unless the person allows motion. Mark hero parts with `data-enter` and `--i` in reading order; split headlines with `.dm-lines`. Background in [[Entrances and page load]] and [[Micro-interactions]].

The block below is a copy of `assets/motion.css`; `scripts/check_vault.py` fails if they drift.

```css
/* design-master motion layer: hero entrance, response layer, reduced motion. Static by default. */
@media (prefers-reduced-motion: no-preference) {
  [data-enter] {
    animation: dm-enter var(--dur-4) var(--ease-out) both;
    animation-delay: calc(var(--i, 0) * 70ms + 100ms);
  }
  .dm-lines > span > span {
    display: inline-block;
    animation: dm-up 900ms var(--ease-out) both;
    animation-delay: calc(var(--i, 0) * 80ms + 80ms);
  }
  .btn { transition: transform var(--dur-1) var(--ease-std), background-color var(--dur-2) var(--ease-std), box-shadow var(--dur-2) var(--ease-std); }
  .btn:active { transform: translateY(1px) scale(0.98); }
  .card-link { transition: transform var(--dur-2) var(--ease-out), box-shadow var(--dur-2) var(--ease-out); }
  .card-link:hover { transform: translateY(-2px); box-shadow: var(--shadow-2); }
  .media img { transition: transform 600ms var(--ease-out); }
  .media:hover img { transform: scale(1.03); }
  .link { background: linear-gradient(currentColor 0 0) 0 100% / 0 1px no-repeat; transition: background-size var(--dur-2) var(--ease-out); }
  .link:hover { background-size: 100% 1px; }
}
@keyframes dm-enter { from { opacity: 0; transform: translateY(12px); } }
@keyframes dm-up { from { transform: translateY(105%); } }
.dm-lines > span { display: block; overflow: hidden; }
.media { overflow: hidden; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```
