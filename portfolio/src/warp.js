// The pixel overlay over the sky (canvas#warp): the hyperspeed streaks, the diagonal four-stripe wipe and the
// backdrop inside an area (contour lines + the wallpaper's stripe band). Drawn on the CPU into an art-px buffer,
// scaled up by a whole number (image-rendering: pixelated), so it shares the black hole's pixel size.
// Draws only while something moves: inside an area it redraws when the deck moves (parallax), else it is idle.
import { frameFor } from './sky.js';

// The four stripes (wallpaper order, top to bottom) and a light edge for each
const STRIPES = [0x2c4f7c, 0xd5ac66, 0xe46634, 0xcb2336];
const LIGHT = [0x86a9d8, 0xf0d49a, 0xf6965e, 0xe9566a];
const DARK = [0x16294a, 0x7a5c2c, 0x8a3618, 0x6a1020];
const BG = 0x0b0c10, LINE = 0x181a20, LINE2 = 0x23262e, STAR = 0x3c414c; // BG = the sky's space colour
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const WIPE_B = 0.07; // width of one wipe band, as a share of the diagonal

const abgr = (rgb) => (0xff000000 | ((rgb & 0xff) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 0xff)) >>> 0;
const C = { bg: abgr(BG), line: abgr(LINE), line2: abgr(LINE2), star: abgr(STAR),
  s: STRIPES.map(abgr), l: LIGHT.map(abgr), d: DARK.map(abgr) };

// value noise for the contour lines
const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export function createWarp(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, img = null, px = null, back = null, BW = 0, PAD = 0, area = -1;
  const st = { mode: 'off', speed: 0, dark: 0, wipe: 0, shift: 0, cx: 0, cy: 0, dir: 1 };
  let parts = [];

  function resize() {
    const dpr = devicePixelRatio || 1;
    const f = frameFor(innerWidth, innerHeight, dpr);
    // cover the screen: round the frame up, and centre it
    W = Math.ceil((innerWidth * dpr) / f.scale); H = Math.ceil((innerHeight * dpr) / f.scale);
    canvas.width = W; canvas.height = H;
    canvas.style.width = `${(W * f.scale) / dpr}px`;
    canvas.style.height = `${(H * f.scale) / dpr}px`;
    img = ctx.createImageData(W, H);
    px = new Uint32Array(img.data.buffer);
    const R = Math.hypot(W, H) * 0.6;
    parts = Array.from({ length: 220 }, (_, i) => ({ a: hash(i, 1, 9) * Math.PI * 2, d: hash(i, 2, 9) * R, v: 0.4 + hash(i, 3, 9) * 0.9, k: i % 4 }));
    if (area >= 0) bake(area);
    draw();
  }

  /** The backdrop for an area, PAD px wider than the frame for the parallax. */
  function bake(i) {
    area = i;
    PAD = Math.round(W * 0.18);
    BW = W + PAD;
    back = new Uint32Array(BW * H);
    const SH = Math.min(W, H), sc = 1 / (SH * 0.22), lv = 9;
    const level = (x, y) => Math.floor((noise(x * sc, y * sc, 3 + i) * 0.7 + noise(x * sc * 2.3, y * sc * 2.3, 11 + i) * 0.3) * lv);
    // the stripe band cuts across the bottom-left corner at 45 degrees (clear of the cards, the nav and the title);
    // the area's own stripe is wider
    const sw = Math.max(3, Math.round(SH * 0.04));
    const widths = STRIPES.map((_, k) => (k === i ? Math.round(sw * 1.7) : sw));
    const total = widths.reduce((a, b) => a + b, 0);
    const A = Math.round(SH * (W > H ? 0.55 : 0.36)); // smaller on phones, where the nav sits nearer the corner
    const top = (x) => H - A + x; // y of the band's top edge at x
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < BW; x++) {
        const L = level(x, y);
        const edge = L !== level(x + 1, y) || L !== level(x, y + 1);
        const o = y - top(x);
        let c;
        if (o >= 0 && o < total) {
          let k = 0, acc = widths[0];
          while (o >= acc && k < 3) acc += widths[++k];
          const first = o - (acc - widths[k]) < 1;
          c = edge ? C.d[k] : first ? C.l[k] : C.s[k];
        } else {
          c = edge ? (L % 3 === 0 ? C.line2 : C.line) : C.bg;
          if (!edge && hash(x, y, 77) > 0.9985) c = C.star;
        }
        back[y * BW + x] = c;
      }
    }
  }

  function step(dt) {
    const R = Math.hypot(W, H) * 0.6;
    for (const p of parts) {
      const v = st.speed * (90 + p.d * 2.2) * p.v * dt;
      p.d += v * st.dir;
      if (p.d > R) p.d = hash(p.k, p.d | 0, 5) * R * 0.08;
      if (p.d < 2) p.d = R * (0.7 + hash(p.k, p.a * 100 | 0, 6) * 0.3);
    }
  }

  function draw() {
    if (!px) return;
    if (st.mode === 'off') { canvas.hidden = true; return; }
    canvas.hidden = false;
    const D = W + H * 0.6, L = st.wipe * (1 + 4 * WIPE_B), shift = Math.round(st.shift * PAD);
    const enter = st.mode === 'in';
    for (let y = 0; y < H; y++) {
      const brow = y * BW + shift, row = y * W, by = (y & 3) * 4;
      for (let x = 0; x < W; x++) {
        // diagonal position across the screen, 0..1; the exit wipe runs the other way
        let u = (x + (H - y) * 0.6) / D;
        if (!enter) u = 1 - u;
        const b = (L - u) / WIPE_B; // >= 4: behind the bands, 0..4: in band floor(b), < 0: ahead
        let showBack;
        if (b >= 4) showBack = enter;
        else if (b >= 0) { px[row + x] = C.s[enter ? 3 - (b | 0) : (b | 0)]; continue; }
        else showBack = !enter;
        if (showBack && back) px[row + x] = back[brow + x];
        else px[row + x] = st.dark > BAYER[by + (x & 3)] ? C.bg : 0;
      }
    }
    if (st.speed > 0.01) streaks(L);
    ctx.putImageData(img, 0, 0);
  }

  // straight streaks out of (or into) the planet, in the four stripe colours, with a light head
  function streaks(L) {
    const D = W + H * 0.6, enter = st.mode === 'in';
    const free = (x, y) => {
      let u = (x + (H - y) * 0.6) / D;
      if (!enter) u = 1 - u;
      return enter ? u > L : u < L - 4 * WIPE_B;
    };
    for (const p of parts) {
      const len = Math.min(p.d * 0.9, st.speed * (4 + p.d * 0.35) * p.v);
      if (len < 1) continue;
      const ca = Math.cos(p.a), sa = Math.sin(p.a);
      const n = Math.ceil(len);
      for (let s = 0; s <= n; s++) {
        const d = p.d - s * st.dir;
        const x = Math.round(st.cx + ca * d), y = Math.round(st.cy + sa * d);
        if (x < 0 || y < 0 || x >= W || y >= H || !free(x, y)) continue;
        px[y * W + x] = s === 0 ? C.l[p.k] : C.s[p.k];
      }
    }
  }

  let raf = 0, last = 0;
  const loop = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  };

  return {
    st,
    resize,
    bake,
    /** set the streak origin from a point in CSS px */
    from(x, y) {
      const r = canvas.getBoundingClientRect();
      st.cx = Math.round(((x - r.left) / r.width) * W);
      st.cy = Math.round(((y - r.top) / r.height) * H);
    },
    run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } },
    halt() { cancelAnimationFrame(raf); raf = 0; draw(); },
    draw,
  };
}
