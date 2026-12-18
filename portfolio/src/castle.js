// The castle (three.js, drawn like a PS1 game: see psx.js). "Yeah" on the laptop warps you here.
// - Scrolling walks you through it on rails. First comes a long Nordic great hall: timber pillars and roof trusses,
//   balconies hung with swags, banners in the four stripe colours, a fire pit in the middle, feast tables either side,
//   iron chandeliers and a dais with a throne before red curtains. Then you turn through an arch into a long corridor lit by
//   lanterns, with a door for each piece, that runs on into the dark.
// - A door opens when you pick it (main.js lays a real button over each one): the camera steps up, the door swings, and
//   the piece's page grows out of the doorway. Closing it steps you back to where you stood.
// - Four secrets hide in it (a chest, a knight, a rat, something in the dark). Clicking one says something.
// Props: Poly Haven (CC0) models and textures, cut down to PS1 size (portfolio/tools/castle-props.md); the rest is built here.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fitPixels } from './psx.js';
import { psxMat, crunch } from './psx3.js';

const SNAP = /[?&]snap\b/.test(location.search);
const AREA_HEX = { interfaces: 0x2c4c7c, brands: 0xd4ac64, motion: 0xe46434, games: 0xcc2434 };
const AREA_CSS = { interfaces: '#2c4c7c', brands: '#d4ac64', motion: '#e46434', games: '#cc2434' };
const STRIPES = ['#2c4c7c', '#cc2434', '#d4ac64', '#e46434'];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// The plan (m). The hall's own frame: x across (-8 .. 8), z along (-15 at the great door .. 15 behind the throne).
// The hall sits 2 m north (HZ) so that its west arch (at hall z -2) opens onto the corridor at world z 0. The corridor
// leaves through that arch and runs west (-x) into the dark.
const HW = 8, HL = 15, HZ = 2, WALL = 8, RIDGE = 11.5, BAL = 3.6, PX = 5;
const PILLAR_Z = [-12, -8, -4, 0, 4, 8, 12];
const ARCH_Z = -2, AW = 1.25;
const PIT_Z = 1.5;
const COR_W = 1.7, COR_H = 3.4, COR_X0 = -HW, DOOR0 = COR_X0 - 4, DOOR_GAP = 4.6, COR_LEN = 58;
const EYE = 1.65;

// ---- small painted textures (canvas, nearest filtering) ----
const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function pixTex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
function hardText(x, text, cx, cy, size, color, weight = 800, family = '"Archivo Variable", Arial, sans-serif') {
  const [c, y] = canvas2d(x.canvas.width, x.canvas.height);
  y.fillStyle = color; y.textAlign = 'center'; y.textBaseline = 'middle'; y.font = `${weight} ${size}px ${family}`;
  y.fillText(text, cx, cy);
  const d = y.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0;
  y.putImageData(d, 0, 0); x.drawImage(c, 0, 0);
}
const hardAlpha = (x) => { const d = x.getImageData(0, 0, x.canvas.width, x.canvas.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 100 ? 255 : 0; x.putImageData(d, 0, 0); };
const diamond = (x, cx, cy, r, col) => { x.fillStyle = col; for (let k = -r; k <= r; k++) x.fillRect(cx - (r - Math.abs(k)), cy + k, 2 * (r - Math.abs(k)) + 1, 1); };
const wear = (x, w, h, n, a = 0.12) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(0,0,0,${a})`; x.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 1); } };
// the runner: deep red, dark edges, gold lines and a gold centre band with knots (the pattern runs along v)
function runnerTex() {
  const [c, x] = canvas2d(24, 48);
  x.fillStyle = '#6e1a1e'; x.fillRect(0, 0, 24, 48);
  x.fillStyle = '#360a0c'; x.fillRect(0, 0, 2, 48); x.fillRect(22, 0, 2, 48);
  x.fillStyle = '#c9a04a'; x.fillRect(3, 0, 1, 48); x.fillRect(20, 0, 1, 48);
  x.fillStyle = '#b8893c'; x.fillRect(9, 0, 6, 48);
  for (let j = 0; j < 48; j += 12) { diamond(x, 11, j + 6, 3, '#4a1012'); diamond(x, 11, j + 6, 1, '#e4c47a'); }
  x.fillStyle = '#c9a04a'; for (let j = 2; j < 48; j += 6) { x.fillRect(6, j, 1, 1); x.fillRect(17, j, 1, 1); }
  wear(x, 24, 48, 90);
  return pixTex(c);
}
// a banner: the stripe colour, a gold border, and the ringed planet as its charge
function bannerTex(col) {
  const [c, x] = canvas2d(32, 64);
  x.fillStyle = col; x.fillRect(0, 0, 32, 64);
  x.fillStyle = '#d4ac64'; x.fillRect(0, 0, 32, 3); x.fillRect(0, 0, 2, 56); x.fillRect(30, 0, 2, 56); x.fillRect(4, 44, 24, 1);
  x.clearRect(10, 56, 12, 8); for (let k = 0; k < 8; k++) x.clearRect(16 - k, 56 + k, 2 * k, 1);   // swallowtail
  x.fillStyle = '#e4e0d2'; x.beginPath(); x.arc(16, 24, 6, 0, 7); x.fill();
  x.fillStyle = col; x.fillRect(10, 24, 12, 1);
  x.strokeStyle = '#e4e0d2'; x.lineWidth = 1; x.beginPath(); x.ellipse(16, 24, 11, 3, -0.4, 0, 7); x.stroke();
  diamond(x, 16, 50, 2, '#d4ac64');
  wear(x, 32, 56, 40, 0.15);
  return pixTex(c);
}
// the curtains behind the throne: red folds, a gold fringe
function curtainTex() {
  const [c, x] = canvas2d(32, 64);
  for (let i = 0; i < 32; i++) {
    const k = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin((i / 32) * Math.PI * 2 * 3));
    x.fillStyle = `rgb(${Math.round(160 * k)},${Math.round(28 * k)},${Math.round(34 * k)})`; x.fillRect(i, 0, 1, 64);
  }
  x.fillStyle = '#c9a04a'; x.fillRect(0, 57, 32, 2); for (let i = 0; i < 32; i += 2) x.fillRect(i, 59, 1, 5);
  x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 0, 32, 3);
  return pixTex(c, [2, 1]);
}
// the swags along the balconies: a cloth band with trim
function swagTex(field, trim) {
  const [c, x] = canvas2d(32, 16);
  x.fillStyle = field; x.fillRect(0, 0, 32, 16);
  x.fillStyle = trim; x.fillRect(0, 0, 32, 2); x.fillRect(0, 13, 32, 3);
  for (let i = 2; i < 32; i += 8) diamond(x, i + 2, 7, 2, trim);
  wear(x, 32, 16, 20);
  return pixTex(c, [3, 1]);
}
// a bear's pelt before the throne
function furTex() {
  const [c, x] = canvas2d(32, 40);
  x.fillStyle = '#6a4a2c';
  x.beginPath(); x.ellipse(16, 22, 10, 13, 0, 0, 7); x.fill();
  for (const [a, b, d, e] of [[4, 10, 10, 16], [28, 10, 22, 16], [3, 34, 10, 28], [29, 34, 22, 28]]) { x.lineWidth = 5; x.strokeStyle = '#6a4a2c'; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }
  x.beginPath(); x.ellipse(16, 6, 5, 5, 0, 0, 7); x.fill();
  x.fillStyle = '#4a321c'; for (let i = 0; i < 120; i++) x.fillRect(4 + Math.random() * 24 | 0, 6 + Math.random() * 30 | 0, 1, 2);
  x.fillStyle = '#8a6a48'; for (let i = 0; i < 60; i++) x.fillRect(6 + Math.random() * 20 | 0, 10 + Math.random() * 24 | 0, 1, 1);
  x.fillStyle = '#120a06'; x.fillRect(14, 4, 1, 1); x.fillRect(17, 4, 1, 1); x.fillRect(15, 1, 2, 1);
  hardAlpha(x);
  return pixTex(c);
}
// cobwebs for the dark end of the corridor
function webTex() {
  const [c, x] = canvas2d(32, 32);
  x.strokeStyle = 'rgba(220,214,200,0.9)'; x.lineWidth = 1;
  for (let a = 0; a <= 6; a++) { const t = (a / 6) * Math.PI / 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(t) * 32, Math.sin(t) * 32); x.stroke(); }
  for (let r = 6; r < 32; r += 6) { x.beginPath(); x.arc(0, 0, r, 0.05, Math.PI / 2 - 0.05); x.stroke(); }
  hardAlpha(x);
  return pixTex(c);
}
// light from a high window: bright at the top, fading out
function shaftTex() {
  const [c, x] = canvas2d(16, 64);
  const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 16, 64);
  x.globalCompositeOperation = 'destination-in';
  const h = x.createLinearGradient(0, 0, 16, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = h; x.fillRect(0, 0, 16, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// the sign over a door: the area colour, the piece's code and title in hard pixels
function signTex(p) {
  const [c, x] = canvas2d(96, 36);
  x.fillStyle = '#1a120c'; x.fillRect(0, 0, 96, 36);
  x.fillStyle = AREA_CSS[p.area]; x.fillRect(2, 2, 92, 32);
  x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(2, 24, 92, 10);
  hardText(x, p.title.length > 14 ? `${p.title.slice(0, 13)}.` : p.title, 48, 14, 11, p.area === 'brands' ? '#1a120c' : '#f3ecdc');
  hardText(x, p.code, 48, 29, 7, '#f3ecdc', 700, '"JetBrains Mono Variable", monospace');
  return pixTex(c);
}
// fire: eight frames of a flickering flame, side by side
function fireTex() {
  const F = 8, W = 24, H = 40, [c, x] = canvas2d(W * F, H);
  for (let f = 0; f < F; f++) {
    for (let i = 0; i < 70; i++) {
      const t = Math.random(), yy = H - t * H * (0.75 + 0.25 * Math.sin(f * 1.7 + i));
      const sway = Math.sin(f * 0.8 + t * 5 + i) * 3 * t;
      const r = (1 - t) * 6 + 1, xx = f * W + W / 2 + sway + (Math.random() - 0.5) * (1 - t) * 10;
      x.fillStyle = t < 0.25 ? '#fff1a8' : t < 0.55 ? '#f5a33a' : t < 0.8 ? '#e46434' : '#a8241e';
      x.globalAlpha = 0.9; x.fillRect(Math.round(xx - r / 2), Math.round(yy - r / 2), Math.ceil(r), Math.ceil(r));
    }
  }
  x.globalAlpha = 1;
  const t = pixTex(c); t.repeat.set(1 / F, 1); return t;
}
// a tall pointed window: night over the sea, with the ringed planet low in it
function windowTex() {
  const [c, x] = canvas2d(32, 56);
  const g = x.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, '#0b1430'); g.addColorStop(0.7, '#2c3f6a'); g.addColorStop(0.72, '#141c2c'); g.addColorStop(1, '#0a0f18');
  x.fillStyle = g; x.fillRect(0, 0, 32, 56);
  for (let i = 0; i < 26; i++) { x.fillStyle = Math.random() < 0.5 ? '#e4e0d2' : '#8fb0e0'; x.fillRect((Math.random() * 32) | 0, (Math.random() * 34) | 0, 1, 1); }
  x.fillStyle = '#d98a5a'; x.beginPath(); x.arc(20, 37, 9, Math.PI, 0); x.fill();
  x.strokeStyle = '#e4c79a'; x.beginPath(); x.ellipse(20, 35, 15, 3, -0.25, Math.PI * 0.95, Math.PI * 2.05); x.stroke();
  x.fillStyle = '#16110c'; x.fillRect(15, 0, 2, 56); x.fillRect(0, 27, 32, 2); x.fillRect(0, 44, 32, 1);
  x.globalCompositeOperation = 'destination-in';
  x.beginPath(); x.moveTo(0, 56); x.lineTo(0, 14); x.quadraticCurveTo(2, 3, 16, 0); x.quadraticCurveTo(30, 3, 32, 14); x.lineTo(32, 56); x.fill();
  hardAlpha(x);
  return pixTex(c);
}
// the throne's crest: a gold disc with the ringed planet
function crestTex() {
  const [c, x] = canvas2d(32, 32);
  x.fillStyle = '#b8893c'; x.beginPath(); x.arc(16, 16, 15, 0, 7); x.fill();
  x.fillStyle = '#2c4c7c'; x.beginPath(); x.arc(16, 16, 12, 0, 7); x.fill();
  x.fillStyle = '#e4e0d2'; x.beginPath(); x.arc(16, 16, 5, 0, 7); x.fill();
  x.strokeStyle = '#d4ac64'; x.beginPath(); x.ellipse(16, 16, 10, 3, -0.4, 0, 7); x.stroke();
  hardAlpha(x);
  return pixTex(c);
}

export async function createCastle(canvas, { doors: list = [], onSecret } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false }); } catch { return null; }
  renderer.setClearColor(0x0b0705, 1);
  if (SNAP) window.__castle = renderer;
  const snap = { value: new THREE.Vector2(320, 240) };
  const P = (mt, o) => psxMat(mt, snap, o);
  const lam = (o) => P(new THREE.MeshLambertMaterial(o));
  const phong = (o) => P(new THREE.MeshPhongMaterial(o));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0705);
  scene.fog = new THREE.FogExp2(0x0b0705, 0.026);
  scene.add(new THREE.HemisphereLight(0x5a6688, 0x1a1008, 0.9));   // cool shadows, so the warm lights read warm
  const moon = new THREE.DirectionalLight(0x8fa8d8, 0.45); moon.position.set(6, 10, -3); scene.add(moon);

  // ---- textures (Poly Haven, crunched to 128 px)
  const lm = new THREE.LoadingManager(), tl = new THREE.TextureLoader(lm);
  const texDone = new Promise((done) => { lm.onLoad = done; lm.onError = done; });
  const tex = (n, rep) => {
    const t = tl.load(new URL(`./castle/${n}.webp`, document.baseURI).href, () => kick());
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
  };
  const stone = (w, h, color = 0xa49c94) => lam({ map: tex('castle_wall_slates', [w / 2.2, h / 2.2]), color });

  // ---- building blocks. Big surfaces are cut into ~1.5 m tiles, as PS1 games did, so their textures bend only a little
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  const seg = (n) => Math.max(1, Math.round(n / 1.5));
  const plane = (w, h, mt) => new THREE.Mesh(new THREE.PlaneGeometry(w, h, seg(w), seg(h)), mt);
  const bx = (par, w, h, d, mt, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, seg(w), seg(h), seg(d)), mt);
    m.position.set(x, y, z); m.rotation.y = ry; par.add(m); return m;
  };
  // a square beam from a to b
  const beam = (par, a, b, t, mt, t2 = t) => {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length();
    const m = new THREE.Mesh(new THREE.BoxGeometry(t, len, t2, 1, seg(len), 1), mt);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); par.add(m); return m;
  };
  // a four-cornered sheet (corners at uv 00, 10, 01, 11), tiled, with uv repeats ru x rv
  const quad = (par, c00, c10, c01, c11, mt, ru = 1, rv = 1) => {
    const [a, b, c, d] = [c00, c10, c01, c11].map((p) => V(...p));
    const su = seg(a.distanceTo(b)), sv = seg(a.distanceTo(c));
    const g = new THREE.PlaneGeometry(1, 1, su, sv), pos = g.attributes.position, uv = g.attributes.uv, p = V(0, 0, 0), q = V(0, 0, 0);
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5, v = pos.getY(i) + 0.5;
      p.copy(a).lerp(b, u); q.copy(c).lerp(d, u); p.lerp(q, v);
      pos.setXYZ(i, p.x, p.y, p.z); uv.setXY(i, u * ru, v * rv);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mt); par.add(m); return m;
  };
  // many copies of one small mesh (candles, balusters, books): [x, y, z, ry, sx, sy, sz]
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(1, 1, 1), _p = V(0, 0, 0), _e = new THREE.Euler();
  const inst = (par, geo, mt, items, colors) => {
    if (!items.length) return null;
    const im = new THREE.InstancedMesh(geo, mt, items.length);
    items.forEach(([x, y, z, ry = 0, sx = 1, sy = 1, sz = 1], i) => {
      im.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(sx, sy, sz)));
      if (colors) im.setColorAt(i, colors[i]);
    });
    im.computeBoundingSphere(); par.add(im); return im;
  };

  // ---- materials
  const woodM = lam({ map: tex('brown_planks_04', [1, 3]), color: 0x8a5a36 });
  const darkWoodM = lam({ map: tex('brown_planks_04', [1, 2]), color: 0x5a3a24 });
  const plankM = (w, l, color = 0xc89868) => lam({ map: tex('dark_wooden_planks', [w / 3, l / 3]), color });
  const topM = lam({ map: tex('brown_planks_04', [1, 4]), color: 0xa87448 });
  const trimM = lam({ map: tex('castle_wall_slates', [1, 1]), color: 0xb0a090 });
  const archM = lam({ map: tex('castle_wall_slates', [0.5, 2]), color: 0x9a8a78 });
  const iron = phong({ color: 0x24201c, specular: 0x604028, shininess: 18 });
  const gold = phong({ color: 0xb8893c, specular: 0xffe0a0, shininess: 50 });
  const steel = phong({ color: 0x9aa0a8, specular: 0xffe0b0, shininess: 40 });
  const steelDark = phong({ color: 0x4a4e55, specular: 0x806040, shininess: 20 });
  const redCloth = lam({ color: 0x8a1e22 });
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffc070, fog: false });
  const candleM = lam({ color: 0xe8dcc0, emissive: 0x2a1a08 });
  const rugM = (w, l) => { const t = runnerTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, l / 1.6); const m = lam({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); return m; };
  // a rug: a thin slab just off the floor, drawn in front of it (no flicker), along z
  const rug = (par, w, l, x, y, z, ry = 0) => bx(par, w, 0.02, l, rugM(w, l), x, y + 0.014, z, ry);

  // ---- the great hall
  const hall = new THREE.Group(); hall.position.z = HZ; scene.add(hall);
  const floor = plane(HW * 2, HL * 2, plankM(HW * 2, HL * 2)); floor.rotation.x = -Math.PI / 2; hall.add(floor);
  // walls: stone up to the roof; the west wall has the arch into the corridor; the gables close the roof's ends
  const wall = (w, h, x, y, z, ry, color) => { const m = plane(w, h, stone(w, h, color)); m.position.set(x, y, z); m.rotation.y = ry; hall.add(m); return m; };
  wall(HW * 2, WALL, 0, WALL / 2, HL, Math.PI); wall(HW * 2, WALL, 0, WALL / 2, -HL, 0);
  wall(HL * 2, WALL, HW, WALL / 2, 0, -Math.PI / 2);
  const wS = (ARCH_Z - AW) + HL, wN = HL - (ARCH_Z + AW);
  wall(wS, WALL, -HW, WALL / 2, -HL + wS / 2, Math.PI / 2); wall(wN, WALL, -HW, WALL / 2, HL - wN / 2, Math.PI / 2);
  wall(AW * 2, WALL - COR_H, -HW, COR_H + (WALL - COR_H) / 2, ARCH_Z, Math.PI / 2);
  for (const s of [-1, 1]) bx(hall, 0.4, COR_H, 0.4, archM, -HW + 0.12, COR_H / 2, ARCH_Z + s * (AW + 0.1));
  bx(hall, 0.4, 0.45, AW * 2 + 0.6, archM, -HW + 0.12, COR_H + 0.12, ARCH_Z);
  const gableM = lam({ map: tex('castle_wall_slates', [1, 1]), color: 0x8a8278, side: THREE.DoubleSide });
  for (const z of [-HL, HL]) quad(hall, [-HW, WALL, z], [HW, WALL, z], [0, RIDGE, z], [0, RIDGE, z], gableM, 7, 1.6);
  // a stone skirting along the foot of the walls
  bx(hall, 0.2, 0.4, HL * 2, trimM, HW - 0.1, 0.2, 0);
  bx(hall, 0.2, 0.4, wS, trimM, -HW + 0.1, 0.2, -HL + wS / 2); bx(hall, 0.2, 0.4, wN, trimM, -HW + 0.1, 0.2, HL - wN / 2);
  for (const s of [-1, 1]) bx(hall, HW * 2, 0.4, 0.2, trimM, 0, 0.2, s * (HL - 0.1));

  // the roof: two slopes of planks on rafters, purlins and a ridge beam, carried by a truss at each pair of pillars
  const roofM = lam({ map: tex('dark_wooden_planks', [3, 10]), color: 0x6a4a30, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    quad(hall, [s * HW, WALL, -HL], [s * HW, WALL, HL], [0, RIDGE, -HL], [0, RIDGE, HL], roofM, 10, 3);
    for (let z = -HL + 0.75; z < HL; z += 1.5) beam(hall, [s * HW, WALL - 0.1, z], [0, RIDGE - 0.15, z], 0.16, darkWoodM, 0.2);
    beam(hall, [s * HW / 2, (WALL + RIDGE) / 2 - 0.2, -HL], [s * HW / 2, (WALL + RIDGE) / 2 - 0.2, HL], 0.26, darkWoodM);
  }
  beam(hall, [0, RIDGE - 0.2, -HL], [0, RIDGE - 0.2, HL], 0.34, darkWoodM);

  // the pillars: carved timber on stone plinths, with knee braces up to the tie beams and along to their neighbours
  const pillars = [];
  for (const s of [-1, 1]) {
    // the wall plate along the pillar tops
    beam(hall, [s * PX, WALL - 0.2, -HL], [s * PX, WALL - 0.2, HL], 0.36, woodM);
    for (const z of PILLAR_Z) {
      const x = s * PX;
      bx(hall, 0.95, 0.5, 0.95, trimM, x, 0.25, z);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, WALL - 0.5, 8, 5), woodM); shaft.position.set(x, 0.5 + (WALL - 0.5) / 2, z); hall.add(shaft);
      for (const y of [1.1, 2.6, 5.0]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.16, 8), darkWoodM); band.position.set(x, y, z); hall.add(band); }
      bx(hall, 0.8, 0.3, 0.8, darkWoodM, x, WALL - 0.45, z);
      // knee braces: toward the middle and the wall, and along the row
      beam(hall, [x, WALL - 1.6, z], [x - s * 1.4, WALL - 0.1, z], 0.18, woodM);
      beam(hall, [x, WALL - 1.6, z], [x + s * 1.4 > HW ? HW : x + s * 1.4, WALL - 0.1, z], 0.18, woodM);
      if (z > -HL + 3) beam(hall, [x, WALL - 1.6, z], [x, WALL - 0.3, z - 1.3], 0.16, woodM);
      if (z < HL - 3) beam(hall, [x, WALL - 1.6, z], [x, WALL - 0.3, z + 1.3], 0.16, woodM);
      pillars.push([x, z, s]);
    }
  }
  // a truss at every pair: tie beam, king post, struts
  for (const z of PILLAR_Z) {
    bx(hall, HW * 2, 0.42, 0.36, woodM, 0, WALL, z);
    beam(hall, [0, WALL + 0.2, z], [0, RIDGE - 0.2, z], 0.3, woodM);
    for (const s of [-1, 1]) beam(hall, [0, WALL + 0.4, z], [s * HW / 2, (WALL + RIDGE) / 2 - 0.3, z], 0.18, woodM);
  }

  // the balconies down both sides: a plank floor on joists, a carved rail, and cloth swags hung along the front
  const swagCream = lam({ map: swagTex('#d8ccb0', '#8a1e22'), side: THREE.DoubleSide });
  const swagRed = lam({ map: swagTex('#8a1e22', '#d4ac64'), side: THREE.DoubleSide });
  const swag = (x, z0, z1, ytop, sag, h, mt, out) => {
    const N = 12, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, b = Math.sin(Math.PI * u), z = mix(z0, z1, u), yt = ytop - sag * 0.55 * b, yb = yt - (0.06 + h * b);
      pos.push(x + out * 0.14 * b, yt, z, x + out * 0.2 * b, yb, z); uv.push(u, 1, u, 0);
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    hall.add(new THREE.Mesh(g, mt));
  };
  const balusterGeo = new THREE.BoxGeometry(0.07, 0.8, 0.07);
  for (const s of [-1, 1]) {
    bx(hall, HW - PX, 0.24, HL * 2, plankM(HW - PX, HL * 2, 0x9a7050), s * (PX + HW) / 2, BAL, 0);
    const joists = []; for (let z = -HL + 0.6; z < HL; z += 1.2) joists.push([s * (PX + HW) / 2, BAL - 0.21, z]);
    inst(hall, new THREE.BoxGeometry(HW - PX, 0.18, 0.14), darkWoodM, joists);
    beam(hall, [s * PX, BAL - 0.08, -HL], [s * PX, BAL - 0.08, HL], 0.3, woodM, 0.46);
    beam(hall, [s * PX, BAL + 1.0, -HL], [s * PX, BAL + 1.0, HL], 0.14, woodM, 0.1);
    beam(hall, [s * PX, BAL + 0.2, -HL], [s * PX, BAL + 0.2, HL], 0.12, woodM, 0.08);
    const bal = []; for (let z = -HL + 0.2; z < HL; z += 0.32) if (!PILLAR_Z.some((pz) => Math.abs(pz - z) < 0.4)) bal.push([s * PX, BAL + 0.6, z]);
    inst(hall, balusterGeo, darkWoodM, bal);
    const edges = [-HL, ...PILLAR_Z, HL];
    for (let i = 0; i < edges.length - 1; i++) swag(s * (PX - 0.2), edges[i] + 0.35, edges[i + 1] - 0.35, BAL - 0.25, 0.5, 0.42, i % 2 ? swagRed : swagCream, -s);
    // tall windows above the balcony
    for (const z of [-10, -6, -2, 2, 6, 10]) {
      const w = plane(1.1, 2.0, new THREE.MeshBasicMaterial({ map: windowTex(), fog: false, transparent: true, alphaTest: 0.5 }));
      w.position.set(s * (HW - 0.03), 6.3, z); w.rotation.y = -s * Math.PI / 2; hall.add(w);
      bx(hall, 0.3, 0.12, 1.4, trimM, s * (HW - 0.12), 5.25, z);
    }
  }

  // banners hang from each pillar above the balconies, facing the middle
  const banners = [];
  pillars.forEach(([x, z, s], i) => {
    const b = plane(0.95, 2.6, lam({ map: bannerTex(STRIPES[(i + (s > 0 ? 1 : 0)) % 4]), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
    b.position.set(x - s * 0.38, 6.15, z); b.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; b.userData.keep = true; hall.add(b); banners.push(b);
    bx(hall, 0.08, 0.06, 1.1, iron, x - s * 0.4, 7.47, z);
  });

  // the centre aisle: a runner from the great door to the fire, and on from the fire to the dais and up its steps
  rug(hall, 1.5, 13.6, 0, 0, -HL + 0.2 + 6.8);
  rug(hall, 1.5, 7.0, 0, 0, 7.0);

  // the fire pit: a raised stone curb, ash, a ring of stones, logs, a spit, and the fire
  const pit = new THREE.Group(); pit.position.set(0, 0, PIT_Z); hall.add(pit);
  for (const [w, d, x, z] of [[3.2, 0.36, 0, 1.42], [3.2, 0.36, 0, -1.42], [0.36, 2.5, 1.42, 0], [0.36, 2.5, -1.42, 0]]) bx(pit, w, 0.36, d, trimM, x, 0.18, z);
  bx(pit, 2.5, 0.08, 2.5, lam({ color: 0x1e140e }), 0, 0.04, 0);
  const logM = lam({ color: 0x3a2214 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; beam(pit, [Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55], [Math.cos(a) * 0.08, 0.55, Math.sin(a) * 0.08], 0.13, logM); }
  for (const s of [-1, 1]) { beam(pit, [s * 1.1, 0.3, 0], [s * 1.1, 1.35, 0], 0.08, iron); beam(pit, [s * 1.1, 1.35, 0], [s * 0.95, 1.5, 0], 0.06, iron); }
  beam(pit, [-1.2, 1.42, 0], [1.2, 1.42, 0], 0.05, iron);
  const fireT = fireTex(), fires = [];
  const flame = (par, x, y, z, s, ph) => {
    const ft = fireT.clone(); ft.repeat.set(1 / 8, 1);
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * s, 1.0 * s), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    fm.position.set(x, y + 0.5 * s, z); fm.userData.keep = true; par.add(fm); fires.push([fm, ph]);
  };
  for (const [x, z, s, ph] of [[0, 0, 1.3, 0], [-0.35, 0.2, 1.05, 3], [0.38, -0.15, 1.1, 5], [0.1, 0.35, 0.9, 2], [-0.15, -0.35, 0.95, 6]]) flame(pit, x, 0.15, z, s, ph);
  const fireLight = new THREE.PointLight(0xff9a40, 26, 0, 1.6); fireLight.position.set(0, 1.4, 0); pit.add(fireLight);
  // embers rise off it
  const EMB = 18, embPos = new Float32Array(EMB * 3), embV = [];
  for (let i = 0; i < EMB; i++) embV.push(Math.random());
  const embGeo = new THREE.BufferGeometry(); embGeo.setAttribute('position', new THREE.BufferAttribute(embPos, 3));
  const embers = new THREE.Points(embGeo, new THREE.PointsMaterial({ color: 0xffa040, size: 2, sizeAttenuation: false, fog: false })); embers.frustumCulled = false; pit.add(embers);

  // the feast tables: two long trestle tables either side of the aisle, with a gap at the fire to walk through
  const tables = [];
  const benchM = lam({ map: tex('brown_planks_04', [1, 4]), color: 0x7a4e30 });
  for (const s of [-1, 1]) for (const [z0, z1] of [[-11.5, -3.4], [-0.6, 8]]) {
    const x = s * 2.9, len = z1 - z0, zc = (z0 + z1) / 2;
    bx(hall, 1.05, 0.08, len, topM, x, 0.78, zc);
    const n = Math.round(len / 2.2);
    for (let i = 0; i <= n; i++) {
      const z = mix(z0 + 0.3, z1 - 0.3, i / n);
      bx(hall, 0.9, 0.08, 0.12, darkWoodM, x, 0.04, z); bx(hall, 0.12, 0.66, 0.12, darkWoodM, x, 0.41, z); bx(hall, 0.95, 0.06, 0.12, darkWoodM, x, 0.71, z);
    }
    bx(hall, 0.08, 0.08, len - 0.4, darkWoodM, x, 0.3, zc);
    for (const b of [-0.7, 0.7]) {
      bx(hall, 0.34, 0.07, len, benchM, x + b, 0.46, zc);
      for (let i = 0; i <= n; i++) bx(hall, 0.28, 0.42, 0.07, darkWoodM, x + b, 0.21, mix(z0 + 0.4, z1 - 0.4, i / n));
    }
    tables.push([x, z0, z1]);
  }

  // the dais at the north end: two steps up, a planked top, the throne, the jarl's table, braziers, curtains, a pelt
  const DZ = 11.4;
  bx(hall, 9, 0.6, HL - DZ, plankM(9, HL - DZ, 0xb08060), 0, 0.3, (DZ + HL) / 2);
  bx(hall, 9, 0.4, 0.45, trimM, 0, 0.2, DZ - 0.225); bx(hall, 9, 0.2, 0.45, trimM, 0, 0.1, DZ - 0.675);
  rug(hall, 1.5, 0.45, 0, 0.4, DZ - 0.225); rug(hall, 1.5, 0.45, 0, 0.2, DZ - 0.675); rug(hall, 1.5, 2.3, 0, 0.6, DZ + 1.15);
  const pelt = plane(1.8, 2.25, lam({ map: furTex(), transparent: true, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
  pelt.rotation.x = -Math.PI / 2; pelt.position.set(0, 0.64, DZ + 2.0); hall.add(pelt);
  // the throne (facing south, down the hall)
  const throne = new THREE.Group(); throne.position.set(0, 0.6, 13.9); hall.add(throne);
  bx(throne, 1.4, 0.25, 1.15, darkWoodM, 0, 0.125, 0);
  bx(throne, 1.1, 0.14, 0.9, woodM, 0, 0.55, 0); bx(throne, 0.96, 0.1, 0.78, redCloth, 0, 0.66, -0.02);
  for (const s of [-1, 1]) {
    bx(throne, 0.16, 0.62, 0.95, darkWoodM, s * 0.62, 0.55, 0); bx(throne, 0.22, 0.08, 1.05, woodM, s * 0.62, 0.89, -0.03);
    bx(throne, 0.1, 0.1, 0.1, gold, s * 0.62, 0.95, -0.52);
    beam(throne, [s * 0.6, 0.25, 0.48], [s * 0.6, 2.95, 0.48], 0.16, darkWoodM);
    const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), gold); fin.position.set(s * 0.6, 3.05, 0.48); throne.add(fin);
    beam(throne, [s * 0.5, 2.75, 0.45], [s * 0.95, 3.35, 0.35], 0.07, gold);   // horns of the crest
  }
  bx(throne, 1.2, 2.3, 0.14, woodM, 0, 1.55, 0.5);
  bx(throne, 0.82, 1.25, 0.06, redCloth, 0, 1.3, 0.42);
  bx(throne, 1.25, 0.08, 0.18, gold, 0, 2.7, 0.48); bx(throne, 1.25, 0.06, 0.18, gold, 0, 0.62 + 0.0, 0.48);
  const crest = plane(0.6, 0.6, lam({ map: crestTex(), transparent: true, alphaTest: 0.5 })); crest.position.set(0, 2.35, 0.42); crest.rotation.y = Math.PI; throne.add(crest);
  // curtains behind it and a great banner between them
  const curtM = lam({ map: curtainTex(), side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(3.3, 7.0, 24, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 18) * 0.08 + (s * p.getX(i) < -1.2 ? 0 : 0));
    g.computeVertexNormals();
    const c = new THREE.Mesh(g, curtM); c.position.set(s * 2.35, 0.6 + 3.5, HL - 0.25); c.rotation.y = Math.PI; hall.add(c);
    bx(hall, 0.12, 0.3, 0.12, gold, s * 1.1, 3.0, HL - 0.36);
  }
  beam(hall, [-4.2, 7.65, HL - 0.3], [4.2, 7.65, HL - 0.3], 0.08, iron);
  const great = plane(1.6, 4.4, lam({ map: bannerTex('#2c4c7c'), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
  great.position.set(0, 5.3, HL - 0.2); great.rotation.y = Math.PI; great.userData.sway = 9; great.userData.keep = true; hall.add(great); banners.push(great);
  // braziers either side of the steps
  const braziers = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 3.4, 0, DZ - 1.6); hall.add(g);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; beam(g, [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [Math.cos(a) * 0.22, 1.0, Math.sin(a) * 0.22], 0.06, iron); }
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.24, 0.32, 8, 1, true), P(new THREE.MeshPhongMaterial({ color: 0x24201c, specular: 0x604028, shininess: 18, side: THREE.DoubleSide }))); bowl.position.y = 1.1; g.add(bowl);
    const coal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 8), new THREE.MeshBasicMaterial({ color: 0xff6a20 })); coal.position.y = 1.2; g.add(coal);
    flame(g, 0, 1.15, 0, 1.0, s > 0 ? 1 : 4); flame(g, 0.12, 1.15, 0.05, 0.7, s > 0 ? 6 : 2);
    const l = new THREE.PointLight(0xff9a40, 7, 0, 1.7); l.position.set(0, 1.8, 0); g.add(l); braziers.push(l);
  }

  const throneLight = new THREE.PointLight(0xffa850, 6, 0, 1.6); throneLight.position.set(0, 3.2, 12.2); hall.add(throneLight);

  // iron ring chandeliers over the tables, hung on chains from the trusses, with a ring of candles
  const chandLights = [], candleSpots = [], flameSpots = [];
  for (const z of [-8, 8]) {
    const g = new THREE.Group(); g.position.set(0, 5.4, z); hall.add(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.05, 4, 16), iron); ring.rotation.x = Math.PI / 2; g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.04, 4, 12), iron); ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.25; g.add(ring2);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; beam(g, [Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4], [0, 1.3, 0], 0.03, iron); beam(g, [Math.cos(a) * 0.9, -0.25, Math.sin(a) * 0.9], [Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4], 0.03, iron); }
    beam(g, [0, 1.3, 0], [0, WALL - 5.6, 0], 0.04, iron);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; candleSpots.push([Math.cos(a) * 1.4, 5.4 + 0.11, z + Math.sin(a) * 1.4]); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.3; candleSpots.push([Math.cos(a) * 0.9, 5.4 - 0.25 + 0.11, z + Math.sin(a) * 0.9]); }
    const l = new THREE.PointLight(0xffb060, 9, 0, 1.7); l.position.set(0, 5.0, z); hall.add(l); chandLights.push(l);
  }

  // light falling from the high east windows, and dust in the air
  const shaftM = new THREE.MeshBasicMaterial({ map: shaftTex(), color: 0x8fa4cc, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const z of [-10, -2, 6]) {
    const top = V(HW - 0.1, 7.2, z), foot = V(1.5, 0, z + 1.2), d = foot.clone().sub(top).normalize(), across = V(-d.y, d.x, 0).multiplyScalar(0.55);
    quad(hall, top.clone().sub(across).toArray(), top.clone().add(across).toArray(), foot.clone().sub(across.clone().multiplyScalar(2)).toArray(), foot.clone().add(across.clone().multiplyScalar(2)).toArray(), shaftM).material = shaftM;
    quad(hall, [top.x, top.y, z - 0.55], [top.x, top.y, z + 0.55], [foot.x, foot.y, foot.z - 1.1], [foot.x, foot.y, foot.z + 1.1], shaftM);
  }
  const DUST = 220, dpos = new Float32Array(DUST * 3), dr = rng(7);
  for (let i = 0; i < DUST; i++) dpos.set([(dr() * 2 - 1) * (HW - 0.5), dr() * 7.5, (dr() * 2 - 1) * (HL - 0.5)], i * 3);
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xc8a878, size: 1, sizeAttenuation: false, transparent: true, opacity: 0.3, depthWrite: false })); hall.add(dust);

  // mounted heads with antlers on the side walls, under the balconies (built facing +z)
  const furM = lam({ color: 0x6a4a30 }), boneM = lam({ color: 0xcdbb98 });
  const trophy = (par, x, y, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; par.add(g);
    const plaque = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 8), darkWoodM); plaque.rotation.x = Math.PI / 2; plaque.position.z = 0.03; g.add(plaque);
    beam(g, [0, 0.04, 0.05], [0, -0.14, 0.42], 0.17, furM, 0.2);
    beam(g, [0, -0.14, 0.42], [0, -0.2, 0.52], 0.09, lam({ color: 0x2a1c12 }));
    for (const s of [-1, 1]) {
      beam(g, [s * 0.08, 0.1, 0.15], [s * 0.18, 0.22, 0.12], 0.05, furM);
      beam(g, [s * 0.06, 0.12, 0.2], [s * 0.3, 0.45, 0.24], 0.04, boneM); beam(g, [s * 0.3, 0.45, 0.24], [s * 0.42, 0.78, 0.18], 0.035, boneM);
      beam(g, [s * 0.18, 0.28, 0.22], [s * 0.1, 0.52, 0.32], 0.03, boneM); beam(g, [s * 0.3, 0.45, 0.24], [s * 0.2, 0.7, 0.3], 0.03, boneM);
      beam(g, [s * 0.38, 0.65, 0.2], [s * 0.55, 0.85, 0.16], 0.03, boneM);
    }
    return g;
  };
  // a weapon rack (built facing +z, its back at z = 0): spears, axes and swords
  const rack = (par, x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g);
    for (const s of [-1, 1]) beam(g, [s * 0.75, 0, 0.12], [s * 0.75, 1.7, 0.12], 0.09, darkWoodM);
    bx(g, 1.6, 0.08, 0.1, darkWoodM, 0, 0.35, 0.12); bx(g, 1.6, 0.1, 0.12, darkWoodM, 0, 1.45, 0.12);
    for (const sx of [-0.55, -0.35]) { beam(g, [sx, 0.05, 0.28], [sx, 2.2, 0.14], 0.035, woodM); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 4), steel); tip.position.set(sx, 2.3, 0.135); g.add(tip); }
    for (const sx of [-0.1, 0.15]) { beam(g, [sx, 0.05, 0.25], [sx, 1.35, 0.16], 0.04, woodM); bx(g, 0.24, 0.16, 0.03, steelDark, sx + 0.1, 1.25, 0.17); }
    for (const sx of [0.42, 0.6]) { bx(g, 0.05, 0.85, 0.015, steel, sx, 0.62, 0.22); bx(g, 0.26, 0.04, 0.05, steelDark, sx, 1.07, 0.22); bx(g, 0.04, 0.2, 0.04, darkWoodM, sx, 1.19, 0.22); }
    return g;
  };
  // sacks of grain
  const sackM = lam({ color: 0x9a8058 });
  const sack = (par, x, z, s = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3 * s, 6, 4), sackM); m.scale.set(1, 1.05, 0.85); m.position.set(x, 0.27 * s, z); par.add(m); const t = new THREE.Mesh(new THREE.ConeGeometry(0.1 * s, 0.18 * s, 5), sackM); t.position.set(x, 0.6 * s, z); par.add(t); };
  // a shelf of books (instanced, coloured), for a bookshelf group made by prop()
  const bookGeo = new THREE.BoxGeometry(1, 1, 1);
  const bookCols = ['#2c4c7c', '#8a1e22', '#5a3a24', '#3a4a2a', '#b8893c', '#6a4a30', '#1e2a40'].map((c) => new THREE.Color(c));
  const books = (g, w, h, dr) => {
    const items = [], cols = [];
    for (const f of [0.075, 0.27, 0.46, 0.655]) {
      let x = -w / 2 + 0.12;
      while (x < w / 2 - 0.16) { const bw = 0.04 + dr() * 0.05, bh = 0.2 + dr() * 0.1; if (dr() < 0.88) { items.push([x + bw / 2, f * h + bh / 2, 0, 0, bw, bh, 0.2]); cols.push(bookCols[(dr() * bookCols.length) | 0]); } x += bw + 0.005; }
    }
    inst(g, bookGeo, lam({ color: 0xffffff }), items, cols);
  };

  // two suits of armour on the dais (one is a secret)
  // a round shield: painted planks in two stripe colours (a pattern per shield), an iron rim and boss; faces +z
  const shieldPat = ['halves', 'quarters', 'ring', 'cross'];
  function shieldTex(a, b, pat) {
    const [c, x] = canvas2d(32, 32);
    x.fillStyle = a; x.fillRect(0, 0, 32, 32);
    x.fillStyle = b;
    if (pat === 'halves') x.fillRect(16, 0, 16, 32);
    else if (pat === 'quarters') { x.fillRect(16, 0, 16, 16); x.fillRect(0, 16, 16, 16); }
    else if (pat === 'ring') { x.beginPath(); x.arc(16, 16, 12, 0, 7); x.fill(); x.fillStyle = a; x.beginPath(); x.arc(16, 16, 8, 0, 7); x.fill(); }
    else { x.fillRect(13, 0, 6, 32); x.fillRect(0, 13, 32, 6); }
    x.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 4; i < 32; i += 5) x.fillRect(i, 0, 1, 32);   // plank seams
    wear(x, 32, 32, 70, 0.2);
    x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.arc(16, 16, 15.5, 0, 7); x.fill();
    x.globalCompositeOperation = 'source-over'; x.strokeStyle = '#2a2622'; x.lineWidth = 2; x.beginPath(); x.arc(16, 16, 14.5, 0, 7); x.stroke();
    return pixTex(c);
  }
  const shieldMats = STRIPES.map((a, i) => lam({ map: shieldTex(a, i % 2 ? '#d8ccb0' : STRIPES[(i + 2) % 4], shieldPat[i]) }));
  const discGeo = new THREE.CircleGeometry(1, 14), rimGeo = new THREE.CylinderGeometry(1, 1, 0.06, 14, 1, true), bossGeo = new THREE.SphereGeometry(0.16, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  const ironSide = phong({ color: 0x2a2622, specular: 0x806040, shininess: 24, side: THREE.DoubleSide });
  function roundShield(par, x, y, z, ry, i, r = 0.38) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(r); par.add(g);
    const face = new THREE.Mesh(discGeo, shieldMats[i % 4]); face.position.z = 0.06; g.add(face);
    const back = new THREE.Mesh(discGeo, darkWoodM); back.rotation.y = Math.PI; g.add(back);
    const rim = new THREE.Mesh(rimGeo, ironSide); rim.rotation.x = Math.PI / 2; rim.position.z = 0.03; g.add(rim);
    const boss = new THREE.Mesh(bossGeo, steel); boss.rotation.x = Math.PI / 2; boss.position.z = 0.06; g.add(boss);
    return g;
  }
  // a tapered round bar from a to b
  const rod = (par, a, b, r0, r1, mt, n = 8) => {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, n), mt);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); par.add(m); return m;
  };
  const ball = (par, r, mt, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mt); m.position.set(x, y, z); m.scale.set(sx, sy, sz); par.add(m); return m; };
  // a cuirass: a lathe turned from a chest profile, flattened front to back
  const cuirassGeo = (() => { const g = new THREE.LatheGeometry([[0.2, 0], [0.22, 0.08], [0.27, 0.26], [0.28, 0.4], [0.24, 0.5], [0.14, 0.56]].map(([r, y]) => new THREE.Vector2(r, y)), 12); g.scale(1, 1, 0.72); return g; })();
  const leather = lam({ color: 0x4a2e1a }), black = new THREE.MeshBasicMaterial({ color: 0x050505 });
  // a suit of plate on a stand, both hands resting on a greatsword, a tabard and cape in a stripe colour; faces +z
  function knight(col = '#cc2434') {
    const k = new THREE.Group(), cloth = lam({ color: new THREE.Color(col).multiplyScalar(0.8), side: THREE.DoubleSide });
    bx(k, 0.76, 0.16, 0.62, trimM, 0, 0.08, 0); bx(k, 0.66, 0.06, 0.52, darkWoodM, 0, 0.19, 0);
    const Y0 = 0.22;
    for (const s of [-1, 1]) {
      const x = s * 0.12;
      bx(k, 0.13, 0.07, 0.24, steelDark, x, Y0 + 0.035, 0.05); rod(k, [x, Y0 + 0.03, 0.17], [x, Y0 + 0.02, 0.24], 0.04, 0.01, steelDark, 5);  // sabaton
      rod(k, [x, Y0 + 0.06, 0], [x, Y0 + 0.46, 0], 0.062, 0.075, steel);              // greave
      ball(k, 0.078, steel, x, Y0 + 0.5, 0.02, 1, 1, 1.1);                             // knee cop
      bx(k, 0.03, 0.1, 0.08, steel, x + s * 0.07, Y0 + 0.5, 0.02);                     // its wing
      rod(k, [x, Y0 + 0.54, 0], [s * 0.13, Y0 + 0.92, 0], 0.08, 0.098, steel);         // cuisse
      // the arm: pauldron, rerebrace, couter, vambrace, gauntlet on the pommel
      const sh = [s * 0.3, 1.68, 0], el = [s * 0.3, 1.36, 0.1], wr = [s * 0.1, 1.17, 0.28];
      ball(k, 0.135, steel, sh[0] + s * 0.02, sh[1] + 0.02, 0, 1.15, 0.8, 1);
      for (const [dy, r] of [[-0.08, 0.13], [-0.14, 0.12]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.01, 0.05, 10, 1, true), ironSide); l.position.set(sh[0] + s * 0.03, sh[1] + dy, 0); k.add(l); }
      rod(k, sh, el, 0.058, 0.05, steel); ball(k, 0.065, steel, ...el); rod(k, el, wr, 0.05, 0.042, steel);
      bx(k, 0.09, 0.07, 0.1, steelDark, wr[0] - s * 0.02, wr[1] - 0.02, wr[2] + 0.02);
    }
    // waist: faulds in bands, two tassets, a belt with a gold buckle, and the tabard
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.21 + i * 0.012, 0.225 + i * 0.012, 0.07, 12, 1, true), ironSide); f.position.y = 1.26 - i * 0.065; f.scale.z = 0.75; k.add(f); }
    for (const s of [-1, 1]) { const t = bx(k, 0.15, 0.2, 0.03, steel, s * 0.12, 1.03, 0.17); t.rotation.set(-0.15, 0, s * 0.08); }
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.045, 12, 1, true), leather); belt.position.y = 1.3; belt.scale.z = 0.75; k.add(belt);
    bx(k, 0.06, 0.05, 0.02, gold, 0, 1.3, 0.16);
    const tab = plane(0.26, 0.56, lam({ map: bannerTex(col), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); tab.position.set(0, 0.99, 0.2); tab.rotation.x = -0.06; k.add(tab);
    // torso: the cuirass with a ridge, a gorget, a cape behind
    const cu = new THREE.Mesh(cuirassGeo, steel); cu.position.y = 1.3; k.add(cu);
    rod(k, [0, 1.36, 0.2], [0, 1.78, 0.17], 0.012, 0.012, steelDark, 4);
    const gor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.1, 10), steel); gor.position.y = 1.88; k.add(gor);
    const capeG = new THREE.PlaneGeometry(0.62, 1.45, 4, 3), cp = capeG.attributes.position;
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i); cp.setZ(i, -Math.cos(x * 4) * 0.06 - (0.72 - y) * 0.12); cp.setX(i, x * (1 + (0.72 - y) * 0.35)); }
    capeG.computeVertexNormals();
    const cape = new THREE.Mesh(capeG, cloth); cape.position.set(0, 1.12, -0.21); k.add(cape);
    // the greatsword, point down on the stand
    bx(k, 0.055, 0.86, 0.012, steel, 0, Y0 + 0.47, 0.3); bx(k, 0.012, 0.86, 0.02, steelDark, 0, Y0 + 0.47, 0.3);
    bx(k, 0.34, 0.035, 0.04, steelDark, 0, 1.1, 0.3); rod(k, [0, 1.12, 0.3], [0, 1.28, 0.3], 0.02, 0.02, leather, 5); ball(k, 0.035, gold, 0, 1.3, 0.3);
    // the helm: a nordic great helm with a crest, eye slits and breaths, and a plume
    const head = new THREE.Group(); head.position.y = 2.02; k.add(head);
    head.add(new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.158, 0.3, 12), steel));
    const dome = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.13, 12), steel); dome.position.y = 0.215; head.add(dome);
    bx(head, 0.016, 0.16, 0.3, steelDark, 0, 0.21, 0);
    for (const s of [-1, 1]) bx(head, 0.1, 0.022, 0.03, black, s * 0.06, 0.04, 0.146);
    bx(head, 0.03, 0.2, 0.02, steelDark, 0, -0.02, 0.155);
    for (let i = 0; i < 6; i++) bx(head, 0.012, 0.012, 0.02, black, (i % 3 - 1) * 0.04, -0.08 - Math.floor(i / 3) * 0.035, 0.151);
    rod(head, [0, 0.27, -0.02], [0, 0.48, -0.16], 0.04, 0.015, cloth, 5);
    k.userData.head = head; k.userData.keep = true;
    return k;
  }
  const knights = [knight('#cc2434'), knight('#2c4c7c')];
  knights.forEach((k, i) => { k.position.set(i ? 4.0 : -4.0, 0.6, DZ + 0.7); k.rotation.y = Math.PI + (i ? 0.35 : -0.35); hall.add(k); });

  // ---- the corridor: stone, cobbles, a runner, beams on stone pilasters, lanterns between the doors, and on into the dark
  const cor = new THREE.Group(); scene.add(cor);
  const cx = COR_X0 - COR_LEN / 2;
  const cFloor = plane(COR_LEN, COR_W * 2, lam({ map: tex('cobblestone_floor_06', [COR_LEN / 2, COR_W]), color: 0xb09a84 }));
  cFloor.rotation.x = -Math.PI / 2; cFloor.position.set(cx, 0, 0); cor.add(cFloor);
  const cCeil = plane(COR_LEN, COR_W * 2, lam({ map: tex('dark_wooden_planks', [COR_LEN / 3, 1]), color: 0x5a3a24 }));
  cCeil.rotation.x = Math.PI / 2; cCeil.position.set(cx, COR_H, 0); cor.add(cCeil);
  for (const s of [-1, 1]) { const w = plane(COR_LEN, COR_H, stone(COR_LEN, COR_H)); w.position.set(cx, COR_H / 2, s * COR_W); w.rotation.y = s > 0 ? Math.PI : 0; cor.add(w); }
  for (let x = COR_X0 - 2.3; x > COR_X0 - COR_LEN; x -= DOOR_GAP) {
    bx(cor, 0.25, 0.3, COR_W * 2, woodM, x, COR_H - 0.15, 0);
    for (const s of [-1, 1]) bx(cor, 0.34, COR_H - 0.3, 0.2, archM, x, (COR_H - 0.3) / 2, s * (COR_W - 0.1));
  }
  rug(cor, 1.0, COR_LEN - 8, COR_X0 - 0.1 - (COR_LEN - 8) / 2, 0, 0, Math.PI / 2);
  const far = plane(COR_W * 2, COR_H, stone(COR_W * 2, COR_H, 0x6a6460)); far.position.set(COR_X0 - COR_LEN, COR_H / 2, 0); far.rotation.y = Math.PI / 2; cor.add(far);
  // the end: an iron portcullis, shut, and a cold glimmer beyond it where something waits
  const GATE_X = COR_X0 - COR_LEN + 3.4;
  for (let z = -COR_W + 0.14; z < COR_W; z += 0.28) { bx(cor, 0.05, COR_H, 0.05, iron, GATE_X, COR_H / 2, z); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), iron); sp.rotation.x = Math.PI; sp.position.set(GATE_X, 0.02, z); cor.add(sp); }
  for (let y = 0.45; y < COR_H; y += 0.5) bx(cor, 0.05, 0.06, COR_W * 2, iron, GATE_X, y, 0);
  for (const s of [-1, 1]) bx(cor, 0.4, COR_H, 0.3, archM, GATE_X + 0.25, COR_H / 2, s * (COR_W - 0.15));
  const beyond = new THREE.PointLight(0x5a74a8, 2.2, 0, 1.6); beyond.position.set(COR_X0 - COR_LEN + 0.8, 2.4, -0.6); cor.add(beyond);
  const webM = lam({ map: webTex(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  for (const x of [COR_X0 - COR_LEN + 2, COR_X0 - COR_LEN + 7, COR_X0 - COR_LEN + 13]) for (const s of [-1, 1]) {
    const w = plane(0.9, 0.9, webM); w.position.set(x, COR_H - 0.32, s * (COR_W - 0.32)); w.rotation.set(0, s > 0 ? Math.PI / 4 * 3 : Math.PI / 4, 0); w.rotateX(-0.6); cor.add(w);
  }

  // doors: one per piece, alternating sides; each has a stone frame, a plank leaf on a hinge, iron straps, a ring, a sign,
  // and the piece's colour waiting behind it
  const doorFrame = lam({ map: tex('castle_wall_slates', [0.6, 1.4]), color: 0x8a7a68 });
  const leafM = lam({ map: tex('brown_planks_04', [1, 2]), color: 0x9a6038 });
  const DW = 1.2, DH = 2.35;
  const doors = list.map((p, i) => {
    const s = i % 2 ? 1 : -1, x = DOOR0 - Math.floor(i / 2) * DOOR_GAP * 2 - (i % 2) * DOOR_GAP;
    const g = new THREE.Group(); g.position.set(x, 0, s * (COR_W - 0.01)); g.rotation.y = s > 0 ? Math.PI : 0; g.userData.keep = true; cor.add(g);
    // (local frame: +z points into the corridor, x along the wall)
    const glow = plane(DW, DH, new THREE.MeshBasicMaterial({ color: AREA_HEX[p.area], fog: false })); glow.position.set(0, DH / 2, 0.005); g.add(glow);
    for (const sx of [-1, 1]) { const j = box(0.22, DH + 0.2, 0.22, doorFrame); j.position.set(sx * (DW / 2 + 0.11), (DH + 0.2) / 2, 0.06); g.add(j); }
    const top = box(DW + 0.66, 0.3, 0.26, doorFrame); top.position.set(0, DH + 0.15, 0.06); g.add(top);
    const hinge = new THREE.Group(); hinge.position.set(-DW / 2, 0, 0.06); g.add(hinge);
    const leaf = box(DW, DH, 0.08, leafM); leaf.position.set(DW / 2, DH / 2, 0); hinge.add(leaf);
    for (const y of [0.45, DH - 0.45]) { const st = box(DW * 0.92, 0.09, 0.02, iron); st.position.set(DW / 2, y, 0.05); hinge.add(st); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 4, 8), iron); ring.position.set(DW - 0.2, 1.05, 0.07); hinge.add(ring);
    const sign = plane(0.96, 0.36, lam({ map: signTex(p) })); sign.position.set(0, DH + 0.52, 0.2); g.add(sign);
    const lt = new THREE.PointLight(AREA_HEX[p.area], 0, 0, 2); lt.position.set(0, 1.4, 0.5); g.add(lt);
    return { p, g, hinge, light: lt, open: 0, want: 0, x, side: s, glow };
  });
  function box(w, h, d, mt) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); }

  // lanterns: the nearest few flames are real lights (see lights()); the rest only glow
  const anchors = [];  // world positions of every lantern flame
  const haloT = (() => { const [c, x] = canvas2d(16, 16); const g = x.createRadialGradient(8, 8, 0, 8, 8, 8); g.addColorStop(0, 'rgba(255,200,120,0.9)'); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 16, 16); return pixTex(c); })();
  const haloM = new THREE.SpriteMaterial({ map: haloT, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
  const glowAt = (par, x, y, z, size = 0.9) => {
    const fl = box(0.06, 0.1, 0.06, flameM); fl.position.set(x, y, z); par.add(fl);
    const halo = new THREE.Sprite(haloM); halo.scale.set(size, size, 1); halo.position.copy(fl.position); par.add(halo);
    par.updateMatrixWorld(true); anchors.push(fl.getWorldPosition(V(0, 0, 0)));
  };

  // ---- props from Poly Haven (one bundle: id → GLB, base64; see voyage.js for why)
  const proto = {}, infos = {};
  const TINT = { horse_statue_01: 0x9a7444, jug_01: 0x8a7058, gothic_statue: 0x8a8278 };
  const loaded = fetch(new URL('./models/castle-props.json', document.baseURI).href).then((r) => r.json()).then(async (b) => {
    const loader = new GLTFLoader();
    loader.register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'img_textures' }; });
    for (const [id, b64] of Object.entries(b)) {
      const bin = atob(b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const g = await loader.parseAsync(u8.buffer, '');
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material, map = m.map ? crunch(m.map, 128) : null;
        o.material = lam({ map, color: TINT[id] ?? m.color, transparent: m.transparent, alphaTest: m.alphaTest || (m.transparent ? 0.5 : 0), side: m.side });
      });
      proto[id] = g.scene;
    }
    place();
  }).catch((e) => console.error('castle props', e));
  const bb = new THREE.Box3(), sz = V(0, 0, 0), ct = V(0, 0, 0);
  function info(id) {
    if (infos[id]) return infos[id];
    const root = proto[id]; if (!root) return null;
    root.updateMatrixWorld(true); bb.setFromObject(root); bb.getSize(sz); bb.getCenter(ct);
    const meshes = []; root.traverse((o) => { if (o.isMesh) meshes.push({ geo: o.geometry, mat: o.material, m: o.matrixWorld.clone() }); });
    return (infos[id] = { h: sz.y, cx: ct.x, cz: ct.z, y0: bb.min.y, meshes });
  }
  // a copy of a prop, scaled to `h` m tall, standing at `at`, centred; front faces +z before turning by ry
  function prop(id, h, at, ry = 0, parent = hall) {
    const I = info(id); if (!I) return null;
    const inner = proto[id].clone(true), o = new THREE.Group(), k = h / I.h;
    inner.scale.setScalar(k); inner.position.set(-I.cx * k, -I.y0 * k, -I.cz * k);
    o.add(inner); o.position.set(...at); o.rotation.y = ry; parent.add(o);
    return o;
  }
  // many copies of a prop, instanced: items are [x, y, z, ry]
  function many(id, h, items, parent = hall) {
    const I = info(id); if (!I || !items.length) return;
    const k = h / I.h, base = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-I.cx, -I.y0, -I.cz));
    for (const me of I.meshes) {
      const im = new THREE.InstancedMesh(me.geo, me.mat, items.length);
      items.forEach(([x, y, z, ry = 0], i) => im.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(1, 1, 1)).multiply(base).multiply(me.m)));
      im.computeBoundingSphere(); parent.add(im);
    }
  }

  // fold every still, plain mesh under root into one mesh per material (hundreds of draw calls become a few dozen).
  // Left alone: anything marked keep (moving or clickable), instanced meshes, and the props' packed geometry.
  function bake(root) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), groups = new Map(), done = [];
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !(o.geometry.attributes.position.array instanceof Float32Array) || !o.geometry.index) return;
      for (let a = o; a && a !== root; a = a.parent) if (a.userData.keep) return;
      const g = o.geometry.clone().applyMatrix4(_m.multiplyMatrices(inv, o.matrixWorld));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.normal || !g.attributes.uv) return;
      (groups.get(o.material) || groups.set(o.material, []).get(o.material)).push(g); done.push(o);
    });
    for (const o of done) o.parent.remove(o);
    for (const [mt, gs] of groups) { const g = mergeGeometries(gs); if (g) root.add(new THREE.Mesh(g, mt)); }
  }
  let chest = null, rat = null;
  function place() {
    const lanHall = [], lanCor = [];
    const r = rng(11);
    // the feast: plates and goblets along both sides of each table, and down the middle candles, bowls of fruit, jugs,
    // pots, bread and roasts
    const plates = [], goblets = [], bowls = [], apples = [], poms = [], jugs = [], pots = [], loaves = [], roasts = [];
    for (const [x, z0, z1] of tables) {
      for (let z = z0 + 0.45; z < z1 - 0.3; z += 0.72) for (const sx of [-1, 1]) {
        plates.push([x + sx * 0.3, 0.82, z]);
        if (r() < 0.75) goblets.push([x + sx * 0.36, 0.82, z + 0.26, r() * 6]);
        if (r() < 0.3) apples.push([x + sx * 0.3, 0.83, z + (r() - 0.5) * 0.06, r() * 6]);
      }
      let k = 0;
      for (let z = z0 + 0.8; z < z1 - 0.5; z += 0.95, k++) {
        const kind = k % 5;
        if (kind === 0) { for (const dz of [-0.08, 0.08]) candleSpots.push([x + (r() - 0.5) * 0.1, 0.82 + 0.11, z + dz]); }
        else if (kind === 1) { bowls.push([x, 0.82, z, r() * 6]); for (let i = 0; i < 3; i++) (i === 1 ? poms : apples).push([x + (r() - 0.5) * 0.12, 0.86, z + (r() - 0.5) * 0.12, r() * 6]); }
        else if (kind === 2) jugs.push([x, 0.82, z, r() * 6]);
        else if (kind === 3) roasts.push([x, 0.82, z]);
        else { loaves.push([x - 0.05, 0.82, z]); pots.push([x + 0.12, 0.82, z + 0.25, r() * 6]); }
      }
    }
    many('carved_wooden_plate', 0.03, plates);
    many('brass_goblets', 0.16, goblets);
    many('wooden_bowl_01', 0.08, bowls);
    many('food_apple_01', 0.075, apples);
    many('food_pomegranate_01', 0.09, poms);
    many('jug_01', 0.22, jugs);
    many('brass_pot_01', 0.2, pots);
    inst(hall, new THREE.SphereGeometry(0.12, 6, 3), lam({ color: 0xb27a3a }), loaves.map(([x, y, z]) => [x, y + 0.05, z, 0.3, 1, 0.55, 1.6]));
    inst(hall, new THREE.SphereGeometry(0.16, 6, 4), lam({ color: 0x7a3a1c }), roasts.map(([x, y, z]) => [x, y + 0.1, z, 0.8, 1.2, 0.75, 0.9]));
    many('carved_wooden_plate', 0.03, roasts.map(([x, y, z]) => [x, y, z]).map(([x, y, z]) => [x, y, z, 0]));

    // the dais: the jarl's table with candelabra, cups and a chart of the planet
    const jt = new THREE.Group(); jt.position.set(2.7, 0.6, 13.6); hall.add(jt);
    bx(jt, 1.6, 0.08, 0.8, topM, 0, 0.78, 0); for (const sx of [-0.7, 0.7]) for (const sz2 of [-0.32, 0.32]) bx(jt, 0.08, 0.74, 0.08, darkWoodM, sx, 0.37, sz2);
    prop('brass_candleholders', 0.55, [0.1, 0.82, 0.12], 0, jt);
    many('brass_goblets', 0.16, [[-0.5, 0.82, -0.15, 0.4]], jt);
    candleSpots.push([2.7 - 0.35, 0.6 + 0.82 + 0.11, 13.6 + 0.2]);
    prop('folding_wooden_stool', 0.5, [-2.7, 0.6, 13.4], 0.5);

    // the great door at the south end, with lanterns either side
    prop('large_castle_door', 3.6, [0, 0, -HL + 0.2], 0);
    for (const s of [-1, 1]) { lanHall.push([s * 1.6, 2.6, -HL + 0.35]); glowAt(hall, s * 1.6, 2.6 + 0.17, -HL + 0.35); bx(hall, 0.06, 0.06, 0.3, iron, s * 1.6, 3.05, -HL + 0.2); }

    // shields and lanterns on the pillars, on the faces toward the tables
    pillars.forEach(([x, z, s], i) => {
      const fx = x - s * 0.36;
      if (i % 2 === 0) roundShield(hall, x - s * 0.36, 1.75, z, -s * Math.PI / 2, i, 0.42);
      const lz = z + (i % 2 ? 0 : 0.0), ly = 2.55;
      bx(hall, 0.36, 0.05, 0.05, iron, x - s * 0.5, ly + 0.5, lz);
      lanHall.push([x - s * 0.66, ly, lz]);
      glowAt(hall, x - s * 0.66, ly + 0.17, lz);
      void fx;
    });

    // the side aisles under the balconies: stores, racks, shelves, chests, trophies, hanging lanterns
    const W = (s) => s * (HW - 0.45);   // against the side wall
    for (const s of [-1, 1]) {
      for (const z of [-10, -6, 2, 6, 10, ...(s > 0 ? [-2] : [])]) trophy(hall, s * (HW - 0.02), 2.55, z, -s * Math.PI / 2);
      for (const z of [-10, -6, -2, 2, 6, 10]) if (s > 0 || z !== ARCH_Z) { prop('lantern_chandelier_01', 0.7, [s * 6.5, BAL - 0.95, z], 0); glowAt(hall, s * 6.5, BAL - 0.65, z, 1.2); }
    }
    // west: barrels and sacks, a weapon rack, a shelf and a dresser by the arch, a spinning wheel, the chest
    many('wine_barrel_01', 0.95, [[W(-1), 0, -12.1, 0.3], [W(-1), 0, -11.2, 1.2], [W(-1) + 0.85, 0, -11.7, 2.1], [W(-1) + 0.1, 0.95, -11.65, 0.7]]);
    sack(hall, -6.2, -10.3); sack(hall, -6.6, -9.7, 0.85); sack(hall, -5.9, -9.5, 0.75);
    prop('wooden_crate_02', 0.46, [-7.3, 0, -9.2], Math.PI / 2);
    rack(hall, -HW + 0.05, -6, Math.PI / 2);
    roundShield(hall, -HW + 0.08, 2.1, -7.4, Math.PI / 2, 1, 0.45);
    const shelfW = prop('wooden_bookshelf_worn', 2.05, [-HW + 0.35, 0, 0.9], Math.PI / 2); if (shelfW) books(shelfW, 1.37, 2.05, rng(3));
    prop('WoodenTable_03', 0.83, [-HW + 0.32, 0, 2.6], Math.PI / 2);
    prop('horse_statue_01', 0.32, [-HW + 0.35, 0.83, 2.2], Math.PI / 2);
    candleSpots.push([-HW + 0.35, 0.83 + 0.11, 3.0]);
    prop('spinning_wheel_01', 1.0, [-6.6, 0, 5.8], 1.0);
    prop('wooden_bucket_01', 0.42, [-7.4, 0, 6.9], 0); prop('folding_wooden_stool', 0.45, [-6.0, 0, 6.6], 0.4);
    many('wooden_crate_01', 0.38, [[-7.4, 0, 8.4, Math.PI / 2], [-7.4, 0.38, 8.4, Math.PI / 2 + 0.1]]);
    chest = prop('treasure_chest', 0.6, [-7.2, 0, 10.3], Math.PI / 2);
    many('wine_barrel_01', 0.95, [[W(-1), 0, 11.6, 0.4], [W(-1) + 0.8, 0, 12.2, 1.6]]);
    // east: crates and sacks, a settle under a shield, shelves, a weapon rack, a dresser, a statue, barrels and stools
    many('wooden_crate_01', 0.38, [[7.4, 0, -11.8, -Math.PI / 2], [7.4, 0.38, -11.8, -Math.PI / 2 - 0.08], [7.4, 0, -11.0, -Math.PI / 2]]);
    prop('wooden_crate_02', 0.46, [6.5, 0, -11.6], 0.3);
    sack(hall, 6.4, -10.2); sack(hall, 7.1, -9.6, 0.9);
    prop('wooden_bucket_01', 0.42, [6.2, 0, -9.3], 0);
    prop('painted_wooden_bench', 0.9, [HW - 0.35, 0, -6], -Math.PI / 2);
    roundShield(hall, HW - 0.08, 2.0, -6, -Math.PI / 2, 2, 0.45);
    for (const z of [-3.2, -1.7]) { const sh = prop('wooden_bookshelf_worn', 2.05, [HW - 0.35, 0, z], -Math.PI / 2); if (sh) books(sh, 1.37, 2.05, rng(Math.round(z * 10))); }
    rack(hall, HW - 0.05, 2, -Math.PI / 2);
    many('wine_barrel_01', 0.95, [[W(1), 0, 3.4, 0.2], [W(1) - 0.85, 0, 3.6, 1.4]]);
    prop('WoodenTable_03', 0.83, [HW - 0.32, 0, 6], -Math.PI / 2);
    many('jug_01', 0.22, [[HW - 0.35, 0.83, 5.7, 2]]); many('wooden_bowl_01', 0.08, [[HW - 0.35, 0.83, 6.3, 0]]);
    candleSpots.push([HW - 0.35, 0.83 + 0.11, 6.0]);
    prop('gothic_statue', 1.7, [HW - 0.85, 0, 10], -Math.PI / 2);
    many('folding_wooden_stool', 0.45, [[6.0, 0, 8.4, 0.3], [6.0, 0, 11.8, 1.2]]);
    many('brass_pot_01', 0.3, [[7.5, 0, 12.4, 0], [7.2, 0, 12.8, 1]]);
    // the corridor's start: a lantern in the arch
    lanHall.push([-HW - 0.3, COR_H - 0.95, ARCH_Z]); glowAt(hall, -HW - 0.3, COR_H - 0.95 + 0.17, ARCH_Z);

    // candles (all the table, dresser and chandelier ones at once)
    inst(hall, new THREE.CylinderGeometry(0.03, 0.035, 0.2, 6), candleM, candleSpots.map(([x, y, z]) => [x, y - 0.0, z]));
    inst(hall, new THREE.BoxGeometry(0.03, 0.06, 0.03), flameM, candleSpots.map(([x, y, z]) => [x, y + 0.14, z]));

    // ---- the corridor's dressing: something on the wall opposite each door
    doors.forEach((d, i) => {
      const s = -d.side, x = d.x, wz = s * (COR_W - 0.02), ry = s > 0 ? Math.PI : 0;   // ry turns a +z-facing thing to face the corridor
      switch (i % 8) {
        case 0: case 7: { const k = knight(STRIPES[i % 4]); k.position.set(x, 0, s * (COR_W - 0.4)); k.rotation.y = ry; cor.add(k); knights.push(k); break; }
        case 1: { const b = plane(0.9, 1.9, lam({ map: bannerTex(STRIPES[i % 4]), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); b.position.set(x, 2.15, wz - s * 0.03); b.rotation.y = ry; b.userData.sway = i; b.userData.keep = true; cor.add(b); banners.push(b); prop('painted_wooden_bench', 0.85, [x, 0, s * (COR_W - 0.32)], ry, cor); break; }
        case 2: { prop('WoodenTable_03', 0.83, [x, 0, s * (COR_W - 0.3)], ry, cor); prop('horse_statue_01', 0.3, [x - 0.3, 0.83, s * (COR_W - 0.3)], ry, cor); glowAt(cor, x + 0.3, 0.83 + 0.25, s * (COR_W - 0.3), 0.5); inst(cor, new THREE.CylinderGeometry(0.03, 0.035, 0.2, 6), candleM, [[x + 0.3, 0.93, s * (COR_W - 0.3)]]); break; }
        case 3: rack(cor, x, wz, ry); break;
        case 4: { many('wine_barrel_01', 0.9, [[x - 0.45, 0, s * (COR_W - 0.42), 0.3], [x + 0.45, 0, s * (COR_W - 0.42), 1.3]], cor); sack(cor, x + 1.1, s * (COR_W - 0.35), 0.8); break; }
        case 5: { const sh = prop('wooden_bookshelf_worn', 2.05, [x, 0, s * (COR_W - 0.32)], ry, cor); if (sh) books(sh, 1.37, 2.05, rng(i)); break; }
        case 6: { trophy(cor, x, 2.1, wz, ry); prop('wooden_crate_02', 0.46, [x - 0.5, 0, s * (COR_W - 0.35)], ry, cor); prop('wooden_bucket_01', 0.4, [x + 0.4, 0, s * (COR_W - 0.3)], 0, cor); break; }
        default: break;
      }
      // a shield beside every door
      roundShield(cor, x - 1.15, 1.65, d.side * (COR_W - 0.04), d.side > 0 ? Math.PI : 0, i, 0.36);
    });
    rat = prop('street_rat', 0.12, [0, 0, 0], 0, scene); if (rat) rat.visible = false;
    for (let x = COR_X0 - 2.3, i = 0; x > COR_X0 - COR_LEN + 6; x -= DOOR_GAP, i++) {
      const s = i % 2 ? 1 : -1, z = s * (COR_W - 0.32);
      lanCor.push([x, 2.0, z]);
      bx(cor, 0.06, 0.06, 0.3, iron, x, 2.45, s * (COR_W - 0.15));
      glowAt(cor, x, 2.17, z);
    }
    many('Lantern_01', 0.42, lanHall); many('Lantern_01', 0.42, lanCor, cor);
    bake(hall); bake(cor);
    kick();
  }
  // the nearest lanterns get real lights; the rest only glow
  const lamps = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffb468, 5, 0, 1.9); scene.add(l); return l; });

  // the eyes at the dark end of the corridor (a secret)
  const eyes = new THREE.Group(); eyes.userData.keep = true; eyes.position.set(COR_X0 - COR_LEN + 1.8, 1.3, 0.4); cor.add(eyes);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffc040, fog: false });
  for (const s of [-1, 1]) { const e = box(0.06, 0.03, 0.01, eyeM); e.position.set(0, 0, s * 0.09); e.rotation.y = Math.PI / 2; eyes.add(e); }

  // ---- camera on rails, driven by the scroll
  const cam = new THREE.PerspectiveCamera(62, 1, 0.05, 140);
  let W = 1, H = 1, progress = 0, target = 0;
  const mouse = [0, 0], mTarget = [0, 0];
  addEventListener('pointermove', (e) => { mTarget[0] = (e.clientX / innerWidth) * 2 - 1; mTarget[1] = (e.clientY / innerHeight) * 2 - 1; });
  const buf = new THREE.Vector2();
  function size() {
    const [bw, bh, w, h] = fitPixels(canvas);
    if (w === W && h === H && buf.x === bw && buf.y === bh) return;
    W = w; H = h; renderer.setPixelRatio(1); renderer.setSize(bw, bh, false); buf.set(bw, bh); snap.value.copy(buf);
    cam.aspect = w / h; cam.fov = w < h ? 78 : 62; cam.updateProjectionMatrix();
  }
  const pos = V(0, 0, 0), look = V(0, 0, 0), tmp = V(0, 0, 0);
  let focus = null, focusK = 0;  // a door being entered: the camera steps up to it
  const END_X = COR_X0 - COR_LEN + 9;
  // (world coordinates: the hall's z is shifted by HZ)
  const START = [0, -HL + HZ + 1.7], NEAR_FIRE = [0, -3.0], TURN = [-0.6, 0], ARCH_IN = [-6.2, 0];
  const THRONE = V(0, 2.3, HL + HZ), CORRIDOR = V(-24, 1.55, 0);
  function rail(t, time) {
    // 0 .. 0.3: up the hall toward the fire and the throne; 0.26 .. 0.44: turn left between the tables to the arch;
    // 0.42 .. 1: down the corridor
    const a = smooth(0, 0.3, t), b = smooth(0.26, 0.44, t), c = smooth(0.42, 1, t);
    pos.set(0, mix(EYE + 0.15, EYE, a), mix(START[1], NEAR_FIRE[1], a));
    look.copy(THRONE); look.y = mix(2.6, 2.0, a);
    if (b > 0) {
      const u = 1 - b;
      pos.x = u * u * NEAR_FIRE[0] + 2 * u * b * TURN[0] + b * b * ARCH_IN[0];
      pos.z = u * u * NEAR_FIRE[1] + 2 * u * b * TURN[1] + b * b * ARCH_IN[1];
      look.lerp(CORRIDOR, smooth(0, 0.8, b));
    }
    if (c > 0) { pos.x = mix(ARCH_IN[0], END_X, c); pos.z = 0; look.set(pos.x - 6, 1.55, 0); }
    const walked = Math.abs(pos.x) + Math.abs(pos.z - START[1]);
    pos.y += Math.sin(walked * 3.1) * 0.035 * (1 - smooth(0.98, 1, t)) * smooth(0, 0.02, t) + Math.sin(time * 0.6) * 0.008;
  }
  const qLook = new THREE.Quaternion(), qDoor = new THREE.Quaternion(), mtx = new THREE.Matrix4();
  const dPos = V(0, 0, 0), dLook = V(0, 0, 0);
  function placeCamera(time) {
    rail(progress, time);
    // look a little toward the pointer
    const yaw = -mouse[0] * 0.28, pitch = -mouse[1] * 0.14;
    tmp.copy(look).sub(pos);
    tmp.applyAxisAngle(UP, yaw); tmp.y += pitch * tmp.length();
    look.copy(pos).add(tmp);
    cam.position.copy(pos);
    qLook.setFromRotationMatrix(mtx.lookAt(pos, look, UP));
    if (focus && focusK > 0) {
      // step up to the door, square on, then a little through it
      const d = focus, k = focusK;
      d.g.localToWorld(dPos.set(0, EYE, mix(2.2, 0.9, smooth(0.5, 1, k))));
      d.g.localToWorld(dLook.set(0, 1.35, 0));
      cam.position.lerp(dPos, smooth(0, 0.6, k));
      qDoor.setFromRotationMatrix(mtx.lookAt(cam.position, dLook, UP));
      qLook.slerp(qDoor, smooth(0, 0.5, k));
    }
    cam.quaternion.copy(qLook);
    cam.updateMatrixWorld(true);
  }
  // the four nearest lantern flames light the scene; the fire, braziers and chandeliers flicker
  function lights(time) {
    const p = cam.position;
    const near = anchors.map((a) => [a.distanceToSquared(p), a]).sort((u, v) => u[0] - v[0]).slice(0, lamps.length);
    lamps.forEach((l, i) => { const a = near[i]?.[1]; l.visible = !!a; if (a) { l.position.copy(a); l.intensity = 6 + Math.sin(time * 9 + i * 2.1) * 0.5 + Math.sin(time * 23 + i) * 0.2; } });
    fireLight.intensity = 26 + Math.sin(time * 7) * 2.6 + Math.sin(time * 17.3) * 1.8;
    braziers.forEach((l, i) => { l.intensity = 7 + Math.sin(time * 8 + i * 3) * 0.8; });
    chandLights.forEach((l, i) => { l.intensity = 9 + Math.sin(time * 5 + i) * 0.4; });
    scene.fog.density = mix(0.026, 0.05, smooth(0.38, 0.55, progress));
  }

  // ---- secrets
  const found = new Set();
  const secret = (id, text) => { if (found.has(id)) return; found.add(id); onSecret?.(id, text, found.size); };
  let knightLook = 0, chestGlow = 0, eyesGone = 0, ratRun = -1, ratNext = 4;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = (o) => o && ray.intersectObject(o, true).length > 0;
    if (hit(chest)) { chestGlow = 1; secret('chest', 'The chest is full of placeholder gold.'); }
    else if (knights.some((k) => hit(k))) { knightLook = 1; secret('knight', 'The knight turns to look at you. Then pretends it did not.'); }
    else if (rat?.visible && hit(rat)) { secret('rat', 'A castle rat. It has seen every piece already.'); ratRun = Math.min(ratRun, 0.9); }
    else if (eyes.visible && hit(eyes)) { eyesGone = 1; secret('eyes', 'Whatever was down there blinks, and is gone.'); }
  });
  const sparks = [];
  const sparkM = new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false });
  for (let i = 0; i < 18; i++) { const s = box(0.03, 0.03, 0.03, sparkM); s.visible = false; scene.add(s); sparks.push({ s, v: V(0, 0, 0), life: 0 }); }

  // ---- doors: where each one is on screen (for the page's buttons), and entering
  const corners = [[-DW / 2, 0], [DW / 2, 0], [-DW / 2, DH], [DW / 2, DH]].map(([x, y]) => V(x, y, 0.06));
  const v = V(0, 0, 0);
  function doorRects() {
    return doors.map((d) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = false;
      for (const c of corners) {
        d.g.localToWorld(v.copy(c)); v.project(cam);
        if (v.z > 1) behind = true;
        x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
      }
      const dist = cam.position.distanceTo(d.g.position);
      const rect = { left: (x0 + 1) / 2 * W, right: (x1 + 1) / 2 * W, top: (1 - y1) / 2 * H, bottom: (1 - y0) / 2 * H };
      return { id: d.p.id, rect, show: !behind && dist < 14 && rect.right > 0 && rect.left < W && rect.right - rect.left > 8 };
    });
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, t0 = performance.now(), last = t0, visible = true, onRects = null;
  const chestWorld = V(0, 0, 0);
  function frame(now) {
    raf = 0;
    size();
    const time = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
    progress += (target - progress) * (reduce || SNAP ? 1 : 0.1);
    mouse[0] += (mTarget[0] - mouse[0]) * 0.05; mouse[1] += (mTarget[1] - mouse[1]) * 0.05;
    for (const d of doors) {
      d.open += (d.want - d.open) * Math.min(1, dt * (d.want > d.open ? 3.2 : 5));
      d.hinge.rotation.y = d.open * 1.7;
      d.light.intensity = d.open * 6;
    }
    if (focus) focusK = Math.min(1, focusK + dt / (reduce ? 0.01 : 1.1)); else focusK = Math.max(0, focusK - dt / 0.6);
    placeCamera(time);
    lights(time);
    // fire frames, embers, dust, banner sway, the knight's glance, the chest's sparks, the eyes' blink, the rat's run
    const fr = Math.floor(time * 10);
    fires.forEach(([m, ph]) => { m.material.map.offset.x = ((fr + ph) % 8) / 8; m.lookAt(cam.position.x, m.getWorldPosition(v).y, cam.position.z); });
    for (let i = 0; i < EMB; i++) {
      const k = (embV[i] + time * (0.12 + (i % 5) * 0.02)) % 1, a = i * 2.39;
      embPos.set([Math.cos(a) * (0.2 + k * 0.6) + Math.sin(time + i) * 0.1, 0.5 + k * 2.6, Math.sin(a) * (0.2 + k * 0.6)], i * 3);
    }
    embGeo.attributes.position.needsUpdate = true;
    dust.position.y = Math.sin(time * 0.13) * 0.25; dust.rotation.y = Math.sin(time * 0.05) * 0.02;
    banners.forEach((o, i) => { o.rotation.z = Math.sin(time * 0.7 + (o.userData.sway ?? i)) * 0.02; });
    knightLook = Math.max(0, knightLook - dt * 0.18);
    knights.forEach((k, i) => { const h = k.userData.head; h.rotation.y = knightLook > 0 ? Math.sin(Math.min(1, knightLook * 3) * Math.PI / 2) * (i % 2 ? -0.7 : 0.7) : 0; });
    if (chestGlow > 0) {
      if (chestGlow === 1 && chest) { chest.getWorldPosition(chestWorld); sparks.forEach((sp) => { sp.life = 1; sp.s.visible = true; sp.s.position.copy(chestWorld).add(v.set(0, 0.55, 0)); sp.v.set((Math.random() - 0.5) * 2, 2 + Math.random() * 2, (Math.random() - 0.5) * 2); }); }
      chestGlow = Math.max(0, chestGlow - dt * 0.5);
    }
    sparks.forEach((sp) => { if (sp.life <= 0) return; sp.life -= dt * 0.8; sp.v.y -= 6 * dt; sp.s.position.addScaledVector(sp.v, dt); if (sp.life <= 0 || sp.s.position.y < 0) sp.s.visible = false; });
    if (eyesGone > 0) { eyesGone = Math.min(2, eyesGone + dt); eyes.visible = eyesGone < 1.6; }
    else eyes.visible = (time % 4.3) > 0.18 && (time % 4.3) < 4.0 || (time % 4.3) < 0.1;
    if (rat) {
      // every so often, when you are in the corridor, a rat runs across in front of you
      ratNext -= dt;
      if (ratRun < 0 && ratNext < 0 && progress > 0.46 && progress < 0.95) { ratRun = 0; rat.userData.x = cam.position.x - 4.5; rat.userData.dir = Math.random() < 0.5 ? 1 : -1; }
      if (ratRun >= 0) {
        ratRun += dt * 0.55;
        const k = ratRun, z = rat.userData.dir * mix(-COR_W + 0.3, COR_W - 0.3, k);
        rat.visible = true; rat.position.set(rat.userData.x + Math.sin(k * 9) * 0.05, 0, z); rat.rotation.y = rat.userData.dir > 0 ? 0 : Math.PI;
        if (ratRun >= 1) { ratRun = -1; rat.visible = false; ratNext = 9 + Math.random() * 8; }
      }
    }
    renderer.render(scene, cam);
    onRects?.(doorRects());
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', kick);
  // the canvas fades in once the props and textures are in, so nobody sees a black hall
  Promise.race([Promise.all([loaded, texDone]), new Promise((r) => setTimeout(r, 9000))]).then(() => { canvas.classList.add('lit'); kick(); });
  document.fonts?.ready.then(() => { doors.forEach((d) => { const s = d.g.children.find((o) => o.geometry?.parameters?.height === 0.36); if (s) { s.material.map = signTex(d.p); s.material.needsUpdate = true; } }); kick(); });
  kick();

  return {
    loaded,
    // scroll progress through the castle, 0..1
    scroll(p) { target = Math.min(1, Math.max(0, p)); kick(); },
    // the page's door buttons follow the doors
    onDoorRects(fn) { onRects = fn; kick(); },
    // walk up to a door and open it (resolves when the doorway fills the view); shut() steps back
    enter(id) {
      const d = doors.find((x) => x.p.id === id); if (!d) return Promise.resolve();
      focus = d; focusK = 0; d.want = 1; kick();
      return new Promise((done) => setTimeout(done, reduce ? 0 : 1000));
    },
    shut() { if (focus) focus.want = 0; focus = null; kick(); },
    // the door's rect on screen now (for the page's grow animation)
    rectOf(id) { return doorRects().find((r) => r.id === id)?.rect; },
    found: () => found.size,
  };
}
