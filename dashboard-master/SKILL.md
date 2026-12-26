---
name: dashboard-master
description: >-
  Dashboards, app screens, settings pages, admin panels and desktop tools to Neel's taste: anything
  people open to read numbers or get a job done. Use when building, restyling or reviewing one for Neel.
  Websites, landing pages, 3D scenes and video belong to design-master.
---

# Dashboard master

A website is there to be remembered. A dashboard is there to be read, many times a day, often for a few seconds. This skill is separate because the website skill's advice (one memorable idea, rich material, a scene carried through) made a worse dashboard. It holds what Neel said and what one failed build taught. You already know layout, type, charts and accessibility, so use your full range for the rest.

Read `references/looks.md` before choosing a look. It has the four dashboards Neel picked, measured, with what to take from each and what not to. If the work is for one of his brands, its colours are in `design-master/references/brands.md` or in the project's own files.

## Before drawing

Write down three things. If the project doesn't answer them, ask Neel; don't fill them in.

1. **The questions**, in order: what he opens this to find out. Use his words. For the RAM app they were "where is my RAM going" and "what's using what".
2. **The real data** for each question: actual names, units, how many rows, the longest name, and what is missing. Get it from the running program.
3. **The action** he takes once he knows, and whether the app could do it for him.

The first question gets the most space on the home screen, and every other part of it answers a listed question or goes. Give the short answer there and put the full one a click away.

Match the density to the kind of tool. Neel, 2026-12-23: a utility such as an optimiser should be "decently simple and not like full of clutter", showing "the usage, clean", with the choices about how cleaning works kept in settings. A tool someone works in all day can hold more. His measure of Aurex Living, his favourite: "a good amount of clutter", "not too simple and it's not too packed", though "a bit too condensed for something like an optimizer".

## A style word is a material, and a material needs a job

When Neel names a style ("claymorphism, black and white, soft glow"), it describes the finish and not the screen. Settle the layout in flat greys first. Then give the finish to the one or two parts that earn it, usually the main action and the thing being measured. Cards stay flat and quiet.

The Megaladon home screen of 2026-12-23 did the opposite. Every card, button, icon tile and the menu got the same lit edge, shaded edge and glow, so nothing stood out. He had meant "the white components to have some glow, not the entire blob itself". A chart with a single point on it took the most space, and the home screen listed no apps, although "what's using what" was a reason for building it.

When it isn't clear which parts an effect is for, give it to the fewest that make sense and say which.

If two words in a request fight each other, say so in a line and choose. Clay is recognised by its soft colour, so in strict black and white it turns into grey embossing.

## Colour

Colour carries meaning here: a state, or the one part he can act on. Black, white and greys do the rest. Say what each colour means before using it, and use it for nothing else. For Megaladon he chose dark "but I want the slight color variation as well" (2026-12-23): greys far enough apart that panels separate from the background, plus one accent.

## Borrowing from a reference

Take a reference's spacing, type and contrast, and use its signature device once, where the data suits it. Megaladon's second version (2026-12-23) put Aurex's thin stripes in four cards and its pill-ended bars in a fifth. Neel called it "a lot better" but "something is off".

A mark that shows an amount is drawn to scale from zero. In that version every bar had room for its label added to its length, so 212 MB looked like a quarter of 2.8 GB; labels go beside the bar. A row of stripes also reads as history, so don't use one for a single reading.

## Check what the toolkit can draw

Look at how the app draws before promising a look. The four references lean on photographs, wide blurs and a good typeface. Megaladon paints its own window on the processor and can't blur, so each effect there is hand-made and has to be worth it. It can draw pictures, so glows and scenes can be made beforehand, and it can carry its own font. A system font is what he called "super duper basic". If the look and the toolkit don't fit, tell Neel before building, with the cost of each way out.

For a native app, agree one screen as an HTML mock at the real window size, using only effects the toolkit can draw, before porting it.

## Looking at it

`node <skill>/scripts/shoot-window.mjs <file or URL> <out folder> --sizes 1104x721,1440x900` captures the window at each size and reports text that is cut off, text under 11px and sideways overflow. For a native app, use its own screenshot or check mode, on the system it ships on. A picture made elsewhere can swap the font and roughen the curves, so check that the typeface in the picture is the one the code asks for, and say so when you show him one that isn't.

Open the pictures, then:

- Answer each listed question from the picture alone. If you have to hunt, so will he.
- Put it beside the reference at the same size. Compare how many things are raised, how many sizes of type there are, the gaps, and what the eye lands on first.
- Look at it with real data in a bad state: the longest name, nothing to show, still loading, a value that isn't reported, a machine at 95%.

Tell him plainly what is still weak.

## Keeping it current

When he corrects a dashboard and the correction would hold for the next one, add it here in his words with the date, and replace the line it contradicts. Leave out general advice.
