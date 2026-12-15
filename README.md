# Design master

A Claude skill that turns the model into a senior UI/UX designer and motion graphics engineer that one-shots design prompts.

Its twist on other design skills: the knowledge lives in an **Obsidian vault** of linked notes, not in tables. For any brief, a small script pulls a **context pack** from the vault: the product type, the best-fitting style with its palette and type, the motion and component notes, Neel's own house rules, and a lessons log that grows with every correction. Claude plans on paper, builds once, and runs a **design gate** (a slop linter, a contrast checker and screenshots) before handing anything back.

## What's inside

```
design-master/
  SKILL.md              the one-shot loop Claude follows
  vault/                the Obsidian vault (open this folder in Obsidian)
    Home.md             map of every note
    00 Process/         one-shot loop, brief intake, choosing a style, design gate, AI slop tells, copy, lessons log
    10 Styles/          33 styles, each with knobs (energy, motion, density), moves, tokens, motion and don'ts
    20 Products/        15 product types: flow, must-haves, pitfalls, motion budget, fitting styles
    30 Foundations/     typography, type scale, colour, contrast, spacing, layout, icons, imagery, responsive, dark mode, tokens, depth, data viz
    40 Motion/          principles, easing tokens, micro-interactions, entrances, view transitions, scroll, kinetic type,
                        SVG, GSAP, Motion for React, shaders, Three.js, Remotion, motion graphics for video, reduced motion, performance
    50 Components/      buttons, cards, nav, heroes, forms, modals, tables, states, toasts, tabs, pricing, footers, command palette
    60 Palettes/        25 named palettes, all AA-checked
    70 Type/            20 free font pairings
    80 Recipes/         token, motion-layer and starter-page code (kept in sync with assets/)
    90 House style/     lessons from Myriad, Cinder and OpenCodeVideo
    Templates/          design brief, style note, lesson
  assets/               starter.html, tokens.css, motion.css
  scripts/
    vault.py            match / pack / note / search / list
    slop_lint.py        AI tells, accessibility and motion hygiene in built files
    contrast.py         WCAG contrast for pairs, CSS tokens, or every vault palette
    shoot.mjs           screenshots at 1440 / 768 / 390, plus overflow and console errors (needs Playwright)
    check_vault.py      broken links, missing fields, unreachable notes, recipe drift
    build_home.py       rebuilds Home.md (and recipe notes with --recipes)
```

## Install

Copy the `design-master` folder into your skills folder:

- Personal (all projects): `~/.claude/skills/design-master` (Windows: `%USERPROFILE%\.claude\skills\design-master`)
- One project: `<project>/.claude/skills/design-master`

Python 3 runs every script with no installs. `shoot.mjs` needs Node and Playwright (`npm i -D playwright`).

## Try it

```bash
cd design-master
python scripts/vault.py match "landing page for a CLI that deploys AI agents, dark and sleek"
python scripts/vault.py pack  "website for a small family bakery in Lisbon" | less
python scripts/vault.py note  "Palettes#Ember paper"
```

Then just ask Claude for a design: "Build a landing page for ...", "Make a 30-second explainer in Remotion about ...", or "This dashboard looks generic, fix it."

## Keep it growing

- Open `design-master/vault` in Obsidian to browse the graph and edit notes.
- Add a style: copy `Templates/Style note.md` into `10 Styles/` and fill every field, then run `python scripts/build_home.py` and `python scripts/check_vault.py`.
- When a build needs correcting, the fix goes into `00 Process/Lessons log.md` as a numbered rule.

## Credits

Inspired by [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (searchable style data and design-system dials) and [taste-skill](https://github.com/Leonxlnx/taste-skill) (anti-slop rules and a finish gate). No text or code was copied from either. Everything here was written for this vault.
