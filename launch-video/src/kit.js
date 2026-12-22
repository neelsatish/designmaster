// Reusable parts: easing, springs, canvas textures, tags, strings, screen-space titles.
import * as THREE from 'three';
import opsz from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2';
import hank from '@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2';
import hand from '@fontsource/covered-by-your-grace/files/covered-by-your-grace-latin-400-normal.woff2';
import { W, H } from './engine.js';

export const C = { blush: '#FFBFC6', blushDeep: '#F79AA6', spruce: '#0C4538', ink: '#0B2A22', tang: '#FF5A1F', butter: '#FFCB3D', mint: '#CFEBDD', paper: '#F4F8F4', white: '#FFFFFF' };
export async function fonts() {
  for (const [n, u, w] of [['Head', opsz, '200 800'], ['UI', hank, '100 900'], ['Hand', hand, '400']]) { const f = new FontFace(n, `url(${u})`, { weight: w }); await f.load(); document.fonts.add(f); }
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const prog = (t, a, d) => clamp((t - a) / d);
export const E = { out: x => 1 - Math.pow(1 - x, 4), in: x => x * x * x, io: x => x < .5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2, expo: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x),
  back: x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2) };
export const swing = (t, t0, A, w = 5.2, k = 1.3) => t < t0 ? A : A * Math.exp(-k * (t - t0)) * Math.cos(w * (t - t0));
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Canvas texture that redraws only when its key changes.
export function sheet(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; let last;
  tex.paint = (...a) => { const k = JSON.stringify(a); if (k === last) return tex; last = k; x.clearRect(0, 0, w, h); x.save(); draw(x, ...a); x.restore(); tex.needsUpdate = true; return tex; };
  return tex;
}
export const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };

// Tag: hole centre is the origin, so it swings from its string. 1 unit wide, body from y=+.16 to y=-1.12.
export const TW = 800, TH = 1024;
const outline = () => { const s = new THREE.Shape(), T = .16, B = -1.12, X = .5, c = .2, r = .06; s.moveTo(-X + c, T); s.lineTo(X - c, T); s.lineTo(X, T - c); s.lineTo(X, B + r); s.quadraticCurveTo(X, B, X - r, B); s.lineTo(-X + r, B); s.quadraticCurveTo(-X, B, -X, B + r); s.lineTo(-X, T - c); s.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, .052, 0, Math.PI * 2, true); s.holes.push(h); return s; };
let geo;
export function tag(front, back, color) {
  if (!geo) { const D = .018, core = new THREE.ExtrudeGeometry(outline(), { depth: D * 2, bevelEnabled: false, curveSegments: 24 }); core.translate(0, 0, -D);
    const face = new THREE.ShapeGeometry(outline(), 24), p = face.attributes.position, uv = face.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + .5, (p.getY(i) + 1.12) / 1.28);
    const ring = new THREE.TorusGeometry(.075, .022, 10, 40); ring.scale(1, 1, .5); geo = { core, face, ring, D }; }
  const g = new THREE.Group(), std = o => new THREE.MeshStandardMaterial({ roughness: .62, ...o });
  const f = new THREE.Mesh(geo.face, std({ map: front })), b = new THREE.Mesh(geo.face, std({ map: back || front })), c = new THREE.Mesh(geo.core, std({ color }));
  f.position.z = geo.D + .002; b.position.z = -geo.D - .002; b.rotation.y = Math.PI;
  const r = new THREE.Mesh(geo.ring, std({ color: C.ink, roughness: .35, metalness: .2 })); r.position.z = geo.D;
  const r2 = r.clone(); r2.position.z = -geo.D; g.add(f, b, c, r, r2); for (const m of g.children) m.castShadow = m.receiveShadow = true;
  g.f = f; g.b = b; return g;
}
export function string(color = '#F6EFE2', rad = .013) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color, roughness: .9 })); m.castShadow = true;
  m.set = (...pts) => { m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone ? p : new THREE.Vector3(...p))), 24, rad, 6); }; return m;
}

// Screen-space titles living in the 3D scene at the focus distance, so real objects can pass in front.
// Each word rises behind its own mask. Coordinates are 1920x1080 pixels, y down, baseline-ish top left.
export class Titles {
  constructor(cam, rig) { this.cam = cam; this.items = []; this.g = new THREE.Group(); (rig || cam).add(this.g); }
  add(text, { x, y, size, color, t0, t1, step = .09, weight = 700, font = 'Head', align = 'left', track = -.03, dur = .5, depth = 1, chars = false }) {
    const m = document.createElement('canvas').getContext('2d'); m.font = `${weight} ${size}px ${font}`; m.letterSpacing = track * size + 'px';
    const words = chars ? [...text] : text.split(' '), sp0 = m.measureText(' ').width * .92 + size * .02, sp = chars ? 0 : sp0, ws = words.map((w, i) => chars ? m.measureText(text.slice(0, i + 1)).width - m.measureText(text.slice(0, i)).width : m.measureText(w).width), tot = ws.reduce((a, b) => a + b + sp, -sp);
    let cx = align === 'center' ? x - tot / 2 : x;
    const x0 = cx; // letter by letter, kerning belongs before the letter, not after it
    words.forEach((w, i) => { if (chars) { ws[i] = m.measureText(w).width; cx = x0 + m.measureText(text.slice(0, i + 1)).width - ws[i]; } const pw = Math.ceil(ws[i] + size * .2), ph = Math.ceil(size * 1.3), K = 1.5;
      const tex = sheet(Math.ceil(pw * K), Math.ceil(ph * K), (q, o) => { q.scale(K, K); q.font = `${weight} ${size}px ${font}`; q.letterSpacing = track * size + 'px'; q.fillStyle = '#fff'; q.textBaseline = 'alphabetic'; q.fillText(w, size * .1, size * .98 + o * size * 1.35); });
      tex.paint(0);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color, map: tex, transparent: true, depthWrite: false })); mesh.renderOrder = 5; this.g.add(mesh);
      this.items.push({ mesh, tex, x: cx - size * .1 + pw / 2, y: y + ph / 2, pw, ph, a: t0 + i * step, t1, dur, depth }); cx += ws[i] + sp; });
  }
  update(t, focus) {
    for (const o of this.items) { const on = t >= o.a && t < o.t1 + .25; o.mesh.visible = on; if (!on) continue;
      const inn = 1 - E.expo(prog(t, o.a, o.dur)), out = E.in(prog(t, o.t1, .25)); o.tex.paint(+(inn - out).toFixed(3));
      const d = focus * o.depth, s = 2 * d * Math.tan(this.cam.fov * Math.PI / 360) / H; o.mesh.position.set((o.x - W / 2) * s, (H / 2 - o.y) * s, -d); o.mesh.scale.set(o.pw * s, o.ph * s, 1); }
  }
}
