---
type: foundation
keywords: [responsive, mobile, breakpoints, container queries, fluid, tablet, viewport]
tags: [foundation]
---
# Responsive design

- Design at 1440, check at 1024, 768 and 390. Build mobile-first CSS.
- Breakpoints by content, not devices; typical `640, 768, 1024, 1280`.
- Prefer fluid (`clamp`, `minmax`, `auto-fit`) over many breakpoints; use container queries for components that live in different widths.
- Mobile: one column, 16px side padding, 16px+ body text, 44px targets, sticky primary action where it helps (cart, book).
- Navigation collapses to a sheet or bottom bar, but keep the main action visible.
- No horizontal scroll ever: check `document.documentElement.scrollWidth <= innerWidth`.
- `<meta name="viewport" content="width=device-width, initial-scale=1">`; never disable zoom.

Related: [[Spacing and grid]].
