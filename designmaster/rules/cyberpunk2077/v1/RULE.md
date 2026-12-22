# cyberpunk2077

> **TEST RULE.** Made to try out the skill. Never apply it to any other work unless the person names it in that request.

**Status:** locked v1 (2026-12-16) · **Created:** 2026-12-16 · **Base vault style:** Cyberpunk HUD

**Essence:** A night-city heads-up display on flat black. Cyan leads for data and every active state, red draws the structure (frames, rules, labels), and acid yellow marks the one thing that matters most. Angular, cut-cornered, brutal panels drawn with 1px neon lines. There is almost no glow, the type is condensed uppercase with mono readouts, and the motion is short and glitchy, never constant.

**Knobs:** energy 8/10 · motion 4/10 · density 6/10 · mode dark only

## Quiz answers
| Question | Answer |
|---|---|
| Direction | Dark and technical: cyberpunk (sci-fi HUD and neon) |
| Light / dark | Dark only (settled by direction) |
| Colour mood | Cyan, red and yellow on black; cyan leads |
| Type | Angular display, glitchy headline moments |
| Corners and depth | Angular and chamfered, neon lines, brutal, glass in a few places |
| Busy | Balanced |
| Pictures | Type and graphics only, for now |
| Motion | Subtle: flickers and quick glitches only |
| Words | technical, rebellious |
| Dislikes | soft pastel, emoji, too much glow, purple, gradients, light mode, constant flashing, rounded corners |
| Used for | Everything (read from "D", unconfirmed) |

## Tokens
Exact values. `rule.py preview` and `rule.py check` read this block. Keep every name; add more below them.
```css
:root {
  --bg: #05070B;
  --surface: #0C1016;
  --raised: #141A22;
  --border: #7A2B30;
  --ink: #CFE9EC;
  --ink-2: #8A9AA0;
  --accent: #5EF6FF;
  --accent-hover: #A8FBFF;
  --on-accent: #05070B;
  --success: #5EF6FF;
  --danger: #FF3B3B;
  --font-display: "Chakra Petch", "Rajdhani", sans-serif;
  --font-text: "Barlow Semi Condensed", "Barlow", system-ui, sans-serif;
  --font-mono: "Share Tech Mono", "JetBrains Mono", ui-monospace, monospace;
  --radius-sm: 0px;
  --radius: 0px;
  --radius-lg: 0px;
  --border-w: 1px;
  --shadow: none;
  --ease-out: cubic-bezier(0.7, 0, 0.3, 1);
  --dur-1: 90ms;
  --dur-2: 160ms;
  --dur-3: 280ms;
  --red: #FF4D4D;
  --red-dim: #7A2B30;
  --red-panel: #1A0B0F;
  --yellow: #FCEE0A;
  --cyan-dim: #1C6A70;
  --cut: 10px;
  --cut-lg: 18px;
  --glow-max: 0 0 6px rgba(94, 246, 255, 0.35);
  --glass: rgba(12, 16, 22, 0.72);
  --glass-blur: blur(10px);
}
```

## Tailwind mapping
```css
@theme {
  --color-bg: #05070B; --color-surface: #0C1016; --color-raised: #141A22; --color-line: #7A2B30;
  --color-ink: #CFE9EC; --color-ink-2: #8A9AA0; --color-cyan: #5EF6FF; --color-cyan-hover: #A8FBFF;
  --color-cyan-dim: #1C6A70; --color-red: #FF4D4D; --color-red-dim: #7A2B30; --color-red-panel: #1A0B0F;
  --color-yellow: #FCEE0A; --color-danger: #FF3B3B;
  --font-display: "Chakra Petch", sans-serif; --font-sans: "Barlow Semi Condensed", sans-serif; --font-mono: "Share Tech Mono", monospace;
  --radius-*: initial; --radius-none: 0px;
}
```
Use `rounded-none` everywhere. Cut corners come from a `.cut` utility with `clip-path` (see Shape and depth).

## Typography
- **Display:** Chakra Petch 600-700, UPPERCASE, tracking +0.04em at 32px and up, +0.08em under 20px. Use it for headings, panel titles and button labels.
- **Text:** Barlow Semi Condensed 400/500 for body and UI copy. Body is sentence case, 16px desktop / 15px mobile (never under 14px), line height 1.5, max line length 64ch.
- **Mono:** Share Tech Mono for every readout: numbers, ids, codes, timestamps, coordinates, file counts and progress percentages. Use tabular figures (`font-variant-numeric: tabular-nums`).
- **Scale (ratio 1.333):** 12 / 14 / 16 / 21 / 28 / 38 / 50 / 67px, plus display 88px on heroes only. Mobile h1 is 40px.
- **Labels:** 11-12px mono UPPERCASE, +0.12em, in --ink-2 or --red, often with a leading index ("02 //", "SYS.04").
- **Glitch heading:** only the h1 of a hero or a section title on entrance. Two offset copies (cyan and red, ±2px, clipped slices) run for 280ms once, then the heading sits still. Never on body text, never looping.
- Line height is 1.0-1.05 at 50px and up, and 1.15 from 21 to 38px.

## Colour
- **Roles:**
  - --bg is the page, flat black with no gradients.
  - --surface holds panels and --raised holds selected rows and inputs.
  - --red-panel (#1A0B0F) is the tinted fill for "system" panels, as in R1 and R2.
  - **Cyan (--accent)** covers primary buttons, active states, live values, links and focus.
  - **Red (--red, --red-dim)** covers frames, rules, labels, section titles and warning chrome.
  - **Yellow (--yellow)** is limited to one highlight per screen: the active tab, the critical stat or the main call to action in a hero.
- **Proportions:** about 80% black and surfaces, 10% red lines and labels, 8% cyan, 2% yellow.
- **Text:** body text is --ink (pale cyan-white), never pure white. Muted text is --ink-2. Red text is for labels only, never paragraphs.
- **Status:** success uses cyan with a check icon. Warnings use yellow with a triangle icon. Danger uses #FF3B3B with an icon and text, and is distinguished from structural red by the icon plus a filled --red-panel background.
- **Contrast:** ink on bg 14.6:1, ink-2 on surface 6.6:1, cyan on bg 15.5:1, dark-on-cyan buttons 15.5:1, red labels on surface 5.8:1, yellow on bg 16.7:1.
- **Banned:** any gradient, purple or violet (hue 260-300), pastel tints, and white backgrounds.

## Layout and spacing
- 12-column grid, 24px gutters, 1320px max width, side padding clamp(16px, 4vw, 48px).
- Spacing scale: 4/8/12/16/24/32/48/64/96. Sections are 96px apart (64px on mobile), and panel padding is 16-24px.
- **Balanced density:** one panel group per screen on marketing pages. Apps use a 3-column HUD (nav rail, main, inspector).
- **HUD composition:** content sits inside framed panels. Every page has at least one long horizontal tick ruler (a 1px line with ticks every 8px, a taller tick every 64px). Page edges carry small coordinate or id labels in mono.
- Alignment is hard left. The only centred elements are single alert dialogs (R2's "ATTENTION" block).
- Lines connect related things: 1px leader lines from labels to the object they describe (R1).

## Shape and depth
- **Radius is 0 everywhere.** There are no rounded corners, pills or circles, except radial gauges and the toggle knob drawn as a square.
- **Cut corners:** panels and buttons clip one or two corners at 45°. Use --cut (10px) on buttons and small panels and --cut-lg (18px) on large panels.
  ```css
  .cut { clip-path: polygon(0 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% 100%, var(--cut) 100%, 0 calc(100% - var(--cut))); }
  ```
- **Lines:** 1px --red-dim frames by default. Active or important frames are 1px --red or --accent. Brutal moments use 2-4px solid red slabs, either as a side bar on a panel (R2's "BREACH PROTOCOL") or as a top bar on a section.
- **Corner brackets:** 12px L-shapes in --accent on focused or selected panels, instead of a full outline.
- **Depth:** flat. There are no drop shadows. Elevation comes from frame colour and fill (bg, then surface, then raised, then red-panel).
- **Glow:** --glow-max at most, on the single active element. Never on text, never stacked.
- **Glass:** only for overlays above content (modals, a HUD bar over a hero): --glass fill + --glass-blur + 1px --red-dim frame. Use at most one glass layer per screen.

## Imagery and icons
- No photos for now. Imagery is type, lines, HUD graphics, barcodes, binary or hex strings, schematic silhouettes, maps and charts drawn in 1px lines.
- **Schematics:** single-colour line art (red or cyan), 1-1.5px strokes, no fills except a 10% tint of the same colour.
- **Icons:** a custom-feel line set (Phosphor Thin or Light, or Tabler at 1.5px), square terminals, in --ink-2, cyan when active. No emoji, ever.
- **Decorative data:** barcodes, binary rows and tick rulers may fill dead space at 30-50% opacity in --red-dim or --cyan-dim. They must never sit under readable text.

## Motion
- **Easing:** cubic-bezier(0.7, 0, 0.3, 1), mechanical and snappy. Use `steps(2-4)` for flickers.
- **Durations:** 90ms for press and colour, 160ms for hover and toggles, 280ms for panels and the glitch heading.
- **What moves:**
  - On load: frames draw in (border lines grow from a corner, 280ms), then content appears with a 2-frame flicker.
  - On a hero h1 entrance: the glitch heading runs once.
  - On data update: values count up in mono.
  - Progress bars fill in steps.
  - On hover: buttons get a 1-frame offset flicker, and corner brackets snap in on panels.
- **What never moves:** body text, background, and anything on a loop longer than 3 seconds. Nothing flashes more than twice, and nothing flashes continuously (the "SCANNING ..." ellipsis may step every 500ms on a live process only).
- **Reduced motion:** no flicker, glitch or draw-in. Everything appears in its final state, and counters show final values.

## Components
- **Primary button:** cyan fill, #05070B text, Chakra Petch 600 uppercase 14px +0.08em, 40px tall, cut bottom-right corner (--cut). Hover is --accent-hover with a 1-frame flicker. Press moves 1px down.
- **Secondary button:** transparent with a 1px --red frame and red text. Hover is a --red-panel fill.
- **Hero CTA (one per page):** yellow fill, black text. This is the screen's single yellow element.
- **Panel:** --surface with a 1px --red-dim frame and a cut top-right corner. The title row is a mono label with an index ("01 // SYSTEM"), a 1px rule, then the content.
- **System panel:** a --red-panel fill with a 4px --red left slab (the brutal variant).
- **Input:** 40px tall, --raised fill, 1px --red-dim frame, mono value text. Focus shows cyan corner brackets and a cyan 1px frame. Errors use a --danger frame plus a mono error line below ("ERR // ADD THE PART AFTER @").
- **Toggle:** a square track and a square knob. Off is a --red-dim frame. On is a cyan fill with a dark knob plus an "ON" mono label beside it (R4).
- **Stat tile:** mono label, large mono value in cyan, a stepped bar under it (segments of 4px with 2px gaps).
- **Tabs:** angled tabs (cut top corners). The active tab is yellow fill with black text (R3), and inactive tabs are --red-dim frames.
- **Tables:** 32px rows, 1px --red-dim rules, mono figures right-aligned, and the selected row on --raised with a cyan left tick.
- **Nav rail:** square icon buttons. The active one gets cyan corner brackets.
- **Alerts:** a centred panel with a line-art triangle icon, a yellow title for warnings or a danger red title for breaches, a mono explanation and a stepped progress bar.

## Copy voice
- Technical and rebellious: short commands, system-speak, a little defiant. "ACCESS GRANTED." "Jack in." "Close the breach before it spreads."
- Headings and buttons are UPPERCASE in the display face. Body copy is sentence case and plain enough to understand without the jargon.
- System labels use ids and indexes: "SYS.04", "02 //", "NODE 552-322".
- Avoid emoji, exclamation marks, hype words ("unlock", "seamless"), and fake lorem. Binary and hex filler is allowed only as decoration, never as content.

## Do
- Let cyan mark what is live or active, red mark structure, and yellow mark the single most important thing.
- Frame everything in 1px lines with cut corners, and add one brutal red slab per screen.
- Fill empty space with tick rulers, coordinates and barcodes at low opacity.
- Keep it readable: pale ink on flat black, body at 15-16px or larger.

## Never (hard bans)
- No soft pastel colours.
- No emoji anywhere.
- No heavy glow or bloom: --glow-max on one element is the ceiling, and none on text.
- No purple or violet.
- No gradients of any kind (backgrounds, buttons, text, borders).
- No light mode or white backgrounds.
- No constant flashing, and no element flashing more than twice in a row.
- No rounded corners, pills or circles on UI elements.

## References
### R1 - Cyberware body screen (references/r1-cyberware.png)
- **They like:** the overall look; cyan chosen as the lead colour after seeing all four
- **Not taking:** the bloom on the body figure, the game's own branding
- **Type:** condensed uppercase labels in salmon red, small mono counts
- **Colour:** ground #060A11, red-tinted panels #2A1419, label red ~#944E4E-#FF5A5A, cyan #2AA0AA-#52A899 for counts
- **Layout:** a centred figure with labelled slots on both sides joined by thin leader lines; dense but ordered
- **Imagery:** schematic human figure
- **Details:** square slot grids with + markers, a thin circular reticle
- **Motion:** none seen
- **Goes into the rule as:** --red-panel, leader lines from labels to objects, slot grids with + markers

### R2 - Phone hack HUD (references/r2-hack-hud.png)
- **They like:** the overall look
- **Not taking:** the Pinterest chrome around it, kanji used as decoration
- **Type:** wide uppercase display for titles ("COMPLETE", "ATTENTION"), small mono for data
- **Colour:** red frames #AB4143, cyan blocks #76DDE4, panel ground #2D1419
- **Layout:** stacked framed panels, a centred alert, a list of app buttons with cut corners down the right
- **Imagery:** barcodes, binary strings, tick rulers, a triangle warning icon
- **Details:** 4px red side slab ("BREACH PROTOCOL"), cut-corner buttons, corner tick marks
- **Motion:** implied loading bar at 64%
- **Goes into the rule as:** the brutal red slab, the alert component, barcodes and binary as decoration, cut-corner buttons

### R3 - HUD element sheet (references/r3-hud-sheet.png)
- **They like:** the overall look
- **Not taking:** weapon silhouettes
- **Type:** small cyan uppercase tags in framed boxes
- **Colour:** pure black #000000, red outlines #83283B, cyan tags #267786, acid yellow #F3F00D on the active tab
- **Layout:** a grid of minimaps, health bars and icons on black
- **Imagery:** line-art minimaps and icons
- **Details:** neon-thin 1px red outlines, segmented health bars
- **Motion:** none seen
- **Goes into the rule as:** yellow as the single active tab, segmented bars, 1px outline icons

### R4 - Settings and inventory UI (references/r4-settings.png)
- **They like:** the overall look
- **Not taking:** the rounded gear icons, glossy icon fills
- **Type:** condensed sans for settings, large mono numbers for stats
- **Colour:** crimson panels #850B32 and #2F0515, cyan values #25DFDC and #09B1B4
- **Layout:** a character card, settings list, toggles and an inventory grid side by side
- **Imagery:** silhouette portrait, flat line icons
- **Details:** angled tabs, ON/OFF toggles, slider bars, square inventory slots
- **Motion:** none seen
- **Goes into the rule as:** toggles with ON labels, stat tiles, angled tabs, inventory slot grids

## Mockup set notes
- **Landing:** a black hero with the glitch h1 in Chakra Petch, a cyan primary button, the yellow hero CTA as the only yellow, a tick ruler under the heading, and a line-art schematic in place of a photo.
- **Dashboard:** a nav rail with cyan brackets, stat tiles with mono cyan values and stepped bars, and a table with red rules.
- **Card:** an inventory-slot style card with a cut corner and a red index label.
- **Form:** mono inputs, a danger error line, a square checkbox and a cyan submit button.
- **Mobile:** a phone frame with framed list rows, as in R2's app list.
- **Motion:** frame draw-in, the glitch heading and the toggle.

## Changelog
- v1 (2026-12-16): created from the quiz and references R1-R4.
