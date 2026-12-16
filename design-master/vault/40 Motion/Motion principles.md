---
type: motion
keywords: [motion, animation, principles, purpose, choreography, timing, ui animation]
tags: [motion]
---
# Motion principles

Motion is a material with a cost. Every movement needs a job: **orient** (where did this come from), **give feedback** (your tap worked), **direct attention** (look here), or **delight** (one memorable moment). If it does none, cut it.

## The three layers every interface gets
1. **Entrance** - the hero or first screen arrives once, in reading order, about 0.8-1.2s total. See [[Entrances and page load]].
2. **One signature moment** per page (two on a long page): the thing people remember. A scroll scene, a kinetic headline, a product that assembles, a shader ground.
3. **The response layer** - hover, press, focus, toggle, drag, success and error on everything interactive. See [[Micro-interactions]].

Nothing else moves. In particular, cards and paragraphs do not fade up as you scroll.

## The 12 principles that matter for UI
- **Timing:** small things fast (100-200ms), big things slower (300-500ms), full-screen 400-700ms.
- **Easing:** things enter decelerating (ease-out), leave accelerating (ease-in), move on screen with ease-in-out. Never linear except for loops and progress.
- **Anticipation and follow-through:** a 2-4% squash before a jump, a small overshoot on arrival (springs) - only on playful styles.
- **Staging:** one thing moves at a time; stagger children 30-80ms.
- **Arcs:** natural things travel on curves; UI travels on straight lines.
- **Continuity:** an element that changes state morphs, it does not disappear and reappear (shared-element transitions).
- **Interruptibility:** a user can reverse a motion mid-way; prefer springs or transitions that retarget.

## Choosing a technology
| Need | Use |
|---|---|
| Hover, focus, simple enter | CSS transitions/keyframes |
| Scroll-linked progress | CSS scroll-driven animations, fall back to GSAP ScrollTrigger |
| Timelines, text splits, complex sequencing | GSAP ([[GSAP recipes]]) |
| React state-driven, layout, gestures | Motion for React ([[Motion for React recipes]]) |
| Page and view changes | View Transitions API ([[Page and view transitions]]) |
| Generative grounds, glow, distortion | Shaders ([[Shaders and WebGL grounds]]) |
| 3D objects and scenes | Three.js / R3F ([[Three.js scenes]]) |
| Rendered video | Remotion ([[Remotion video]]) |

Always finish with [[Reduced motion]] and [[Motion performance]].
