# Three bolder interfaces

Made 2026-12-23, when Neel asked for UI that isn't bland. Explorations, not tied to a product. Plain pages, no build step: serve this folder and open `index.html`.

- `room.html`: a home app that is one photoreal room. Each lamp, the stove, the TV and each time of day was rendered as its own picture with only that light on; the page adds them up, so brightness and colour change live. Up and down dims a lamp, sideways changes its colour, dragging the window moves the clock.
- `pins.html`: a clock, weather, timer and music screen pushed out of a wall of about 9,000 pins (three.js).
- `mercury.html`: a sound mixer. Closer to the middle is louder. The sounds are synthesised in the page.

`tools/` holds the scripts that made the room's pictures (Blender's Python, `pip install bpy`). Paths in them point at `/home/user/work`. Run `fetch.py` for the models, `tex.py` for textures and skies, `room.py 2560 64 <lights> full`, then `enc.py`. About 5 minutes a light on 4 cores. The four skies must be the 8k versions, lined up by `align.txt`.

Models, textures and skies: Poly Haven, CC0. Weather and room values are samples.
