# Portfolio

Neel's portfolio: a short trip over a hazy, rolling sea to a laptop on a boat, and through its screen into the work.

```bash
npm install
npm run dev      # local preview
npm run build    # static site in dist/, relative paths, host anywhere
```

## The page, top to bottom
1. **The voyage** (`src/voyage.js`, three.js): scrolling flies the camera from the sea to the boat, then to the laptop on its funnel (`src/laptop.js`). The screen (`src/ready.js`) asks "Ready?", and "Yeah" falls through it. The water is `src/ocean.js`: 192 waves summed each frame, a mesh that they push into swells, and the haze reflected in it. Banks of fog drift over it, behind the boat and in front (`src/fog.js`). `src/sky.js` holds the haze's colours, measured from Neel's reference photo; everything else (water, fog, planet, boat light) reads them from there, so change a colour once. The planet and the sky sit behind on their own canvases (`stars.js`, `planet.js`, `chart.js`), drawn once and kept (`drawn-once.js`).
2. **The cards** (`src/formation/`): UICapsule's Formation (MIT, see LICENSE.md there) as a React island. Sixteen cards regroup through four layouts as you scroll. `deck.js` deals them, `moments.js` picks three crops of each finished piece. The stage takes the light of the piece in front (`glow` in data.js).
3. **Every piece** (`src/catalogue.js`): large live tiles, area filters, and the Ctrl/Cmd K search.
4. **The ending**: who Neel is and how to reach them, over a still of the same sea (`public/sky/sea.webp`, retaken with `tools/end-shot.mjs` after any change to the opening). The contact link is still a stand-in.

An open piece fills the screen, with its story under it (`fillDetail` in `src/main.js`).

## Adding a piece
- Add it to `src/data.js`. A real one also needs a shader in `src/pieces.js` and three crops in `moments.js`; then run `tools/formation-cards.mjs`.
- A piece not made yet shows a cloth cover (`src/covers.js`). Those are Blender renders: `tools/covers.py`, then `tools/covers-web.py`.

## Type and colour
- Unbounded for the opening only (the name, "Portfolio" in its light weight, "Ready?"), Newsreader for titles, Manrope for text and controls.
- Colour comes from the work: near-black and linen everywhere else. Tokens and their contrast are at the top of `src/style.css`.

## On phones
- Test in WebKit as well as Chromium: every iPhone browser is WebKit.
- Everything is drawn at full sharpness (up to 2x) on every device. Neel wants to be asked before any quality is given up for speed.
- Change a canvas's size only right before drawing it, and size the pinned scene with `lvh`, so the address bar folding away neither blanks nor uncovers anything.

## Parked
- The PS1 castle (`src/castle.js`, `psx.js`, `psx3.js`): set `CASTLE` in main.js to bring it back.
- The helix and orb mocks (`mocks.html`, `showcase.js`).
