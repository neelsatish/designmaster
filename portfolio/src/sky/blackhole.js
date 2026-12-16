// @ts-check
// Built with the pixelcore skill and engine (github.com/xikhar/pixelcore, MIT, engine/LICENSE).
// The portfolio sky: a black hole whose disc ends in the four retro stripes, and four planets (the areas of work)
// lit by the disc. A 12 s seamless loop. Spec: DECISIONS.md.
//
// The site reads globalThis.__bh after start: { planets: [{ x, y, r }] (frame px), size: [W, H], hover(i), renderer }.
import {
  createApp, setFrame, withUrlEnv, mergeEnv, bakeScene, Z,
  rampFrom, buildPalette, registerPalette, hexToLinear,
  valueNoise, hash1, shapeFn, formFlat, formRound, paintSurface, patternOf,
  makeStyle, cycle, wave, periodicEnv,
} from './engine/pixelcore.js';
import { isWide, HOLE, PLANET_AT } from './layout.js';

const T = 12; // THE LOOP, seconds
const want = /** @type {any} */ (globalThis).__BH_SIZE;
const q = new URLSearchParams(location.search);
const W0 = want?.[0] ?? (+(q.get('w') ?? 0) || 480), H0 = want?.[1] ?? (+(q.get('h') ?? 0) || 270);
const S = setFrame(W0, H0), W = S.w, H = S.h, px = S.px, SH = Math.min(W, H);
const WIDE = isWide(W, H);

// ---- palette: the wallpaper's four stripes, a near-black space ramp, a white-hot ramp for the inner disc
const SPACE = rampFrom([0x040507, 0x0b0c10, 0x13151a, 0x1c1f26, 0x2a2e37, 0x3c414c], 6);
const NAVY = rampFrom([0x0c1626, 0x16294a, 0x2c4f7c, 0x4a72a8, 0x86a9d8], 7);
const GOLD = rampFrom([0x2e2210, 0x7a5c2c, 0xd5ac66, 0xf0d49a, 0xfff2d4], 7);
const ORANGE = rampFrom([0x2e1006, 0x8a3618, 0xe46634, 0xf6965e, 0xffcfae], 7);
const RED = rampFrom([0x24060c, 0x6a1020, 0xcb2336, 0xe9566a, 0xffb0b8], 7);
const HOT = rampFrom([0xf6ecd8, 0xfff8ea, 0xffffff], 4);
registerPalette('bh', buildPalette({ ramps: [SPACE, NAVY, GOLD, ORANGE, RED, HOT] }));

// ---- layout: everything as shares of the frame / of its shorter side
const [hx, hy, hr] = WIDE ? HOLE.wide : HOLE.tall;
const C = { x: Math.round(W * hx), y: Math.round(H * hy) };
const RH = Math.round(SH * hr); // horizon radius
const TILT = 0.2; // disc flattening (seen from a little above)
const DISC = { in: 1.55, out: 3.7 }; // in horizon radii
const ARC = { in: 1.12, out: 2.25 };
// The four stripes, inside -> out (the outer edge is navy, as on the wallpaper read from the edge in)
const BANDS = [
  { to: 0.18, ramp: HOT, body: 2, emis: 170 },
  { to: 0.34, ramp: GOLD, body: 5, emis: 140 },
  { to: 0.5, ramp: RED, body: 3, emis: 115 },
  { to: 0.66, ramp: ORANGE, body: 3, emis: 115 },
  { to: 0.82, ramp: GOLD, body: 3, emis: 105 },
  { to: 1.0, ramp: NAVY, body: 3, emis: 80 },
];
const bandAt = (/** @type {number} */ t) => BANDS.find((b) => t <= b.to) ?? BANDS[BANDS.length - 1];

// Planets: one per area, in frame shares (wide / tall), radius as a share of the short side
const PLANETS = [
  { id: 'interfaces', ramp: NAVY, ...PLANET_AT.interfaces, pattern: 'bands' },
  { id: 'brands', ramp: GOLD, ...PLANET_AT.brands, pattern: 'bands' },
  { id: 'motion', ramp: ORANGE, ...PLANET_AT.motion, pattern: 'cells' },
  { id: 'games', ramp: RED, ...PLANET_AT.games, pattern: 'cells' },
].map((p) => {
  const [fx, fy, fr] = WIDE ? p.wide : p.tall;
  return { ...p, x: Math.round(W * fx), y: Math.round(H * fy), r: Math.max(9, Math.round(SH * fr)) };
});

// elliptical radius of a px in horizon radii, for the flat disc and for the lensed arc
const discR = (/** @type {number} */ x, /** @type {number} */ y) => Math.hypot((x - C.x) / RH, (y - C.y) / (RH * TILT));
const arcR = (/** @type {number} */ x, /** @type {number} */ y) => Math.hypot((x - C.x) / (RH * 1.02), (y - C.y) / (RH * 0.9));

/** The gas at a disc point: band, its ramp step and glow. a = angle, t = 0..1 across the disc. */
function gas(/** @type {number} */ a, /** @type {number} */ t, /** @type {number} */ seed) {
  const b = bandAt(t);
  // streaks run along the orbit: noise stretched in angle, short across
  const s = valueNoise(a * 9, t * 26, seed) * 0.65 + valueNoise(a * 23, t * 60, seed + 7) * 0.35;
  const doppler = -Math.cos(a); // the left side comes toward us: brighter
  let step = b.body + Math.round((s - 0.5) * 3 + doppler * 1.1);
  step = Math.max(1, Math.min(b.ramp.length - 1, step));
  const emis = Math.max(30, Math.min(220, Math.round(b.emis * (0.8 + s * 0.4 + doppler * 0.18))));
  return { color: b.ramp[step], emis, gap: s < 0.18 && t > 0.45 };
}

const UNLIT = { unlit: true };
// the jet: a direction (up-right, steep), a length and a width at the base
const JET = { dx: 0.42, dy: 0.91, len: Math.round(SH * 0.42), w: Math.max(2, Math.round(SH * 0.012)) };

function bake(/** @type {number} */ seed) {
  return bakeScene({
    seed, view: [W, H], size: [W, H],
    layers: [
      { name: 'sky', z: 0.99, parallax: 1 },
      { name: 'play', z: 0.42, parallax: 1 },
    ],
    stages: [
      {
        // SKY: near-black, topographic contour lines (1 px, connected), stars. Unlit: z ≥ .97.
        name: 'sky', paint(ctx) {
          const P = ctx.layers.sky;
          P.brush({ z: 0.99, occ: 0, emis: 0 });
          P.rect(0, 0, W, H, SPACE[1]);
          const f = (/** @type {number} */ x, /** @type {number} */ y) => valueNoise(x / (SH * 0.42), y / (SH * 0.42), seed + 3) * 0.75 + valueNoise(x / (SH * 0.14), y / (SH * 0.14), seed + 9) * 0.25;
          const LV = 9;
          for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
            const a = Math.floor(f(x, y) * LV), b = Math.floor(f(x + 1, y) * LV), c = Math.floor(f(x, y + 1) * LV);
            if (a !== b || a !== c) P.put(x, y, a % 3 === 0 ? SPACE[3] : SPACE[2]);
          }
          // stars: lone px are allowed for stars; a few 2 px ones
          const n = Math.round((W * H) / 900);
          for (let i = 0; i < n; i++) {
            const x = Math.floor(hash1(i, seed) * W), y = Math.floor(hash1(i + 999, seed) * H);
            if (discR(x, y) < DISC.out * 1.1 && Math.abs(y - C.y) < RH * 2.6) continue;
            const big = hash1(i + 77, seed) > 0.9, col = hash1(i + 5, seed) > 0.5 ? HOT[0] : NAVY[5];
            P.put(x, y, col); ctx.keep?.(x, y);
            if (big) { P.put(x + 1, y, col); P.put(x, y + 1, SPACE[4]); P.put(x - 1, y, SPACE[4]); }
          }
        },
      },
      {
        name: 'hole', paint(ctx) {
          const P = ctx.layers.play;
          const box = [Math.round(C.x - RH * DISC.out - 2), Math.round(C.y - RH * ARC.out - 2), Math.round(RH * DISC.out * 2 + 4), Math.round(RH * ARC.out * 2 + 4)];
          // 1. the back of the disc, flat, behind everything (mostly hidden by the arc)
          for (let y = box[1]; y < C.y; y++) for (let x = box[0]; x < box[0] + box[2]; x++) {
            const r = discR(x, y); if (r < DISC.in || r > DISC.out) continue;
            const t = (r - DISC.in) / (DISC.out - DISC.in), g = gas(Math.atan2((y - C.y) / TILT, x - C.x), t, seed);
            if (g.gap) continue;
            P.brush({ z: 0.52, occ: 0, emis: Math.round(g.emis * 0.7), mat: UNLIT }); P.put(x, y, g.color);
          }
          // 2. the lensed arc: the far side of the disc bent up over the top of the hole
          for (let y = box[1]; y < C.y; y++) for (let x = box[0]; x < box[0] + box[2]; x++) {
            const r = arcR(x, y); if (r < ARC.in || r > ARC.out) continue;
            const t = (r - ARC.in) / (ARC.out - ARC.in), a = Math.atan2(y - C.y, x - C.x);
            const g = gas(a * 0.8 + 3.1, t, seed + 40);
            if (g.gap) continue;
            // the arc thins toward its ends, where it meets the flat disc
            // the arc thins toward its ends: its outer bands stop first, so it tapers into the flat disc
            const up = (C.y - y) / (RH * ARC.out);
            if (t > 0.35 + up * 2.2) continue;
            P.brush({ z: 0.48, occ: 0, emis: g.emis, mat: UNLIT }); P.put(x, y, g.color);
          }
          // 3. the secondary image: a thin faint ring under the hole
          for (let y = Math.round(C.y + RH * 0.3); y < C.y + RH * 1.5; y++) for (let x = box[0]; x < box[0] + box[2]; x++) {
            const r = Math.hypot((x - C.x) / (RH * 1.08), (y - C.y) / (RH * 1.08));
            if (r < 1.03 || r > 1.12) continue;
            P.brush({ z: 0.47, occ: 0, emis: 90, mat: UNLIT }); P.put(x, y, GOLD[4]);
          }
          // 3b. the relativistic jets: thin, from the poles, up-right strong, down-left faint (mostly behind the disc)
          for (const [dir, k, lenK] of [[1, 1, 1], [-1, 0.35, 0.55]]) {
            for (let i = 0, L = Math.round(JET.len * lenK); i < L; i++) {
              const f = i / L, w = Math.max(1, Math.round(JET.w * (1 - f * 0.7)));
              const x0 = Math.round(C.x + dir * JET.dx * (RH * 0.9 + i)), y0 = Math.round(C.y - dir * JET.dy * (RH * 0.9 + i));
              if (f > 0.85 && hash1(i, seed + 3) > (1 - f) * 6) continue;
              for (let j = 0; j < w; j++) {
                const core = j === (w >> 1);
                P.brush({ z: dir > 0 ? 0.46 : 0.5, occ: 0, emis: Math.round((core ? 170 : 90) * k * (1 - f * 0.6)), mat: UNLIT });
                P.put(x0 + j - (w >> 1), y0, core ? HOT[1] : (f < 0.3 ? GOLD[4] : ORANGE[4]));
              }
            }
          }
          // 4. the horizon: pure black, unlit, the darkest dark
          P.brush({ z: 0.45, occ: 0, emis: 0, mat: UNLIT });
          for (let y = C.y - RH - 1; y <= C.y + RH + 1; y++) for (let x = C.x - RH - 1; x <= C.x + RH + 1; x++)
            if (Math.hypot(x - C.x + 0.5, y - C.y + 0.5) <= RH) P.put(x, y, 0x000000);
          // 5. the photon ring: 2 px, the lightest light
          for (let y = C.y - RH - 4; y <= C.y + RH + 4; y++) for (let x = C.x - RH - 4; x <= C.x + RH + 4; x++) {
            const d = Math.hypot(x - C.x + 0.5, y - C.y + 0.5);
            if (d > RH && d <= RH + 2) { P.brush({ z: 0.44, occ: 0, emis: 200, mat: UNLIT }); P.put(x, y, d <= RH + 1 ? HOT[3] : GOLD[5]); }
          }
          // 6. the front of the disc, crossing in front of the hole
          for (let y = C.y; y < C.y + RH * DISC.out * TILT + 2; y++) for (let x = box[0]; x < box[0] + box[2]; x++) {
            const r = discR(x, y); if (r < DISC.in * 0.92 || r > DISC.out) continue;
            const t = Math.max(0, (r - DISC.in) / (DISC.out - DISC.in)), g = gas(Math.atan2((y - C.y) / TILT, x - C.x), t, seed + 80);
            if (g.gap) continue;
            P.brush({ z: 0.4, occ: 0, emis: g.emis, mat: UNLIT }); P.put(x, y, g.color);
          }
        },
      },
      {
        // PLANETS: round forms, matte mid-tone albedo; the disc's light does the shading
        name: 'planets', paint(ctx) {
          const P = ctx.layers.play;
          PLANETS.forEach((p, i) => {
            const shape = shapeFn(p.x - p.r, p.y - p.r, p.r * 2 + 1, p.r * 2 + 1, (x, y) => (Math.hypot(x - p.x, y - p.y) <= p.r ? 1 : 0));
            const toHole = [C.x - p.x, C.y - p.y], len = Math.hypot(toHole[0], toHole[1]) || 1;
            const pattern = p.pattern === 'bands'
              ? patternOf('streaks', { cell: [px(30), Math.max(2, Math.round(p.r * 0.28))], seed: seed + i })
              : patternOf('cells', { cell: Math.max(3, Math.round(p.r * 0.4)), seed: seed + i });
            paintSurface(P, shape, formRound({ of: 'sphere', box: [p.x - p.r, p.y - p.r, p.r * 2, p.r * 2], light: [toHole[0] / len, toHole[1] / len], bands: 5, tilt: [0.9, 0.4, -0.2, -0.7, -1] }),
              { ramp: p.ramp, body: 3, pattern, occ: 0, seed: seed + i, light: { unlit: true } }, { z: Z.PROP, shade: { light: [toHole[0] / len, toHole[1] / len], steps: 2 } });
          });
        },
      },
    ],
  });
}

// ---- light: no key; the disc is the light (its emission feeds the GI) plus three point lights on it
const ENV = withUrlEnv(periodicEnv(mergeEnv({
  palette: 'bh',
  sky: { top: [0.004, 0.005, 0.008], bottom: [0.01, 0.011, 0.016] },
  ambient: { near: [0.012, 0.013, 0.02], far: [0.02, 0.02, 0.03] },
  sun: { color: [1, 0.85, 0.6], intensity: 0.0 },
  gi: { sky: [0.0, 0.0, 0.0], emissiveGain: 1.2 },
  bloom: { threshold: 0.82, intensity: 1.15, radius: S.len(9), halo: 0, quant: 0.05, glow: { gain: 1.1, radius: S.len(6), window: S.len(8) } },
  lights: { dither: 0.02 },
  grade: { dither: 0.03, ditherFar: 0 },
  litClamp: 0.8, emissiveGain: 0.55,
}), T));

const DISC_LIGHTS = [
  { x: C.x - RH * 2.2, y: C.y, color: hexToLinear(0xfff1dc), intensity: 1.3, radius: SH * 0.95 },
  { x: C.x + RH * 2.2, y: C.y, color: hexToLinear(0xffe2c8), intensity: 0.7, radius: SH * 0.85 },
  { x: C.x, y: C.y - RH * 1.7, color: hexToLinear(0xfff6ea), intensity: 0.8, radius: SH * 0.75 },
];

// ---- motion: gas knots on orbits (whole px), photon-ring glints, twinkles. Pure functions of t (seamless).
const KNOTS = Array.from({ length: 150 }, (_, i) => {
  const t = hash1(i, 11);
  const turns = t < 0.3 ? 4 : t < 0.62 ? 2 : 1; // inner gas turns faster: whole turns per loop
  const b = bandAt(t);
  return { t, turns, phase: hash1(i + 300, 11), len: 2 + Math.floor(hash1(i + 600, 11) * 3), color: b.ramp[Math.min(b.ramp.length - 1, b.body + 2)], emis: Math.min(230, b.emis + 50) };
});
const S_FRONT = { z: 0.395, occ: 0, emis: 200, emisGI: 0, mat: UNLIT };
const S_ARC = { z: 0.475, occ: 0, emis: 180, emisGI: 0, mat: UNLIT };
const S_RING = makeStyle({ z: 0.435, occ: 0, emis: 255, emisGI: 0 });
const S_HOVER = makeStyle({ z: Z.PROP - 0.02, occ: 0, emis: 140, emisGI: 0 });
const S_STAR = makeStyle({ z: 0.96, occ: 0, emis: 40, emisGI: 0, mat: UNLIT });
const TWINKLE = Array.from({ length: 14 }, (_, i) => ({ x: Math.floor(hash1(i, 21) * W), y: Math.floor(hash1(i + 50, 21) * H), n: 1 + (i % 3), ph: hash1(i + 90, 21) }))
  .filter((s) => !(discR(s.x, s.y) < DISC.out * 1.1 && Math.abs(s.y - C.y) < RH * 2.6));

let hover = -1, hoverK = 0;

/** @param {any} app */
const scene = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    app.renderer.setEnvironment(ENV);
    app.renderer.preloadPalette('bh');
    app.setLayers(bake(app.seed));
  },
  time() {},
  /** @param {any} r */
  render(r) {
    const t = r.time, b = r.batch;
    // gas knots: the front half on the flat disc, the back half on the lensed arc
    const PART = 'krt';
    if (PART.includes('k')) for (const k of KNOTS) {
      const a = (k.phase + cycle(t, T, k.turns)) * Math.PI * 2;
      const rr = DISC.in + k.t * (DISC.out - DISC.in);
      const front = Math.sin(a) > 0;
      if (front) {
        const x = Math.round(C.x + Math.cos(a) * rr * RH), y = Math.round(C.y + Math.sin(a) * rr * RH * TILT);
        S_FRONT.emis = k.emis; b.style(S_FRONT); b.rect(x, y, k.len, 1, k.color);
      } else {
        const ra = ARC.in + k.t * (ARC.out - ARC.in);
        const x = Math.round(C.x + Math.cos(a) * ra * RH * 1.02), y = Math.round(C.y + Math.sin(a) * ra * RH * 0.9);
        if (y > C.y + RH * 0.1) continue;
        S_ARC.emis = k.emis; b.style(S_ARC); b.rect(x, y, Math.max(2, k.len - 1), 1, k.color);
      }
    }
    // jet knots: bright 2 px blobs running out along the jet, 3 per loop each
    b.style(S_RING);
    if (PART.includes('k')) for (let i = 0; i < 4; i++) {
      const f = cycle(t + (i / 4) * (T / 3), T, 3), d = RH * 0.9 + f * JET.len;
      if (f < 0.9) b.rect(Math.round(C.x + JET.dx * d) - 1, Math.round(C.y - JET.dy * d), 2, 2, HOT[2]);
    }
    // photon-ring glints: three bright 2 px marks running round the ring, 6 turns per loop
    b.style(S_RING);
    if (PART.includes('r')) for (let i = 0; i < 3; i++) {
      const a = (i / 3 + cycle(t, T, 6)) * Math.PI * 2;
      b.rect(Math.round(C.x + Math.cos(a) * (RH + 1.5)) - 1, Math.round(C.y + Math.sin(a) * (RH + 1.5)), 2, 1, 0xffffff);
    }
    // twinkles in held steps
    b.style(S_STAR);
    if (PART.includes('t')) for (const s of TWINKLE) if (cycle(t + s.ph * T, T, s.n * 2) < 0.18) { b.rect(s.x - 1, s.y, 3, 1, HOT[1]); b.rect(s.x, s.y - 1, 1, 3, HOT[1]); }
    // hover: a 1 px orbit ring round the planet, in its area colour
    hoverK += ((hover >= 0 ? 1 : 0) - hoverK) * 0.25;
    if (hover >= 0 && hoverK > 0.2) {
      const p = PLANETS[hover], rr = p.r + 3 + Math.round(2 * (1 - hoverK));
      b.style(S_HOVER);
      const n = Math.round(rr * 6.3);
      for (let i = 0; i < n; i += 2) {
        const a = (i / n) * Math.PI * 2 + t * 0.6;
        b.rect(Math.round(p.x + Math.cos(a) * rr), Math.round(p.y + Math.sin(a) * rr * 0.5), 1, 1, p.ramp[5]);
      }
    }
    // the disc's light, with a slow breath (whole cycles per loop)
    const br = 1 + 0.06 * wave(t, T, 2);
    for (const l of DISC_LIGHTS) r.addLight({ x: l.x, y: l.y, color: l.color, intensity: l.intensity * br, radius: l.radius, kind: 'point' });
  },
  inspect: () => ({ loop: T, planets: PLANETS.length }),
  boxes: () => PLANETS.map((p) => ({ name: p.id, x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 })),
});

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('view') || document.getElementById('sky'));
const app = await createApp({ canvas, width: W, height: H,
  seed: 7, rendererOptions: { letterbox: [0.043, 0.047, 0.063] }, scenes: { main: scene }, initial: 'main',
  // inside the site: the page owns the keyboard and the pointer (buttons sit over the planets)
  input: { source: null, keys: {} }, pointer: false, pageContract: !!q.get('px') });
/** @type {any} */ (globalThis).__bh = {
  size: [W, H], hole: { x: C.x, y: C.y, r: RH },
  planets: PLANETS.map((p) => ({ id: p.id, x: p.x, y: p.y, r: p.r })),
  hover: (/** @type {number} */ i) => { hover = i; },
  get layout() { return app.renderer?.layout; },
  app,
};
app.start();
