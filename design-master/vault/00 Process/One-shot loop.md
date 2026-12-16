---
type: process
keywords: [workflow, one-shot, process, loop, build, plan]
tags: [process]
---
# One-shot loop

The whole method on one page. A one-shot is not luck: it is making every decision on paper first, so the build has nothing left to guess.

1. **Intake.** Turn the prompt into a filled [[Design brief]] with [[Brief intake]]. Fill every gap with a stated assumption, never a question, unless the gap changes what gets built (a missing product, not a missing colour).
2. **Pack.** Run `python scripts/vault.py pack "<brief in a sentence>"`. It returns the product note, the top style and its palette, type, motion and component notes, plus this loop, the gate and the slop list. Read all of it. Override the style with `--style "<name>"` when the brief names a look.
3. **Decide on paper.** Write the plan before code, in this order:
   - Line 1: product type and the one main action.
   - Line 2: style, palette and type pairing, and one sentence on why they fit this brand.
   - Knobs: energy, motion, density (1-10) from [[Choosing a style]].
   - One line per section or screen: its single idea, its visual, its motion and why it moves.
   - All the copy, written with [[Copy that sounds human]]. No lorem ipsum, ever.
4. **Tokens first.** Write the `:root` tokens (colour, type, space, radius, shadow, easing, duration) from [[Design tokens]] before any component. Components only read tokens.
5. **Build** section by section with the component notes. Real content, real states (hover, focus, active, disabled, loading, empty, error).
6. **Motion pass.** Add the hero entrance, the one signature moment and the hover/press layer from [[Motion principles]]. Then [[Reduced motion]].
7. **Gate.** Run [[Design gate]]: the scripts, the screenshots at 1440, 768 and 390, and the eye checks. Fix every fail, re-check only what changed.
8. **Hand back.** Say what was built, the assumptions made, and how to change the knobs. If the person corrects something, add a line to [[Lessons log]] so it never happens again.

## Speed rules
- Do not ask more than one question, and only when step 1 says so.
- Do not render or screenshot after every small change: check at the gate, then once after fixes.
- Do not re-read notes already in the pack.
