---
type: motion
keywords: [kinetic typography, text animation, split text, variable font, title sequence, type motion, lyric]
tags: [motion]
---
# Kinetic type motion

Type as the moving image. Use for heroes, launches, title sequences and video.

## Moves
- **Mask reveal:** each line slides up from a clipped box (`overflow: hidden`), 60-90ms stagger, 700-1000ms `--ease-out`.
- **Character cascade:** letters rise or rotate in with 15-30ms stagger; only on 1-6 words.
- **Variable axis morph:** animate `font-variation-settings: "wght" 200 -> 800` or width on hover or scroll.
- **Scale punch:** one word scales from 0.9 to 1 with a hard cut, timed to a beat (video).
- **Word swap:** a rotating word in the headline, 2.5-3s per word, vertical slot-machine move.
- **Marquee:** a single infinite band, 20-40s per loop, pauses on hover.
- **Scroll light-up:** words go from 15% to 100% opacity as they pass the centre.

## CSS mask reveal
```html
<h1 class="kt"><span class="ln"><span style="--i:0">Ship the</span></span><span class="ln"><span style="--i:1">whole thing.</span></span></h1>
```
```css
.kt .ln { display:block; overflow:hidden; }
.kt .ln > span { display:inline-block; animation: up 900ms var(--ease-out) both; animation-delay: calc(var(--i)*80ms); }
@keyframes up { from { transform: translateY(105%); } }
```

## Rules
- Readable at rest. Never animate body copy.
- In video, each word holds long enough to read; sync cuts to the voice ([[Motion graphics for video]]).
- Keep real text in the DOM (screen readers); `aria-label` on the parent if split into many spans.
