---
type: process
keywords: [design rule, style quiz, my style, define style, brand rules, design system, preferences, references, mood board, lock in]
tags: [process]
---
# Design rule builder

A guided session that turns what a person likes into a **design rule**: a named, versioned, very specific style file that every later build follows ("use rule Ember Desk"). It replaces long, vague prompts with a quiz, real references and a preview the person signs off.

## When to run it
- The person asks to define, set up or save their style, brand or design rules, or says "quiz me".
- The skill is invoked with no clear look, and `designmaster/rules/` has no locked rule. Offer it in one line ("A 2-minute style quiz first, or should I one-shot from the vault?") and go with their answer.
- Never when a locked rule already fits: build with it.

## The steps
0. **Set up the folder.** `python <skill>/scripts/rule.py init` creates `designmaster/` in the project, holding `rules/` and a README.
1. **Quiz.** Ask the [[Style quiz]], which has 8-12 multiple-choice questions. Every one can be skipped, and some answers skip later questions. Use the host's multiple-choice tool when there is one, and ask 3-4 questions per round, never one per message. Offer `rule.py swatches` so the person can *see* the directions before picking. Always ask what they dislike.
2. **References.** Ask for 3-5 or more reference images or webpages. For each one, run [[Reference capture]]. Record what *they* like in their own words, plus the real values you can read (hex, fonts, sizes, radii, grid, spacing, imagery, motion).
3. **Base style.** Turn the answers into one sentence and run `vault.py match "<sentence>"`. Take the closest vault style as the base, and say which style it is and what the rule changes about it.
4. **Name.** Ask what to call the rule. If the person says it is only a trial, add `--test` (or run `rule.py test <slug>` later). A test rule is never applied unless it is named in the request. `python <skill>/scripts/rule.py new "<Name>" --base-style "<vault style>"` creates `designmaster/rules/<slug>/v1/RULE.md` from the [[Design rule]] template.
5. **Write the rule, very detailed.** Fill every section of `RULE.md`: the token block (exact values), typography, colour roles and proportions, layout and spacing, shape and depth, imagery, icons, motion, components, copy voice, do's, hard bans from the dislikes, and the reference notes. Write values, not adjectives ("radius 2px on inputs, 999px on tags", not "slightly rounded"). Copy reference images into `v1/references/`. On claude.ai, also publish the rule as an artifact.
6. **Check.** `rule.py check <slug>` confirms that all required tokens are there, that ink passes contrast, and that no `TODO` is left. Fix until it passes.
7. **Show what you learnt.** Ask whether they have an image model available (an image tool or connector in this session, or one they use themselves).
   - **Yes:** run `rule.py prompt <slug>` and generate **one image** holding the six-screen [[Mockup set]]. If the model is theirs and not in this session, hand them the prompt.
   - **No:** ask "Want a small preview website instead?" If yes, run `rule.py preview <slug>`, which builds `preview.html` with the same six screens from the tokens. Polish its content to the rule, then run `node <skill>/scripts/shoot.mjs <preview.html>` and look at it before showing it.
8. **Changes.** Ask what is off. Edit `RULE.md` (and the preview), re-check, and show again. Repeat until they say it's good.
9. **Lock it in.** Run `rule.py lock <slug>`. Then tell them: "Design rule <Name> v1 is ready. Say 'use <Name>' in any design prompt. You can change it later; changes save as v2 and v1 stays."

## Later
- **Using it:** `vault.py pack "<brief>" --rule <slug>` puts the rule first in the pack. The rule wins over the vault style wherever they differ.
- **Changing a locked rule:** `rule.py bump <slug>` copies it to a v2 draft. Edit, check, preview and lock as before. Never edit a locked version in place (`check` notices if you do).
