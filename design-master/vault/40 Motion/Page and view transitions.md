---
type: motion
keywords: [view transitions, page transitions, route change, shared element, morph, navigation animation]
tags: [motion]
---
# Page and view transitions

## Same-document (SPA)
```js
function go(update) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update();
  document.startViewTransition(update);
}
```
```css
::view-transition-old(root) { animation: 160ms var(--ease-in) both fade-out; }
::view-transition-new(root) { animation: 280ms var(--ease-out) both fade-in; }
.thumb  { view-transition-name: hero-img; }   /* on the list item that was clicked */
.detail-hero { view-transition-name: hero-img; } /* on the detail page: morphs between */
```
Each `view-transition-name` must be unique on the page at the moment of the transition.

## Cross-document (multi-page sites)
```css
@view-transition { navigation: auto; }
```
on both pages, plus matching `view-transition-name`s for shared elements.

## Patterns
- **List -> detail:** the thumbnail morphs into the hero image; text crossfades.
- **Tabs:** content crossfades 200ms; the active indicator slides (layout animation).
- **Steps/wizard:** slide 24px in the direction of travel, reverse on back.
- **Modal from a card:** scale from the card's rect (FLIP), 300ms.

React: Motion's `layoutId` does shared elements ([[Motion for React recipes]]).
