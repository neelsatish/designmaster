# Portfolio (layout demo)

A pixel-art sky round a black hole, in the four retro stripes (navy, gold, orange, red). Each planet is one area of work. Pick a planet and the view dives into it at hyperspeed: stripe-coloured streaks, then the four stripes wipe across and the pieces float in an arc in front of you. Every piece is two clicks from the sky, and "All work" is a plain list that skips the animation entirely.

```bash
npm install
npm run dev      # local preview
npm run build    # static site in dist/, relative paths, host anywhere
```

## What is where
- `src/data.js` – areas of design (with their stripe colour) and the designed pieces in each. All eight pieces are placeholders for now.
- `src/art.js` – wireframe stand-ins for each piece. Replace with real 16:10 images.
- `src/sky/blackhole.js` – the black hole and planets, a 12 s seamless loop made with the pixelcore skill and engine (`src/sky/engine`, MIT, github.com/xikhar/pixelcore). Spec and choices: `src/sky/DECISIONS.md`.
- `src/sky/layout.js` – where the hole and the planets sit (shares of the screen, wide and tall), used by the scene and the page.
- `src/sky.js` – loads the scene, places the planet buttons over it, falls back to a CSS sky without WebGL2.
- `src/warp.js` – the pixel overlay: hyperspeed streaks, the stripe wipe, and the backdrop inside an area (contour lines, the stripe band, parallax with the deck).
- `src/main.js` – views (sky, area deck, piece, list), the jump timelines (GSAP), input, hash routes.
- `src/style.css` – tokens at the top (contrast written beside them), then components.

## Routes
`#brands` opens an area, `#brands-2` opens a piece. No hash is the sky. `?still` holds the sky on one frame (for slow test machines).

## Input
Mouse, trackpad (one card per flick), arrow keys, Home/End, Esc to go back a level, touch swipe. Reduced motion swaps the jump for a short fade. The sky stops drawing while you are inside an area.

## Known limits
- The sky's pixel frame is set when the page loads. Rotating a phone or resizing a lot letterboxes it until a reload.
