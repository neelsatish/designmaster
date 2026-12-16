# Portfolio (retro stripe, star catalogue)

A near-black page whose one graphic is four stripes: navy, gold, orange and red. The hero is a banded, ringed gas giant on an axial tilt over glowing stars, with a game-style scan (brackets, a sweep, callouts with readouts). Each of the four ring bands is one area of work. Below it, an index lists every designed piece, so each one opens in one click. "All work" is a plain list in a dialog.

The earlier black hole version is saved at commit 255c113 on this branch.

```bash
npm install
npm run dev      # local preview
npm run build    # static site in dist/, relative paths, host anywhere
```

## What is where
- `src/data.js`: the four areas (catalogue codes NS-01 to NS-04, stripe colour) and the pieces in each. All eight pieces are placeholders for now.
- `src/art.js`: wireframe stand-ins for each piece, tinted per area. Replace them with real 16:10 images.
- `src/chart.js`: the hero planet (SVG): muted stripe bands with wavy edges, shading, atmosphere, rings in front of and behind the planet with their shadow, and the scan HUD and callouts.
- `src/stars.js`: the glowing star canvas behind the hero (twinkles at about 30 fps only while on screen).
- `src/contours.js`: animated gold contour lines behind an open piece. It is rebuilt from Neel's Unicorn Studio scene "Topographic Contour Map" and runs only while a piece is open.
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
- **Reduced motion:** the entrance, the scan and the twinkle are off.
