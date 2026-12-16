---
type: process
keywords: [references, reference images, mood board, inspiration, screenshot, extract, website reference]
tags: [process]
---
# Reference capture

Ask for **3-5 or more** references: images, screenshots or webpage URLs. More is better. Mixed sources are fine, such as a website for layout, a poster for type, and a photo for colour.

## For each reference
1. **Look at it properly.**
   - For an image, view it.
   - For a URL, run `node <skill>/scripts/extract.mjs <url> designmaster/rules/<slug>/v1/references/<n>`. This saves screenshots at 1440 and 390 plus `values.json`, which holds the real colours, font families and sizes, radii, shadows, content width and section spacing. If Playwright is missing, read the page another way and say the values are estimates.
2. **Ask what they like about it**, in their own words. Prompt with: the typography? the colours? the layout and spacing? the pictures? the buttons and details? the motion? Also ask what they would *not* take from it.
3. **Record it** in the rule's References section, in this format:

```markdown
### R1 - <short name> (<url or file name>)
- **They like:** "<their words>"
- **Not taking:** <what they don't want from it>
- **Type:** <families, the sizes that matter, weights, tracking, case>
- **Colour:** <hex values with roles: ground, ink, accent>
- **Layout:** <grid, content width, alignment, section spacing, density>
- **Imagery:** <kind, crop, treatment, ratio>
- **Details:** <radius, borders, shadows, icons, buttons>
- **Motion:** <what moves, how fast, easing feel> (or "none seen")
- **Goes into the rule as:** <the concrete tokens or rules this reference adds>
```

## Rules
- Record what is *there*. Extracted values beat guesses. Mark any guess `(est.)`.
- When two references disagree, ask which one wins for that property.
- A reference is evidence for specific properties, not a look to copy. Never copy logos, text or illustrations from a reference into a build.
