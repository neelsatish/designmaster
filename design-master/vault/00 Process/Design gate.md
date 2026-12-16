---
type: process
keywords: [gate, check, review, qa, critique, quality, screenshot, verify]
tags: [process]
---
# Design gate

Nothing ships before the gate passes. Run the machine checks, then look with your own eyes. The gate is the difference between "AI-made" and "made".

## 1. Machine checks
```bash
python scripts/slop_lint.py <file-or-folder>          # tells, a11y basics, motion hygiene
python scripts/contrast.py --css <file.css or .html>  # every --ink/--text pair against its ground
node scripts/shoot.mjs <index.html or URL>            # screenshots at 1440, 768, 390 into ./shots
```
`shoot.mjs` needs Playwright; if it is missing, say so and check by reading the layout instead.

## 2. Eye checks (on the screenshots)
- **Squint test:** blur your eyes. Is there exactly one focal point per screen? Is the main action the second thing you see?
- **Hierarchy:** three type sizes do most of the work. Headings, body and meta are obviously different.
- **Alignment:** left edges line up; left and right page margins are equal; nothing is 3px off.
- **Spacing rhythm:** gaps come from the scale in [[Spacing and grid]]; space between groups is larger than space within them.
- **Colour:** the accent appears for one job; nothing gray-on-gray.
- **Real content:** no lorem, no `[Company]`, no fake logos made of grey boxes, no 3 identical icon cards.
- **States:** hover, focus-visible, active, disabled, loading, empty and error exist for interactive parts.
- **Mobile 390:** nothing overflows sideways, targets are 44px, the nav works, text is at least 16px.
- **Motion:** every motion has a reason; nothing fades in on scroll by default; reduced motion leaves a complete page.
- **The bar:** put it next to the best reference you know for this product type. Is it as crisp? If not, name the gap and fix it.

## 3. Fix loop
Fix every fail. Re-run only the check that failed. Two rounds at most, then report what is still imperfect, honestly.

## Video gate
For motion pieces use [[Motion graphics for video]]: key-frame stills per shot, first and last frame of loops, 3-4 frames around transitions. Never review whole renders frame by frame.
