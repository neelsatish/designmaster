# designmaster

Design rules made with the design-master skill. Each folder in `rules/` is one named rule:

- `rule.json`: the name, the versions and which one is current
- `v1/RULE.md`: the rule itself (tokens, typography, colour, layout, motion, components, voice, bans, references)
- `v1/references/`: the reference images and the values pulled from reference pages
- `v1/preview.html` or a mockup image: the six-screen preview

A locked version is never edited. Changes go into a new version (`rule.py bump`).
To use a rule, say "use <rule name>" in any design prompt.
