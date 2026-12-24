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

## The other version: table.html
Neel is comparing it with the page above, so both are kept. The sea, sky and planet are the same, then:
1. **The lighthouse** (`src/lighthouse.js`): an island far out, its beam turning while nobody scrolls. The scroll flies in at the window of the round room under the lamp, to a desk where the laptop asks "Ready?". The way in is the `WAY` list at the top of the file.
2. **The pour** (`src/spill.js`): no cut. The laptop lifts off the desk and the pieces fly out of its screen, past the lens. "Yeah" scrolls it for you. The scroll positions of every step are in `onDeckScroll` in `src/main.js`.
3. **The table** (`src/deck.js`, `deck.css`): the pieces land on the table, seen from above, and four go on as things to use: a print you light, a contact sheet under a magnifying glass, a handheld, a tablet running the Room. `src/deck-light.js` lays the windows' light and the time of day over it, from dawn to night.
4. **The cards**, then **every piece as widgets** (the `widgets` option in `src/catalogue.js`).

The things on the table are Poly Haven scans rendered by `tools/deck-objects.py`, the two devices are modelled in `tools/deck-devices.py`, and `tools/deck-prints.mjs` draws the prints and the contact sheet. What it takes from Neel's five favourite sites is in `design-master/references/neel.md`.

### Making the lighthouse
Its light is path-traced once in Blender and saved into its textures, so the page only draws it. Scripts are in `tools/lighthouse/`, run in this order with Blender's Python (`pip install bpy`), with the scans and textures they name fetched into `/tmp/ph`:
- `island.py` bends three scanned cliffs round into an island; `lighthouse.py` adds the tower, cottage and room (`room.py`).
- `bake.py split` throws away whatever the page's camera never sees and unwraps the rest, by the way in listed in its `path()`. **Keep that in step with `WAY`**: a new route shows holes.
- `bake.py relay <isl|tower>` lays that part's patches out again without cutting anything. Bake it and write its mesh again afterwards, always both.
- `bake.py <isl|tower|room|desk|slab> 4096 <samples>` saves the light, one part at a time (up to 15 minutes each on 4 cores; run nothing else that needs much memory beside it); `tone.py` takes out the grain and writes the picture; `bake.py glb` and `pack.py` write the meshes; `shore.py` the map the surf follows.

The room is lit differently from the outside, like a film set at dusk: `bake.py` gives it a hard pale sun from high on the right and one warm lamp. `src/room-air.js` adds the shafts in its air, live; its `SUN` and window angles repeat the ones in `bake.py` and `lighthouse.py`, so change them together.

## Adding a piece
- Add it to `src/data.js`, to the ring in `src/formation/deck.js` and to the rows in `src/catalogue.js`. Then it is one of two sorts:
- **A shader** (`piece`) lives in `src/pieces.js`, with three crops in `moments.js`; run `tools/formation-cards.mjs`.
- **A whole page** (`page`: Room, Pin wall, Mercury) lives in `public/live/`, one HTML file each with no build step, copied from `experiments/bolder-ui` on `claude/project-thread-k3wpj3`. To replace one, copy the new file in, swap its Google Fonts links for `embed.js` and `fonts.css`, keep what our copy changed (Room: the small-frame styles, `stack`, `VH<520` and `keepsEscape`; Mercury: its styles' last lines and `size()`), and run `tools/live-shots.mjs`. `src/pages.js` shows it in a frame and holds it still while nobody sees it. On touch screens it runs only once opened.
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
