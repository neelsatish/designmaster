---
name: design-master
description: >-
  Design and motion work to Neel's taste: websites, 3D and shader scenes, animation, design systems
  and motion graphics video. For dashboards, app screens and tools use dashboard-master. Also makes
  and applies named design rules ("make me a design rule", "use cyberpunk2077"). Use when building,
  restyling or reviewing any of these for Neel.
---

# Design master

This skill holds what you can't know on your own: Neel's taste, his brands, his saved design rules, and the traps his projects have already hit. It leaves out general design advice on purpose. You already know typography, colour, layout, accessibility and motion, so design from the brief with your full range. Nothing here is a style to fall back on.

## What to read

- `references/neel.md` before any design work. It is short, and it comes from how he reacted to real builds.
- `references/brands.md` when the work is for Cinder, Myriad, Seerey or the portfolio.
- `references/film.md` for video and animated shorts.
- `references/gotchas.md` before shipping WebGL, 3D models or a published preview.
- `references/design-rules.md` when he asks to make, change or save a design rule.

If he names a design rule, read `designmaster/rules/<name>/v<current>/RULE.md` in the project and follow it exactly. It wins over everything here. `python <skill>/scripts/rule.py list` shows what exists. Rules marked TEST apply only when he names them in that request.

## Finding the direction

Start from the subject: what it is, who it's for, what it's made of, where it comes from. The look should be one that could only belong to that subject.

Ask about facts only Neel has, such as what the business sells, which photos to use or what the page is for. Don't invent them, and mark any gap as a visible placeholder. Don't ask him to describe a style in words; he decides by looking. When the look is open and the build is large, make three or four directions that differ in idea and not only in palette, render each one as a real first screen, and let him pick. For small work, choose one yourself and say why.

With no direction given, you drift to a few habits: cream or off-white backgrounds, italic accent words in headlines, "01 / 02 / 03" section labels, small monospace labels, and pill-shaped buttons. Each is fine when the subject asks for it, and several appear in work Neel has approved. If one turns up and you can't say what in the brief put it there, replace it. Avoiding the list by swapping in a second stock look is the same mistake.

## Building

Neel would rather wait for a long build than get a thin one. Put the effort into the one or two things people will remember, and finish the rest properly: real states, phone layout, keyboard use, reduced motion.

Use real material wherever it exists: his photos, his footage, the product's actual interface, licensed models and textures with credit.

## Looking at it

Judge the rendered result, never the code. `node <skill>/scripts/shoot.mjs <file or URL> <out folder>` scrolls the whole page at desktop and phone width and reports sideways overflow, console errors and failed requests. Add `--frames 8 --every 150` to see motion as a sequence, since one still can't show whether an animation works, and `--reduced` for the reduced-motion version. Open the images and look at them.

When he gave a reference, put your render beside it at the same size and compare measurements. When he didn't, compare with the best real example of that kind of thing you know. Fix what falls short, and tell him plainly what is still weak.

`python <skill>/scripts/contrast.py --css <file>` measures text contrast from colour tokens. `node <skill>/scripts/extract.mjs <url> <out folder>` pulls the real colours, fonts and sizes from a reference page.

## Keeping it current

When Neel corrects something and the correction would hold for the next project too, add it to `references/neel.md` in his words, with the date. Replace the line it contradicts. Leave out general design advice and one-off fixes; that is how the last version of this skill filled up.
