# Tagalong launch video

A 36 second launch film for a made-up company: Tagalong, software for repair shops. The picture is three.js, rendered frame by frame in headless Chromium. The music and sound effects are synthesised in Python. Nothing in it needs a paid licence.

## The idea

One orange paper tag, repair 417, runs through the whole film and carries each scene change.

| Seconds | Scene | How it hands over |
|---|---|---|
| 0-4 | A camera comes in for repair and gets a tag | The view pulls back |
| 4-10 | "Then Saturday happens." Eight more repairs land, one per beat, and paper notes bury the shop | The tag pops out of the pile and the notes blow away on the music's drop |
| 10-12.3 | The name | The tag flies to the app and becomes a card |
| 12.3-20 | The app: drag the tag to the bench, tick off the job, drag it to Ready | The view goes through the tag's hole |
| 20.5-25 | Ada's phone: the text, then the payment | The phone spins and comes round as the tag |
| 25.7-31 | Tidy shelves, every tag flips to Ready | Push into the camera's lens, and its fixed shutter fires |
| 31-36 | Name and tagline | |

## Changing it

- Words, colours and timing are in `src/film.js`. Headlines are the `lead(...)` and `lockup(...)` lines, colours are `C` in `src/kit.js`, and the jobs on the tags are `JOBS`.
- The music is 120 BPM, so a beat is half a second and events sit on that grid. `audio.py` repeats the event times: move something in the picture and move its sound too.
- `src/engine.js` (motion blur, focus, soft shadows, shutter) and `src/kit.js` (titles, tags, strings, easing) don't depend on this film and can be reused.

## Building it

```
npm install
python3 fetch_assets.py assets && python3 debrand.py assets   # models from Poly Haven, then paint out maker names
pip install numpy scipy pillow
./sheet.sh 3,11,16.8,28          # contact sheet of stills at those seconds
./chunks.sh                      # full 1080p60 picture; about 45 minutes on 4 cores without a GPU
./chunks.sh 12-20                # redo only those seconds
python3 audio.py out/mix.wav
./finish.sh                      # joins picture and sound into out/tagalong-launch.mp4
```

`render.mjs` needs Playwright available to Node.

## What worked, what didn't

- Averaging several slightly shifted renders per frame gives motion blur, focus blur, soft shadows and clean edges from one mechanism. It is most of why the film doesn't look like a web page.
- Real scanned objects did more for the look than any lighting change.
- Too few renders per frame shows as ghosted copies on fast moves. The `FAST` list in `src/film.js` raises the count there.
- Titles mounted on the virtual camera blur when the lens moves unless they are shifted back by the same amount (`film.rig`).
- Free models can carry real brand names in their textures. Check every close-up.
- The sound was balanced from loudness and frequency measurements, not by ear.

Models, plywood and studio light: Poly Haven (CC0). Fonts: Bricolage Grotesque, Hanken Grotesk, Covered By Your Grace (open licences).
