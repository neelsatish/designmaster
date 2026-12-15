---
type: component
keywords: [button, cta, primary, secondary, ghost, link button, action]
tags: [component]
---
# Buttons

- **Hierarchy:** one primary per view (filled accent), secondary (outline or tonal), tertiary (text). Destructive is its own red variant and asks for confirmation or offers undo.
- **Size:** 40-44px tall desktop, 44-48px touch; horizontal padding 16-24px; label 14-16px, weight 500-600.
- **Label:** verb + object ("Create invoice"). Sentence case.
- **States:** default, hover, active (pressed), focus-visible ring, disabled (40-50% opacity and `aria-disabled`), loading (spinner, width locked).
- **Icon:** leading for meaning ("+ New"), trailing arrow only for navigation.
- Style-specific press: see [[Micro-interactions]].

```css
.btn { display:inline-flex; align-items:center; gap:8px; height:44px; padding:0 20px; border-radius:var(--radius); font:600 15px/1 var(--font-text); background:var(--accent); color:var(--on-accent); border:0; }
.btn:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
.btn[aria-busy="true"] { color:transparent; position:relative; }
```
