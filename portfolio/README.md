# Portfolio (retro stripe, star catalogue)

A near-black page whose one graphic is four stripes: navy, gold, orange and red. The hero is a rendered, ringed rocky planet in those colours, tilted and lit from the upper right, over a real star field. A game-style scan runs over it. Each of the four ring bands is one area of work.

The earlier black hole version is saved at commit 255c113 on this branch.

```bash
npm install
npm run dev      # local preview
npm run build    # static site in dist/, relative paths, host anywhere
```

## What is where
- `src/data.js`: the four areas (catalogue codes NS-01 to NS-04, stripe colour) and the pieces in each. All eight pieces are placeholders for now.
- `src/art.js`: wireframe stand-ins for each piece, tinted per area. Replace them with real 16:10 images.
- `src/planet.js`: the hero planet, ray-traced per pixel in a WebGL2 shader. A cratered terrain in the stripe colours, a shield volcano and a rift, relief lighting, a soft terminator, a warm atmosphere, and Saturn-like rings (C, B, A and F rings, the Cassini division, ringlets) with shadows both ways. It is drawn once per resize, so it never flickers.
- `src/chart.js`: holds the planet canvas. main.js sizes it and places it so the planet sinks behind the horizon. The four ring bands light up from the legend.
- `src/stars.js`: the star field (WebGL2, drawn once): three layers of temperature-coloured stars with glow and spikes on the bright ones, a Milky Way band with dust lanes, a warm bulge and faint gas, and a few small distant galaxies.
- `src/pieces.js`: the four real pieces, each a WebGL shader: Glyph icons (ASCII icon set), Moss and driftwood (organic style study, image in src/pieces/moss.webp, generated with Unicorn Studio's image tool), Prism (light study with diffraction) and Event Horizon (black hole title screen). Under the hero, the four stripes are rounded bands, each running one piece live across the coloured band, blended into its colour, with a light label box on the left (brighter on hover); clicking a band or a card grows it into the project page. Index cards show still frames.
- `src/scene.js`: the animated layer over the planet (WebGL2, half resolution): a sea with waves and the planet's glitter path, fog on the horizon, a twisting ribbon of the four stripes falling into the sea with its reflection and ripples, glass that cracks around a moving cursor, and an ordered dither. The horizon sits where the title ends (main.js measures it); the title has a mirrored reflection in the water. Pauses off screen; one still frame under reduced motion.
- `src/contours.js`: animated gold contour lines behind an open piece. It is rebuilt from Neel's Unicorn Studio scene "Topographic Contour Map" and runs only while a piece is open.
- `src/formation/`: where "Yeah" lands. UICapsule's Formation (MIT, see LICENSE.md there) as a React island: sixteen cards regroup from a ring to an arc, a tilted ring and a gallery as you scroll, then the catalogue follows. `Formation.tsx` is the component with our changes listed at the top, `index.tsx` deals the cards and ties the formation to the scroll, `moments.js` picks the three crops of each real piece. The card images are in public/formation/; redraw them with tools/formation-cards.mjs after changing a piece.
- `src/catalogue.js`: the bento grid of live tiles under it, with the area chips and the search palette.
- `src/main.js`: the legend, the index, the piece dialog, the list, hash routes and the keyboard.
- `src/style.css`: tokens at the top (contrast is written beside them), then the components.

## Type
- **Display:** Archivo, stretched to 112–125% width.
- **Body:** Archivo at normal width.
- **Catalogue data:** JetBrains Mono.

## Routes
- `#brands` scrolls to an area.
- `#brands-2` opens a piece.
- No hash shows the top of the page.

## Motion
- **Entrance (once):** the stripes wipe in, the planet fades up, and the copy rises.
- **Signature:** the scan. Brackets close in, a line sweeps the planet, and callouts draw out one by one. Hovering an area in the legend lights its ring band.
- **Hover:** a card shows its area's stripe along the top.
- **Reduced motion:** the entrance and the scan are off.
