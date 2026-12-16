# Decisions

- **Deliverable:** loop — the live sky of Neel's portfolio: a black hole whose accretion disc ends in the four retro stripes, four planets (the areas of work) lit by the disc. Runs live in the site, 12 s seamless loop. Files: main.js + engine/ (bundled by the site).
- **Budget:** 120 min.
- **Frame:** 480×270 by default (16:9 desktop); the site passes W×H from the viewport at a whole-number scale (short side 240–300). Smallest thing that must read: the photon ring (2 px) and a planet (≥ 18 px across, 0.07 of the short side). Locked camera.
- **Input:** words (Neel: "black hole, pixely, very detailed, use the stripe colours on the outer edge, cool stuff"); the ESO black hole illustration = authority for the anatomy (horizon, photon ring, lensed arc over the top, disc crossing in front, Doppler-bright side); the 4-stripe wallpaper = authority for the palette (navy #2c4f7c, gold #d5ac66, orange #e46634, red #cb2336 on near-black) and the topographic contour lines. Dropped: the wallpaper's diagonal composition (used for the jump and the interior, not the sky), all branding.
- **Planes:** sky (z ≥ .97, unlit: near-black, contour lines 1 px connected, stars) · play: lensed arc (behind), horizon (pure black, darkest dark), photon ring (lightest light), front disc, planets. The disc and ring hold the lightest lights; the horizon the darkest.
- **Shapes:** horizon circle r = 0.15 short side at (0.64, 0.45) wide / (0.5, 0.36) tall; disc ellipse 1.55–3.7 × r, flattened 0.2; lensed arc over the top 1.12–2.3 × r; faint secondary ring under the hole; 4 planets (r 0.035–0.06) round the hole, one per area.
- **Forms:** disc and arc: flat emissive (their form is the light they give); horizon flat unlit; planets `formRound sphere`.
- **Materials:** disc: bands by elliptical radius, inside → out: white-hot, cream, then the four stripes red, orange, gold, navy as the outer edge; streaks along the orbit (noise in angle × radius, 2–3 ramp steps per band); Doppler: approaching (left) side one step brighter. Planets: matte mid-tone albedo, one area colour each, with a band pattern (gas giants) or cells (rock).
- **Light:** no key (space). The disc is the light: GI from its emission plus three point lights on the disc (left bright, right dim, inner hot) so each planet gets a lit side facing the hole and a deep shade side. Fill near 0.12 (space is dark, shade still a tone). Bloom on the disc and ring, halo 0.
- **Motion:** T = 12 s. Disc gas knots orbit (whole px, inner 4 turns, middle 2, outer 1 per loop), the same knots cross the lensed arc; photon-ring glints (6 turns); stars twinkle in held steps; planets fixed (they are buttons).
- **Palette:** SPACE 6 · NAVY 7 · GOLD 7 · ORANGE 7 · RED 7 · HOT 4 + planet-lit mixes; ~80 colours. Accent: the white-hot inner rim (≤ 2 % of the frame).
- **Sound:** none.
- **Anchor:** none
- **Regions to check:** horizon edge + photon ring (crisp, unbroken), the disc's stripe edge (four clean bands, not dithered mush), each planet (lit side toward the hole), sky (contours calm, not noise).
- **Out of scope:** physically exact ray tracing; any Starfield or Xbox branding.
