# Design master

A Claude skill for design and motion work to Neel's taste.

It is small on purpose. Claude already knows typography, colour, layout and animation, so the skill holds only what it can't know: what Neel likes and has turned down, his brands, his saved design rules, and the technical traps earlier builds hit. Three small tools let Claude look at its own work.

```
design-master/
  SKILL.md                     how to find a direction, build and check
  references/
    neel.md                    his taste, from his reactions to real builds
    brands.md                  Cinder, Myriad, Seerey and the portfolio
    film.md                    lessons from the animated shorts
    gotchas.md                 WebGL, preview hosting and asset traps
    design-rules.md            how to make a design rule
  scripts/
    shoot.mjs                  scroll a page at two widths and save every screen, or a run of motion frames
    extract.mjs                measure colours, fonts and sizes on a reference page
    contrast.py                text contrast
    rule.py                    create, check, lock and version design rules
designmaster/rules/            the saved rules
```

## Use it

Ask for what you want: "build a site for ...", "make this feel alive", "this looks generic, fix it".

Say **"make me a design rule"** to turn your taste into a named rule through a quiz, references and a six-screen preview, then **"use \<name\>"** in any later request.

## Install

Copy `design-master` into `~/.claude/skills/` (on Windows `%USERPROFILE%\.claude\skills\`). Delete the old copy first, or its files stay behind. The Python scripts need Python 3 and nothing else. The two `.mjs` scripts need Node and Playwright.

## The first version

It had a 110-note vault of styles, palettes, components and rules, written for earlier models and removed in December 2026. It is in the history at commit `c91ffd7`.
