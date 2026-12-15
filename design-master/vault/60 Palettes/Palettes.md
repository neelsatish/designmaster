---
type: reference
keywords: [palette, colour, color, hex, tokens, theme]
tags: [palette]
---
# Palettes

Every palette here has a ground, a surface, ink, muted ink and one accent, and its ink and muted pairs pass WCAG AA on the ground (`scripts/contrast.py` checks the whole file). Use the hex values as a starting point and move the accent toward the client's brand. See [[Color systems]] for how to extend one into a full scale, and [[Dark mode]] for flipping it.

Format: `ground / surface / ink / muted / accent / extras`.

## Swiss signal
`#ffffff / #f4f4f4 / #0a0a0a / #5b5b5b / #e4002b`. Extras: rule `#e5e5e5`. One red, one job.

## Newsprint
`#f6f3ee / #fffdf9 / #141210 / #6b645b / #b3261e`. Extras: rule `#d8d1c6`. Warm newsprint with an editor's red.

## Concrete
`#ffffff / #f0f0f0 / #000000 / #4a4a4a / #0000ff`. Extras: highlight `#ffff00`. Raw primaries, nothing softened.

## Sticker shop
`#fffdf5 / #ffffff / #111111 / #4b4b4b / #4361ee`. Extras: lemon `#ffd23f`, pink `#ff6b9d`, mint `#7ae7c7`. Fills under black ink only, never as text colour on white.

## Graphite and signal
`#fbfbfa / #ffffff / #0f1115 / #5f6470 / #0e7c66`. Extras: border `#e6e7ea`, positive `#15803d`, negative `#b91c1c`. Dark variant: `#0b0b0c / #161618 / #f4f4f5 / #a1a1aa / #7dd3fc`.

## Aurora night
`#07070c / #12121a / #f8fafc / #a3a8b8 / #8b5cf6`. Extras: cyan `#06b6d4`, rose `#f472b6`. The three hues live in the glow, the UI stays neutral.

## Pastel candy
`#f3efff / #ffffff / #2b2140 / #5e5373 / #7b5cff`. Extras: pink `#ffc8dd`, sky `#bde0fe`, mint `#caffbf`.

## Matte clay grey
`#e6e9ef / #e6e9ef / #1f2937 / #4b5563 / #4f46e5`. Extras: highlight `#ffffff`, lowlight `#b8bec9`.

## Myriad monochrome
`#000000 / #0b0b0d / #fafafa / #a1a1aa / #ffffff`. Extras: raised `#151518`, hover `#1c1c20`, border `#26262b`, success `#22c55e`, warning `#f59e0b`, danger `#f05252`. From [[Myriad - dark monochrome]].

## Ember paper
`#F7F1E7 / #FFFAF2 / #2E160A / #5C4132 / #B24E17`. Extras: raised `#EEE4D6`, faint `#806B5E`, spark `#D9631F` (small highlights only), success `#527A42`, danger `#B42318`. From [[Cinder - paper and ember]].

## Synth sunset
`#0d0221 / #1a0b3b / #f7f7ff / #b8b3d9 / #ff2a6d`. Extras: cyan `#05d9e8`, sun `#ff9e00`.

## Holo chrome
`#f5e6ff / #ffffff / #1a0933 / #5a4a70 / #b967ff`. Extras: pink `#ff71ce`, cyan `#01cdfe`, butter `#fffb96`.

## Phosphor
`#0c0c0c / #161616 / #d4d4d4 / #8a8a8a / #39ff14`. Amber variant accent `#ffb000`.

## Night city
`#05060a / #0e1118 / #e6f7ff / #8a9bb0 / #00f0ff`. Extras: hot `#ff003c`, warning `#fcee0a`.

## Champagne noir
`#faf8f4 / #ffffff / #111111 / #6f675d / #b08d57`. Dark variant: `#0e0d0b / #1a1815 / #f2ede4 / #a69d90 / #c9a96e`.

## Washi
`#f4f1ea / #fbf9f4 / #22201c / #6e685f / #2e4a62`. Extras: persimmon `#c8553d`.

## Moss and clay
`#f5f0e6 / #fffaf0 / #2f3a2f / #5c6656 / #c2703d`. Extras: sage `#8a9a5b`, oat `#e8dcc4`, forest `#2f4f3a`.

## Memphis primaries
`#fff8e7 / #ffffff / #111111 / #4a4a4a / #2d3cff`. Extras: pink `#ff5fa2`, yellow `#ffd400`, teal `#00b3a6`.

## Bauhaus primaries
`#f2ead8 / #faf5ea / #111111 / #4a453c / #d62828`. Extras: yellow `#f7b801`, blue `#1d4e89`.

## Gilded noir
`#0f1a17 / #16241f / #efe6d2 / #b3a98f / #c9a45c`.

## Brushed metal
`#1b1c1f / #26282c / #e9e9ea / #a0a2a8 / #ff5a1f`.

## Safety orange
`#e8e8e6 / #f4f4f2 / #111111 / #555555 / #ff5500`. Orange is for shapes and buttons with black text, never orange text on grey.

## NES night
`#1a1c2c / #29366f / #f4f4f4 / #94b0c2 / #ffcd75`. Extras (Sweetie 16): `#5d275d #b13e53 #ef7d57 #a7f070 #38b764 #257179 #41a6f6 #73eff7`.

## Notebook
`#fdfbf4 / #ffffff / #222222 / #555555 / #1d70a2`. Extras: marker `#ffe066`, red pen `#c1272d`.

## Harbour blue
`#ffffff / #f5f8fb / #0b1f33 / #51606f / #0b4f8a`. Extras: warm accent `#e07a1f` (shapes only).
