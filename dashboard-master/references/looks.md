# The dashboards Neel picked

Sent 2026-12-23 as inspiration after a dashboard he called "probably the worst dashboard I've ever seen". He likes Aurex Living best; the others are "for you to get the idea". Quotes are his. The rest is Claude's reading. Colours are sampled from the pictures; sizes are estimates at the pictures' 1200px width.

## What the first four share

- Cards are flat. Depth comes from two or three close greys, and the only real shadow is under the whole window.
- One or two loud things per screen, on a quiet field.
- Numbers are large and in a regular or light weight. Labels are small and plain.
- Black marks what is selected or the main action. Colour marks state.
- Charts are plain shapes with few lines: bars, ticks, one curve.

## Aurex Living (property, light): the favourite

What he likes: "the simple type, the slight color variations", "how the pictures blend with everything", "how the foreground contrasts the background", and that everything is "just like it's there for you". What he'd change for an optimiser: it is too condensed.

- Window `#e6e3e4` on `#dfdfdf`; cards `#f5f4f4`; controls inside cards `#fcfcfc`. No outlines and no card shadows.
- Cards have about a 22px radius and sit only 6px apart, so they read as one tiled sheet.
- Black `#000000` and one tan, `#eabf91`. Green `#ceffc4` and peach `#ffe1c4` appear only as status chips.
- The top strip has no card. Two figures hang from thin vertical rules over one thick bar: black, then tan, then hatching for what is left. This suits anything with a total, such as RAM, disk or a budget, but not as separate rounded pieces. Neel on the Megaladon mock: "I don't like the bubbling. I would rather it be like one streamlined bar."
- Figures are about 20px in regular weight with the unit in grey. Titles are about 14px.
- A table with thumbnails, filter pills and status chips fills the bottom.

## Atlas (assistant home, light)

- **The font he likes** (2026-12-23). Set beside it at the same size, Geist matches: Light for the headline with tight spacing, Regular for text. It is free to ship (OFL).
- Window `#e8e7ea`, cards `#f5f5f5`, inner cards white, black `#0f1015`.
- Opens with a sentence that says what needs attention, then the buttons to deal with it.
- Two saturated gradient tiles, green and orange, hold the two numbers that matter. Everything else is grey.

## Enigma (developer tool, dark)

- Background `#141414`, cards `#1b1b1b`, hairline borders, one orange.
- The one to follow for dense tables: monospaced figures, dashed row dividers, tiny bar charts inside rows, one bar in orange against grey ones.

## CityCare (hospital, light over black)

- White cards above a solid black band that holds the alerts. The split separates "how things are" from "what needs you".

## Helios Investments (finance, dark plum)

Sent 2026-12-31: "can you redesign meg dashboard using this insp". Unlike the other four, its cards are outlined and it uses glow.

- The window is a lit plum-grey, `#5d565d` at the top falling to `#373737`. The cards on it are almost black, `#0a0a0a`, with a thin grey outline. That contrast is the look: a black window with grey cards loses it.
- Poppins for headings and buttons, Urbanist for rows and small text. Both are free to ship (OFL).
- One gradient, `#947990` to `#4e3549` to clear, marks whatever is selected. Everything else that can be pressed is a black pill or a thin outline.
- The loudest thing is a sunrise behind the main button. On Megaladon the arc over it became the RAM gauge, so it has a job.
- Neel on the first version, which had a plain gradient behind the cards and the stick of RAM in one: "make a nicer background with effects, dont use the ram stick anymore". The answer was folds of plum satin rendered in Blender, with cards that show a blurred, darkened copy of the same picture. That gives frosted glass in an app that can't blur.
- The next note was "smoother, liquid glass". Flat frosting with a thin outline wasn't it. What made it read as liquid glass: wide, soft folds behind with no dust or fine stripes, edges that bend the folds, and light only on the rims that face it. It was drawn by a small Rust file on the processor, so the picture and the app use the same code.

## What not to copy

These are presentation pictures and have never been used with real data.

- Aurex's "$ 276,88.39" isn't a number, its four bars all say $2750.00, and two different cards show the same small chart. Each chart needs its own data or shouldn't be there, and a bar keeps its true width even when a label no longer fits.
- Some of the text is 7 or 8px. Nothing under 11px in a real window.
- Much of the charm of Aurex and CityCare is one big photograph. Without a picture that belongs to the subject, the figure bar has to do that work. Don't fill the gap with decoration: a large shark logo tried on the Megaladon mock looked stuck on and came out. He did ask for "a subtle background kind of thing" there; the answer offered was a dimmed picture of the subject, a stick of RAM with as many chips lit as memory is used, and he kept it ("ram is fine").
