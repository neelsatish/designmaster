---
type: process
keywords: [quiz, questions, style quiz, preferences, multiple choice, narrow down, taste]
tags: [process]
---
# Style quiz

Asked by the [[Design rule builder]]. Each question has at most four options plus "Other" and "Skip", so it fits multiple-choice tools such as Claude Code's question tool. Ask in rounds of 3-4 questions. Under each answer, the **->** line says what it sets and what it lets you skip. Never ask a question an earlier answer already settled.

Before round 1, offer: "Want to see the options first? I can open a swatch page" (`rule.py swatches`).

## Round 1: direction
**Q1. Which direction feels closest?**
- Clean and modern -> Q2a
- Warm and natural (beige, paper, plants) -> Q2b
- Dark and technical -> Q2c, then skip Q3 (dark is decided)
- Expressive (retro, bold, playful) -> Q2d

**Q2a. Clean and modern: which kind?** Swiss grid and one accent ([[Swiss Minimal]]) · Startup product, crisp UI ([[SaaS Clean]]) · Magazine with big serif headings ([[Editorial Magazine]]) · Quiet luxury, lots of space ([[Luxury Minimal]])

**Q2b. Warm and natural: which kind?** Beige paper and dark ink ([[Paper and Ink]]) · Plants, earth tones, organic shapes ([[Organic Natural]]) · Japanese calm, natural textures ([[Japanese Minimal]]) · Cozy and hand-made ([[Hand-Drawn Sketch]])

**Q2c. Dark and technical: which kind?** Black monochrome, pro tool ([[Monochrome Dark]]) · ASCII and terminal ([[Terminal CLI]]) · Sci-fi HUD and neon ([[Cyberpunk HUD]]) · Space and soft glow ([[Cosmic Sci-Fi]])

**Q2d. Expressive: which kind?** Retro -> Q2e · Bold and raw, thick borders ([[Neo-Brutalism]] or [[Brutalist Raw]]) · Playful, toy-like, squishy ([[Playful Toy]] or [[Claymorphism]]) · Loud collage, maximal ([[Gen Z Maximal]])

**Q2e. Which retro?** Pixel and 8-bit ([[Pixel Arcade]]) · Y2K chrome and bubbles ([[Vaporwave Y2K]]) · 80s synthwave ([[Retro Futurism]]) · ASCII and terminal ([[Terminal CLI]]). Pixel, ASCII and synthwave settle Q5 and Q6, so skip them.

**Q3. Light or dark?** Light · Dark · Warm off-white paper · Both, with a theme switch

## Round 2: colour, type, shape
**Q4. Colour mood?** Neutral with one strong accent · Earthy and muted · Pastel and soft · Vivid and saturated. With "Other: I have brand colours", ask for the hex values and skip the mood.

**Q5. Typefaces?** Clean sans · Elegant serif headings with sans body · Monospace and code · Rounded and friendly. With "Other", take any font name, or chunky, hand-drawn or pixel.

**Q6. Corners and depth?** Sharp and flat, lines not shadows · Slightly rounded with soft shadows · Very rounded and soft (pills, clay) · Hard outlines and offset shadows. If they picked glass in Other, note [[Glassmorphism]] as a depth system.

## Round 3: content and feel
**Q7. How busy?** Airy, one thing per screen · Balanced · Dense, lots of information · Depends on the page (marketing airy, app dense)

**Q8. Pictures?** Real photographs · The product's own UI · Illustrations or 3D renders · Type only, no pictures. Other covers pixel art and ASCII art.

**Q9. Motion?** Almost still · Subtle and quick · Smooth and noticeable · Big and showy, like a launch video. "Almost still" sets motion 1-2 and skips motion detail in the rule.

**Q10. Pick up to three words:** calm · confident · playful · rebellious · luxurious · cozy · technical · friendly · serious · weird. (This is a multi-select.) The words set the energy knob and the copy voice.

## Round 4: the negatives (always ask)
**Q11. What do you dislike?** This is a multi-select, and anything picked becomes a hard ban in the rule. Gradients · glass and blur · emoji · everything rounded · dark mode · stock photos · tiny text · lots of animation · corporate blue · beige · neon · too much whitespace

**Q12. Where will this rule be used?** Websites · Apps and dashboards · Video and motion · Everything

## After the quiz
Read the answers back in two lines ("Warm paper, serif headings, sharp and flat, airy, subtle motion. No gradients, no emoji."). Then ask for references ([[Reference capture]]).
