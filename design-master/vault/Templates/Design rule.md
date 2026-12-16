---
type: template
keywords: [design rule, template, rule]
tags: [template]
---
# {{NAME}}

**Status:** draft v{{VERSION}} · **Created:** {{DATE}} · **Base vault style:** {{BASE_STYLE}}

**Essence:** TODO: two sentences that someone could build from without seeing anything else.

**Knobs:** energy TODO/10 · motion TODO/10 · density TODO/10 · mode TODO

## Quiz answers
| Question | Answer |
|---|---|
| Direction | TODO |
| Light / dark | TODO |
| Colour mood | TODO |
| Type | TODO |
| Corners and depth | TODO |
| Busy | TODO |
| Pictures | TODO |
| Motion | TODO |
| Words | TODO |
| Dislikes | TODO |
| Used for | TODO |

## Tokens
Exact values. `rule.py preview` and `rule.py check` read this block. Keep every name; add more below them.
```css
:root {
  --bg: TODO;
  --surface: TODO;
  --raised: TODO;
  --border: TODO;
  --ink: TODO;
  --ink-2: TODO;
  --accent: TODO;
  --accent-hover: TODO;
  --on-accent: TODO;
  --success: TODO;
  --danger: TODO;
  --font-display: TODO;
  --font-text: TODO;
  --font-mono: TODO;
  --radius-sm: TODO;
  --radius: TODO;
  --radius-lg: TODO;
  --border-w: TODO;
  --shadow: TODO;
  --ease-out: TODO;
  --dur-1: TODO;
  --dur-2: TODO;
  --dur-3: TODO;
}
```

## Tailwind mapping
TODO: the `@theme` (v4) or `theme.extend` (v3) block that maps the tokens above.

## Typography
TODO: families and why, where each is used, the scale (ratio and px at desktop and mobile), weights, line heights, tracking per size, case rules, numerals, and the maximum line length.

## Colour
TODO: the role of every token, the usage proportions (e.g. 70 / 25 / 5), where the accent may and may not appear, status colours, dark or alternate theme values if any, and the contrast ratios of the main pairs.

## Layout and spacing
TODO: the grid (columns, gutter, max width), the spacing scale, section spacing desktop and mobile, alignment rules, density, and the composition patterns to prefer.

## Shape and depth
TODO: radius by element, border widths and colours, shadow recipe or "none", the depth system, and the surface ladder.

## Imagery and icons
TODO: the kind of pictures, crop, ratio, treatment (grade, grain, duotone), what to use when there are none, and the icon set, stroke and size.

## Motion
TODO: the easing and durations, what moves (entrance, signature moment, response layer), what never moves, the reduced-motion behaviour, and video timing if the rule is used for video.

## Components
TODO: buttons (variants, size, press), cards, inputs and errors, navigation, tags and badges, tables. Give one line of exact styling per item.

## Copy voice
TODO: tone from the chosen words, sentence length, casing of headings and buttons, words to use, and words to avoid.

## Do
- TODO

## Never (hard bans)
- TODO: every dislike from the quiz, written as a rule

## References
TODO: one block per reference in the [[Reference capture]] format.

## Mockup set notes
TODO: anything specific about how the six [[Mockup set]] screens should look under this rule.

## Changelog
- v{{VERSION}} ({{DATE}}): created.
