# Three bolder interfaces

Made 2026-12-23, when Neel asked for UI that isn't bland. Explorations, not tied to a product. Plain pages, no build step: serve this folder and open `index.html`.

- `room.html`: a home app that is a photoreal house, cut open: living room, bedroom, kitchen and study (built out 2026-12-24; it began as the living room alone). Tap a room to fly in. Every lamp and appliance, and each time of day, was rendered as its own picture with only that light on; the page adds them up, so brightness and colour change live. Up and down dims a lamp, sideways changes its colour, dragging a window moves the clock. Pictures are in `house/`: `_lo` for all rooms at once, the 2560 one only for the room you are in.
  To add a room: render its lights, add an entry to `ROOMS` (each control's box, glow point and strength) and its id to `GRID`.
- `pins.html`: a clock, weather, timer and music screen pushed out of a wall of about 9,000 pins (three.js).
- `mercury.html`: a sound mixer. Closer to the middle is louder. The sounds are synthesised in the page.

`tools/` holds the scripts that made the pictures (Blender's Python, `pip install bpy`). Paths in them point at `/home/user/work`. Run `fetch.py` for the models and `tex.py` for textures and skies. Living room: `room.py 2560 64 <lights> full`, then `enc.py`. Other rooms: `house.py 2560 64 <lights> hf <room>`, then `enc2.py hf <room>_<light> ...`; it also writes where each control landed in the picture. About 6 minutes a light on 4 cores. The four skies must be the 8k versions, lined up by `align.txt`.

Models, textures and skies: Poly Haven, CC0. Weather and room values are samples.
