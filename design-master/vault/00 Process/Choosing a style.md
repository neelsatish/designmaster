---
type: process
keywords: [style, choose, select, knobs, energy, motion, density, direction]
tags: [process]
---
# Choosing a style

## Three knobs
Every style note carries three 1-10 knobs. Set the brief's knobs first, then pick the style that sits closest.

- **Energy** - how loud. 1-3 calm and trustworthy (banks, docs, education), 4-6 confident (SaaS, products), 7-10 loud (events, games, youth brands).
- **Motion** - how much moves. 1-3 state changes only, 4-6 hero entrance + loops + hover, 7-10 motion is the content (launches, video, games).
- **Density** - how much per screen. 1-3 one idea per screen (luxury, launches), 4-6 marketing pages, 7-10 tools and dashboards.

A person can say "energy 8" or "calmer" or "denser" and the knobs move; restate the new knobs when they do.

## How to pick
1. The product note lists fitting styles; the first is the safe default.
2. `python scripts/vault.py match "<brief>"` scores every style on keywords, best-for and avoid-for. Take the top unless it fights the brand words.
3. One style per product. A second style may appear in exactly one moment (a brutal type moment on a Swiss page) and nowhere else.
4. Write the reason in one sentence. If you cannot, the pick is wrong.

## Mixing rules
- Palette and type come from the style unless the client has a brand; a client brand always wins over the style palette.
- Never mix two depth systems (glass + clay, neumorphism + flat shadows).
- Never mix light ground and dark ground sections more than once per page (one contrasting band is fine).

## The house default
With no signal at all: [[SaaS Clean]] knobs 4/5/5 for products, [[Editorial Magazine]] 5/3/6 for content, [[Monochrome Dark]] 4/5/7 for tools. See [[Neel house rules]].
