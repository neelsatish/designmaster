# Making a design rule

A design rule is a named, versioned file that pins down a look so any later build can follow it. This flow is Neel's own spec.

1. **Quiz.** 8 to 12 multiple-choice questions, three or four at a time, all skippable, always including what he dislikes. Write them for this person and this use, and drop any question an earlier answer settled. Where a choice is visual, render the options and show them.
2. **References.** Ask for three to five or more images or pages. For each, record what he likes in his words, what he doesn't want from it, and the values you measured (`scripts/extract.mjs` for pages). Mark estimates as estimates. If two disagree, ask which wins.
3. **Name and write.** Ask for the name, then run `python <skill>/scripts/rule.py new "<Name>"`, adding `--test` for a trial. Write `RULE.md` so that someone who has seen nothing else could build from it: exact values, the job of each colour, and how type, layout, depth, imagery, motion, components and copy behave. Give the reason beside anything surprising. Every dislike becomes a line under "Never". Copy the reference images into `references/`.
4. **Preview.** Six screens, the same six for every rule so they can be compared: landing, dashboard, card, form, phone, motion sample. If he has an image model, make one image or write him the prompt. If not, offer a small preview site. Check the result against the rule before showing it. Error states and rarely used accents are where the first one drifted.
5. **Change, then lock.** `rule.py check <name>` tests contrast and finds unfinished parts. `rule.py lock <name>` freezes the version. Later changes start with `rule.py bump <name>`, which opens v2 and leaves v1 as it was.

Rules live in `designmaster/rules/<name>/` in the project.
