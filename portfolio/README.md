# Portfolio (layout demo)

A night sky with one galaxy per area of work. Pick a galaxy and the camera jumps into it; the projects float in an arc in front of you. Every project is two clicks from the sky, and "All projects" is a plain list that skips the 3D entirely.

```bash
npm install
npm run dev      # local preview
npm run build    # static site in dist/, relative paths, host anywhere
```

## What is where
- `src/data.js` – galaxies (areas of design) and the designed pieces in each. All eight pieces are placeholders for now.
- `src/art.js` – wireframe stand-ins for each piece. Replace with real 16:10 images.
- `src/scene.js` – Three.js: starfield, particle galaxies round the black hole, hyperspace streaks, camera positions.
- `src/blackhole.js` – the pixel-art scene: a black hole (thin edge-on disc, full lensed ring, debris) over a horizon of lit clouds, a sea of cloud and cliffs. A shader draws the spinning gas, a stepped glow and the clouds lit by the hole into a small texture each frame (one texel = one art pixel, about 2 CSS px), shown on a plane that covers the sky. Colours snap to 9-step fire, indigo and purple ramps with ordered dithering.
- `src/contours.js` – animated contour lines behind an open project, after Neel's Unicorn Studio scene "Topographic Contour Map" (rebuilt as one shader; runs only while a project is open).
- `src/main.js` – views (sky, galaxy deck, project, list), the jump timeline (GSAP), input, hash routes.
- `src/style.css` – tokens at the top (contrast written beside them), then components.

## Routes
`#brands` opens a galaxy, `#cinder` opens a project. No hash is the sky.

## Input
Mouse, trackpad (one card per flick), arrow keys, Home/End, Esc to go back a level, touch swipe. Reduced motion swaps the jump for a short fade.
