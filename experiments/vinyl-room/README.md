# The listening room

A room with a wall of records. Pick a sleeve and it flies to the deck, the record slides out, the needle drops, and the lamps take the colours of the cover. Made 2026-12-24, when Neel asked for a room full of vinyls to play his own tracks. It follows on from the Room in `../bolder-ui`.

Plain page, no build step. Serve this folder and open `index.html`.

## Add a track

Put the song in `tracks/` (MP3 or WAV) and a square picture in `covers/`, then add a line to `records.json`:

    {"title":"Song name","cover":"covers/song.jpg","audio":"tracks/song.mp3","note":"A few words"}

- No `cover`: it gets a white sleeve with the title in marker pen.
- `"loop":true` repeats the song. Without it the arm lifts at the end.
- Ten sleeves fit on the wall. With more, a "More records" button appears.
- Nothing has to be rendered again. The sleeves in the renders are blank white cards, and the page prints the cover on them.

To try a song without touching files, drop it on the page. It stays until the page is reloaded.

The eight records there now are stand-ins. `tools/tracks.py` wrote the music as code. The covers are photographs of 3D objects, taken by `tools/covers.py`.

## How it works

- `tools/room.py` builds the room in Blender and renders it from two places, the room and the deck, once for each of six lights: sun, window sky, table lamp, ceiling lamp, shelf lights, amplifier. Every light is white. The page tints them and adds them up.
- The arm, the sleeves and the flying record are live 3D drawn over the picture with the same camera. They are lit by a small panorama rendered for each light, so they change with the room.
- `deck-core.js` is the motor. It reads the song at whatever speed the platter turns, which gives the spin-up, the stop, 33 and 45, pitch and scratching.

## Render it again

With a work folder `W`: `fetch.py W`, `spines.py W`, then `blender -b --factory-startup -P room.py -- W room 2560 200 sun,sky,lamp,pend,wash,amp out`. Do the same for `deck`, adding `sun_mat,sky_mat,...`, and for `env` at width 256. Run `room` and `deck` once more with `none geo` for the camera and arm data, then `pack.py W ..`. An RTX 5050 takes 30 to 50 seconds a light.

Models and textures: Poly Haven, CC0. Fonts on the sleeves: Google Fonts, OFL.
