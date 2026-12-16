# Ember Desk

**Status:** locked v1 (2026-12-16) · **Created:** 2026-12-16 · **Base vault style:** Paper and Ink

**Essence:** Warm paper, dark brown ink and one ember-orange accent, set in a confident serif over a quiet humanist sans. Square, flat and calm, like a well-made notebook on a wooden desk: structure from lines and type, never from shadows or effects.

**Knobs:** energy 3/10 · motion 3/10 · density 5/10 · mode light (warm paper)

## Quiz answers
| Question | Answer |
|---|---|
| Direction | Warm and natural: beige paper and dark ink |
| Light / dark | Warm off-white paper |
| Colour mood | Earthy and muted, one strong accent |
| Type | Elegant serif headings with sans body |
| Corners and depth | Sharp and flat, lines not shadows |
| Busy | Depends: marketing airy, app dense |
| Pictures | Real photographs (desk, hands, materials) |
| Motion | Subtle and quick |
| Words | calm, confident, cozy |
| Dislikes | gradients, glass and blur, emoji, everything rounded, neon |
| Used for | Everything |

## Tokens
Exact values. `rule.py preview` and `rule.py check` read this block. Keep every name; add more below them.
```css
:root {
  --bg: #F5EFE4;
  --surface: #FFFAF2;
  --raised: #EDE3D3;
  --border: #D9CCB8;
  --ink: #2B1A10;
  --ink-2: #5E4636;
  --accent: #B5501A;
  --accent-hover: #963F12;
  --on-accent: #FFFAF2;
  --success: #4F7A3F;
  --danger: #A8261B;
  --font-display: "Fraunces", Georgia, serif;
  --font-text: "Source Sans 3", "Segoe UI", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
  --radius-sm: 2px;
  --radius: 2px;
  --radius-lg: 4px;
  --border-w: 1px;
  --shadow: none;
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
  --dur-1: 120ms;
  --dur-2: 180ms;
  --dur-3: 320ms;
  --rule-strong: 2px solid #2B1A10;
}
```

## Tailwind mapping
```css
@theme {
  --color-bg: #F5EFE4; --color-surface: #FFFAF2; --color-raised: #EDE3D3; --color-line: #D9CCB8;
  --color-ink: #2B1A10; --color-ink-2: #5E4636; --color-accent: #B5501A; --color-accent-hover: #963F12;
  --font-display: "Fraunces", Georgia, serif; --font-sans: "Source Sans 3", system-ui, sans-serif;
  --radius-sm: 2px; --radius: 2px; --radius-lg: 4px;
}
```

## Typography
- Fraunces for headings only (opsz high, weight 600, SOFT 0, WONK 0), Source Sans 3 for all UI and body text, JetBrains Mono for codes, ids and figures in tables.
- Scale 1.25 (major third): body 17px desktop / 16px mobile, h3 22px, h2 34px, h1 54px desktop / 38px mobile, display 80px on marketing heroes only.
- Line height 1.55 body, 1.15 h2-h3, 1.02 h1 and display. Tracking -0.02em from 34px up, 0 for body, +0.06em on uppercase labels (12px, weight 600).
- Sentence case everywhere; never all-caps headings. Old-style figures in running text, tabular lining figures in tables.
- Max line length 68ch.

## Colour
- Roles: --bg is the page, --surface for panels and inputs, --raised for selected rows and secondary buttons, --border for hairlines, --ink for text and the 2px strong rules, --ink-2 for meta, --accent for primary buttons, links, focus and active navigation only.
- Proportions roughly 70 paper, 25 ink, 5 ember. One accent element per screen region; never accent backgrounds bigger than a button.
- Contrast: ink on bg 15.1:1, ink-2 on bg 7.4:1, on-accent on accent 4.9:1.
- No alternate dark theme in v1.

## Layout and spacing
- 12-column grid, 24px gutters, 1200px max width; side padding clamp(16px, 5vw, 56px).
- Spacing scale 4/8/12/16/24/32/48/64/96/128. Sections 128px apart on marketing pages (80px mobile), 24-32px in apps.
- Flush-left alignment; headings hang on column 1, text sits in columns 1-7, imagery in 8-12 or full-bleed.
- Apps are dense (14-15px UI text, 36px rows); marketing pages are airy, one idea per screen.
- Section breaks are a 2px ink rule across the full container, not background changes.

## Shape and depth
- Radius 2px on buttons, inputs, cards; 4px on large panels and images; never pills, except none at all.
- Depth system: flat with rules. 1px --border hairlines inside components, 2px ink rule on primary panels and section breaks.
- Shadows: none. Selected and hover states use --raised fills.
- Surface ladder: bg #F5EFE4, surface #FFFAF2, raised #EDE3D3.

## Imagery and icons
- Real photographs of desks, paper, hands at work, natural wood and daylight; warm grade, slight grain, never cold or blue.
- Ratios 4:5 for people and objects, 3:2 for scenes; square corners (4px max).
- No photos available: use typographic layouts and product UI, never illustrations or 3D.
- Icons: Phosphor Regular, 1.5px stroke, 20px in UI, coloured --ink-2, --accent only when active.

## Motion
- Easing cubic-bezier(0.2, 0, 0, 1) for everything; 120ms colour and press, 180ms hover, 320ms panels and the hero entrance per line.
- Moves: hero headline lines rise once on load (80ms stagger), buttons press 1px, links underline draw, panels fade and shift 8px.
- Never: scroll reveals, parallax, bounce, looping animations, shader backgrounds.
- Reduced motion: everything instant, the page is complete at rest.

## Components
- Primary button: --accent fill, --on-accent text, 40px tall, 2px radius, 600 weight, press translateY(1px).
- Secondary button: transparent with 1px --ink border; hover --raised fill.
- Card: --surface, 1px --border, 2px radius, 24px padding, title in Fraunces 22px, meta in 13px --ink-2.
- Input: 40px, --surface fill, 1px --border, focus 2px --accent outline offset 2px; errors in --danger text below the field.
- Navigation: text links in Source Sans 600, active item has a 2px --accent underline.
- Tags: 12px uppercase labels with +0.06em tracking, 1px border, 2px radius.
- Tables: 36px rows, hairlines between rows, mono tabular figures right-aligned.

## Copy voice
- Calm, confident, cozy: short plain sentences, concrete nouns, no exclamation marks.
- Headings in sentence case; buttons are verb + object ("Start a notebook").
- Avoid: hype words, "unlock", "seamless", emoji, rhetorical questions.

## Do
- Let type and rules carry the structure.
- Use the ember accent for the single most important action in view.
- Use real photographs with warm light.

## Never (hard bans)
- No gradients of any kind, including on images and buttons.
- No glass, blur or translucency.
- No emoji anywhere in the UI or copy.
- No rounded pills or radius above 4px.
- No neon or saturated electric colours.
- No drop shadows.

## References
### R1 - Starter page (assets/starter.html)
- **They like:** "the big tight headline and the calm left alignment"
- **Not taking:** the green accent, the rounded 20px frame, the soft shadow
- **Type:** H1 72.8px / 700 Inter Tight, tracking -0.03em
- **Colour:** ground #fbfbfa, ink #0f1115, muted #5f6470
- **Layout:** 1280px container, hero split 5/7, flush left
- **Imagery:** product frame on the right
- **Details:** 10px radius buttons, 1px borders
- **Motion:** headline lines rise once on load
- **Goes into the rule as:** the 5/7 hero split, flush-left alignment and the one-time line entrance

### R2 - Notebook brand site (test reference)
- **They like:** "warm paper colour and serif headings"
- **Not taking:** the cursive accents
- **Type:** serif display around 64px (est.), humanist sans body 17px (est.)
- **Colour:** paper #F3ECDF (est.), ink #2A1B12 (est.)
- **Layout:** 12 columns, generous margins
- **Imagery:** desk photography in daylight
- **Details:** square corners, hairlines
- **Motion:** none seen
- **Goes into the rule as:** --bg, --ink, Fraunces headings and the desk photography direction

### R3 - Print magazine spread (test reference)
- **They like:** "the thick black rule between sections"
- **Not taking:** the red
- **Type:** condensed serif heads (est.)
- **Colour:** off-white and black
- **Layout:** strong horizontal rules, asymmetric columns
- **Imagery:** large crops
- **Details:** 2px rules
- **Motion:** n/a
- **Goes into the rule as:** the 2px ink section rule and flat depth

## Mockup set notes
- Landing uses a desk photograph on the right, cropped 4:5.
- The dashboard uses hairline tables and no shadows; the active nav item is the only ember element.

## Changelog
- v1 (2026-12-16): created.
