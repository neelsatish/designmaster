// The sky: loads the pixel black hole (src/sky/blackhole.js) into canvas#sky and says where its planets are on
// the page. Without WebGL2 the page gets a CSS-drawn sky (html.no-webgl) and the planets sit at the same shares.
import { isWide, HOLE, PLANET_AT } from './sky/layout.js';

const ART = 270; // the frame's short side, in art px, before it is scaled up by a whole number

export function frameFor(vw, vh, dpr) {
  const scale = Math.max(2, Math.round((Math.min(vw, vh) * dpr) / ART));
  return { scale, w: Math.floor((vw * dpr) / scale), h: Math.floor((vh * dpr) / scale) };
}

export async function createSky(canvas, ids) {
  const dpr = devicePixelRatio || 1;
  let bh = null;
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no WebGL2');
    const f = frameFor(innerWidth, innerHeight, dpr);
    globalThis.__BH_SIZE = [f.w, f.h];
    await import('./sky/blackhole.js');
    bh = globalThis.__bh;
    if (!bh) throw new Error('sky did not start');
  } catch (e) {
    console.warn('[sky] using the CSS sky:', e.message);
    document.documentElement.classList.add('no-webgl');
  }

  /** Planet centres and radii in CSS px, in the order of `ids`. */
  function planets() {
    if (bh) {
      const [W, H] = bh.size;
      const d = devicePixelRatio || 1;
      const cw = Math.round(canvas.clientWidth * d), ch = Math.round(canvas.clientHeight * d);
      let s = Math.floor(Math.min(cw / W, ch / H));
      if (s < 1) s = Math.min(cw / W, ch / H);
      const ox = Math.floor((cw - W * s) / 2), oy = Math.floor((ch - H * s) / 2);
      return ids.map((id) => {
        const p = bh.planets.find((q) => q.id === id);
        return { x: (ox + p.x * s) / d, y: (oy + p.y * s) / d, r: (p.r * s) / d };
      });
    }
    const vw = innerWidth, vh = innerHeight, wide = isWide(vw, vh), sh = Math.min(vw, vh);
    return ids.map((id) => {
      const [fx, fy, fr] = PLANET_AT[id][wide ? 'wide' : 'tall'];
      return { x: vw * fx, y: vh * fy, r: Math.max(18, sh * fr) };
    });
  }

  /** The hole's centre in CSS px (where the CSS sky draws it too). */
  function hole() {
    const vw = innerWidth, vh = innerHeight;
    const [fx, fy, fr] = HOLE[isWide(vw, vh) ? 'wide' : 'tall'];
    return { x: vw * fx, y: vh * fy, r: Math.min(vw, vh) * fr };
  }

  // ?still: draw the sky for a moment, then hold that frame (slow software GL in tests, or a low-power look)
  const still = new URLSearchParams(location.search).has('still');
  if (bh && still) setTimeout(() => bh.app.stop(), 4000);
  const pixel = bh ? bh.size : null;
  return {
    gl: !!bh,
    pixel, // the art frame [W, H], so the overlay can use the same pixel size
    planets,
    hole,
    hover: (i) => bh?.hover(i),
    pause: () => bh?.app.stop(),
    play: () => { if (!still) bh?.app.start(); },
  };
}
