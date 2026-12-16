---
type: foundation
keywords: [typography, type, font, line height, measure, tracking, readability, text]
tags: [foundation]
---
# Typography

Body text is most of the page, so get it right first, then the headings.

## Body
- Web body 16-18px (UI 13-15px in dense apps). Never below 12px for anything readable.
- Line height 1.45-1.6 for body, 1.1-1.25 for headings, 0.9-1.05 for display above 64px.
- Measure 45-75 characters (`max-width: 65ch`).
- Paragraph spacing roughly equal to one line; no first-line indents on the web.

## Headings
- Tighten tracking as size grows: -0.01em at 32px, -0.02em at 48px, -0.03em to -0.04em at 96px+.
- Loosen tracking on small caps and uppercase labels: +0.04em to +0.12em.
- `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs.
- Use weight contrast of at least two steps (400 vs 600) or size contrast of at least 1.5x; not both tiny.

## Details that read as craft
- Curly quotes and apostrophes, real dashes (en for ranges 9-5, em for breaks), the times sign in 1440×900, ellipsis character.
- `font-variant-numeric: tabular-nums` in tables, prices and timers.
- `font-feature-settings` for real small caps; never fake them by shrinking capitals.
- Hang punctuation on pull quotes; optical sizes (`font-optical-sizing: auto`) on variable serifs.
- No underlines except links. Bold or italic for emphasis, not both, not caps.
- Load at most two families and four weights; `font-display: swap`; preload the display face.

## Video and motion type
- Titles hold on screen at least long enough to read twice (about 0.3s per word plus 1s).
- Safe area: keep text inside 90% of the frame (title safe), more on vertical shorts where platform UI covers the bottom 20% and right 15%.

Scale: [[Type scale]]. Pairings: [[Font pairings]].
