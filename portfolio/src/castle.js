// The castle (three.js, drawn like a PS1 game: see psx.js). "Yeah" on the laptop warps you here.
// - Scrolling walks you through it on rails: a warm great hall first (a fire, rugs, a spruce, two suits of armour, banners in
//   the four stripe colours, a chandelier, a window onto the ringed planet), then a turn into a long corridor lit by
//   lanterns, with a door for each piece, that runs on into the dark.
// - A door opens when you pick it (main.js lays a real button over each one): the camera steps up, the door swings, and
//   the piece's page grows out of the doorway. Closing it steps you back to where you stood.
// - Four secrets hide in it (a chest, a knight, a rat, something in the dark). Clicking one counts it.
// Props: Poly Haven (CC0) models and textures, cut down to PS1 size (portfolio/tools/castle-props.md); the rest is built here.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { psxScale, fitPixels } from './psx.js';
import { psxMat, crunch } from './psx3.js';

const SNAP = /[?&]snap\b/.test(location.search);
const AREA_HEX = { interfaces: 0x2c4c7c, brands: 0xd4ac64, motion: 0xe46434, games: 0xcc2434 };
const AREA_CSS = { interfaces: '#2c4c7c', brands: '#d4ac64', motion: '#e46434', games: '#cc2434' };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// the plan (m): the hall is 10 x 10 around the origin, the fireplace on its north wall (+z), the corridor leaves through
// an arch in its west wall (-x) and runs to the dark
const HALL = 5, HALL_H = 6.2;
const COR_W = 1.7, COR_H = 4.2, COR_X0 = -HALL, DOOR0 = -9, DOOR_GAP = 4.6, COR_LEN = 58;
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
// a rug in the stripe colours: a border of little diamonds round a field with a medallion
function rugTex(field, edge) {
  const [c, x] = canvas2d(48, 72);
  x.fillStyle = field; x.fillRect(0, 0, 48, 72);
  x.fillStyle = edge; x.fillRect(0, 0, 48, 6); x.fillRect(0, 66, 48, 6); x.fillRect(0, 0, 6, 72); x.fillRect(42, 0, 6, 72);
  x.fillStyle = '#e4e0d2';
  for (let i = 3; i < 48; i += 6) { x.fillRect(i, 2, 2, 2); x.fillRect(i, 68, 2, 2); }
  for (let j = 3; j < 72; j += 6) { x.fillRect(2, j, 2, 2); x.fillRect(44, j, 2, 2); }
  const md = (cx, cy, r, col) => { x.fillStyle = col; for (let k = -r; k <= r; k++) x.fillRect(cx - (r - Math.abs(k)), cy + k, 2 * (r - Math.abs(k)) + 1, 1); };
  md(24, 36, 14, edge); md(24, 36, 9, '#d4ac64'); md(24, 36, 4, field);
  md(13, 16, 4, edge); md(35, 16, 4, edge); md(13, 56, 4, edge); md(35, 56, 4, edge);
  // wear
  for (let i = 0; i < 160; i++) { x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect((Math.random() * 48) | 0, (Math.random() * 72) | 0, 1, 1); }
  return pixTex(c);
}
// a banner: the stripe colour, a gold border, and the ringed planet as its charge
function bannerTex(col) {
  const [c, x] = canvas2d(32, 64);
  x.fillStyle = col; x.fillRect(0, 0, 32, 64);
  x.fillStyle = '#d4ac64'; x.fillRect(0, 0, 32, 3); x.fillRect(0, 0, 2, 56); x.fillRect(30, 0, 2, 56);
  // swallowtail
  x.clearRect(10, 56, 12, 8); for (let k = 0; k < 8; k++) x.clearRect(16 - k, 56 + k, 2 * k, 1);
  x.fillStyle = '#e4e0d2'; x.beginPath(); x.arc(16, 26, 6, 0, 7); x.fill();
  x.fillStyle = col; x.fillRect(10, 26, 12, 1);
  x.strokeStyle = '#e4e0d2'; x.lineWidth = 1; x.beginPath(); x.ellipse(16, 26, 11, 3, -0.4, 0, 7); x.stroke();
  const t = pixTex(c); return t;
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
// the window: night over the sea, with the ringed planet low in it
function windowTex() {
  const [c, x] = canvas2d(32, 56);
  const g = x.createLinearGradient(0, 0, 0, 56); g.addColorStop(0, '#0b1430'); g.addColorStop(0.7, '#2c3f6a'); g.addColorStop(0.72, '#141c2c'); g.addColorStop(1, '#0a0f18');
  x.fillStyle = g; x.fillRect(0, 0, 32, 56);
  for (let i = 0; i < 26; i++) { x.fillStyle = Math.random() < 0.5 ? '#e4e0d2' : '#8fb0e0'; x.fillRect((Math.random() * 32) | 0, (Math.random() * 34) | 0, 1, 1); }
  x.fillStyle = '#d98a5a'; x.beginPath(); x.arc(20, 37, 9, Math.PI, 0); x.fill();
  x.strokeStyle = '#e4c79a'; x.beginPath(); x.ellipse(20, 35, 15, 3, -0.25, Math.PI * 0.95, Math.PI * 2.05); x.stroke();
  // lead lines of the glazing
  x.fillStyle = '#16110c'; x.fillRect(15, 0, 2, 56); x.fillRect(0, 27, 32, 2);
  return pixTex(c);
}

export async function createCastle(canvas, { doors: list = [], onSecret } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false }); } catch { return null; }
  renderer.setClearColor(0x0b0705, 1);
  const snap = { value: new THREE.Vector2(320, 240) };
  const P = (mt, o) => psxMat(mt, snap, o);
  const lam = (o) => P(new THREE.MeshLambertMaterial(o));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0705);
  scene.fog = new THREE.FogExp2(0x0b0705, 0.055);
  scene.add(new THREE.HemisphereLight(0x5a6688, 0x1a1008, 0.75));   // cool shadows, so the warm lights read warm

  // ---- textures (Poly Haven, crunched to 128 px)
  const tl = new THREE.TextureLoader();
  const tex = (n, rep) => {
    const t = tl.load(new URL(`./castle/${n}.webp`, document.baseURI).href, () => kick());
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
  };
  const stone = (w, h) => lam({ map: tex('castle_wall_slates', [w / 2.2, h / 2.2]), color: 0xa49c94 });
  // big surfaces are cut into ~1.5 m tiles, as PS1 games did, so their textures bend only a little (affine mapping)
  const plane = (w, h, mt) => new THREE.Mesh(new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / 1.5)), Math.max(1, Math.round(h / 1.5))), mt);
  const box = (w, h, d, mt) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt);

  // ---- the hall
  const hall = new THREE.Group(); scene.add(hall);
  const floor = plane(HALL * 2, HALL * 2, lam({ map: tex('dark_wooden_planks', [3, 3]), color: 0xd0a070 }));
  floor.rotation.x = -Math.PI / 2; hall.add(floor);
  const ceil = plane(HALL * 2, HALL * 2, lam({ map: tex('dark_wooden_planks', [3, 3]), color: 0x6a4a30 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = HALL_H; hall.add(ceil);
  const beamM = lam({ map: tex('brown_planks_04', [1, 4]), color: 0x8a5a36 });
  for (let i = -3; i <= 3; i += 2) { const b = box(HALL * 2, 0.35, 0.3, beamM); b.position.set(0, HALL_H - 0.18, i * 1.4); hall.add(b); }
  // walls: north (fireplace), south, east; the west wall has the arch into the corridor
  const wall = (w, x, z, ry) => { const m = plane(w, HALL_H, stone(w, HALL_H)); m.position.set(x, HALL_H / 2, z); m.rotation.y = ry; hall.add(m); return m; };
  wall(HALL * 2, 0, HALL, Math.PI); wall(HALL * 2, 0, -HALL, 0); wall(HALL * 2, HALL, 0, -Math.PI / 2);
  const side = HALL - COR_W / 2;
  wall(side, -HALL, -(COR_W / 2 + side / 2), Math.PI / 2); wall(side, -HALL, COR_W / 2 + side / 2, Math.PI / 2);
  const lintel = plane(COR_W, HALL_H - COR_H, stone(COR_W, HALL_H - COR_H)); lintel.position.set(-HALL, COR_H + (HALL_H - COR_H) / 2, 0); lintel.rotation.y = Math.PI / 2; hall.add(lintel);
  const archM = lam({ map: tex('castle_wall_slates', [0.5, 2]), color: 0x9a8a78 });
  for (const s of [-1, 1]) { const j = box(0.35, COR_H, 0.35, archM); j.position.set(-HALL + 0.1, COR_H / 2, s * (COR_W / 2 + 0.12)); hall.add(j); }
  const archTop = box(0.35, 0.4, COR_W + 0.6, archM); archTop.position.set(-HALL + 0.1, COR_H + 0.1, 0); hall.add(archTop);

  // the fireplace: a stone surround and hearth, a dark firebox, logs, the fire, a mantel with a spruce garland
  const fpM = lam({ map: tex('castle_wall_slates', [1.2, 1]), color: 0xb0a090 });
  const fp = new THREE.Group(); fp.position.set(0, 0, HALL - 0.45); hall.add(fp);
  const jambL = box(0.55, 1.6, 0.8, fpM); jambL.position.set(-1.05, 0.8, 0); fp.add(jambL);
  const jambR = jambL.clone(); jambR.position.x = 1.05; fp.add(jambR);
  const hood = box(2.9, 2.6, 0.6, fpM); hood.position.set(0, 3.3, 0.1); fp.add(hood);
  const mantel = box(3.0, 0.16, 0.95, lam({ map: tex('brown_planks_04', [2, 1]), color: 0x7a4a2a })); mantel.position.set(0, 1.68, -0.05); fp.add(mantel);
  const back = box(1.6, 1.6, 0.1, lam({ color: 0x120a06 })); back.position.set(0, 0.8, 0.32); fp.add(back);
  const hearth = box(3.2, 0.12, 1.4, fpM); hearth.position.set(0, 0.06, -0.3); fp.add(hearth);
  const logM = lam({ color: 0x3a2214 });
  for (const [x, r] of [[-0.25, 0.3], [0.25, -0.35], [0, 0]]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.9, 6), logM); lg.rotation.set(Math.PI / 2 - 0.1, r, Math.PI / 2); lg.position.set(x * 0.6, 0.2 + (x === 0 ? 0.12 : 0), 0.05); fp.add(lg); }
  const fireT = fireTex(), fires = [];
  for (const [x, s, ph] of [[0, 1, 0], [-0.28, 0.75, 3], [0.3, 0.8, 5]]) {
    const ft = fireT.clone(); ft.repeat.set(1 / 8, 1);
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * s, 1.0 * s), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    fm.position.set(x, 0.25 + 0.5 * s, 0.0); fp.add(fm); fires.push([fm, ph]);
  }
  const fireLight = new THREE.PointLight(0xff9a40, 14, 0, 1.6); fireLight.position.set(0, 0.9, HALL - 1.1); scene.add(fireLight);
  // spruce garland along the mantel, with gold and red berries
  const sprM = lam({ color: 0x24402a }), sprD = lam({ color: 0x18301e });
  for (let i = 0; i < 13; i++) {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 5), i % 2 ? sprM : sprD);
    b.rotation.z = Math.PI / 2 + (i % 2 ? 0.4 : -0.4); b.position.set(-1.35 + i * 0.225, 1.82, -0.25); fp.add(b);
  }
  const berry = (c) => lam({ color: c, emissive: c, emissiveIntensity: 0.25 });
  for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 0), berry(i % 2 ? 0xd4ac64 : 0xcc2434)); s.position.set(-1.2 + i * 0.3, 1.8, -0.42); fp.add(s); }

  // rugs: one long rug from the arch, one before the fire
  const rug = (w, h, x, z, ry, field, edge) => { const r = plane(w, h, lam({ map: rugTex(field, edge) })); r.rotation.set(-Math.PI / 2, 0, ry); r.position.set(x, 0.01, z); hall.add(r); };
  rug(2.4, 3.4, 0, 2.4, Math.PI / 2, '#7a1e22', '#2c4c7c');
  rug(1.6, 3.2, -2.9, 0, Math.PI / 2, '#2c4c7c', '#e46434');

  // banners in the four stripe colours, on the east and south walls
  ['#2c4c7c', '#d4ac64', '#e46434', '#cc2434'].forEach((col, i) => {
    const b = plane(0.9, 1.8, lam({ map: bannerTex(col), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
    if (i < 2) { b.position.set(HALL - 0.05, 3.6, -1.6 + i * 3.2); b.rotation.y = -Math.PI / 2; }
    else { b.position.set(-1.6 + (i - 2) * 3.2, 3.6, -HALL + 0.05); }
    b.userData.sway = i; hall.add(b);
  });

  // the window onto the planet, east wall between the banners
  const win = plane(0.9, 1.6, new THREE.MeshBasicMaterial({ map: windowTex(), fog: false }));
  win.position.set(HALL - 0.04, 3.6, 0); win.rotation.y = -Math.PI / 2; hall.add(win);
  const sill = box(0.3, 0.1, 1.1, fpM); sill.position.set(HALL - 0.12, 2.75, 0); hall.add(sill);
  const moon = new THREE.PointLight(0x8fb0e0, 1.5, 0, 2); moon.position.set(HALL - 1, 3.4, 0); scene.add(moon);

  // a spruce in the north-east corner, decorated in the stripe colours, with a gold star
  const tree = new THREE.Group(); tree.position.set(3.6, 0, 3.4); hall.add(tree);
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.45, 8), lam({ map: tex('brown_planks_04', [1, 0.5]), color: 0x8a5a36 })); tub.position.y = 0.22; tree.add(tub);
  [[1.0, 1.2, 0.95], [0.8, 1.0, 1.65], [0.6, 0.9, 2.3], [0.38, 0.7, 2.85]].forEach(([r, h, y], i) => {
    const t = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), i % 2 ? sprD : sprM); t.position.y = y; t.rotation.y = i; tree.add(t);
  });
  const baubleC = [0x2c4c7c, 0xd4ac64, 0xe46434, 0xcc2434];
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, y = 0.75 + (i / 16) * 1.9, r = 0.95 - (y - 0.6) * 0.36;
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), berry(baubleC[i % 4])); s.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tree.add(s);
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: 0xffd27a })); star.position.y = 3.28; tree.add(star);

  // two suits of armour either side of the fire (one of them is a secret)
  const steel = P(new THREE.MeshPhongMaterial({ color: 0x9aa0a8, specular: 0xffe0b0, shininess: 40 }));
  const steelDark = P(new THREE.MeshPhongMaterial({ color: 0x4a4e55, specular: 0x806040, shininess: 20 }));
  function knight() {
    const k = new THREE.Group();
    const plinth = box(0.7, 0.2, 0.6, fpM); plinth.position.y = 0.1; k.add(plinth);
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.85, 6), steel); leg.position.set(s * 0.13, 0.65, 0); k.add(leg);
      const boot = box(0.16, 0.1, 0.28, steelDark); boot.position.set(s * 0.13, 0.25, 0.04); k.add(boot);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.62, 6), steel); arm.position.set(s * 0.34, 1.35, 0.02); arm.rotation.z = s * 0.12; k.add(arm);
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), steel); pauldron.position.set(s * 0.3, 1.66, 0); k.add(pauldron);
      const gaunt = box(0.1, 0.12, 0.1, steelDark); gaunt.position.set(s * 0.37, 1.0, 0.04); k.add(gaunt);
    }
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.3, 7), steelDark); skirt.position.y = 1.13; k.add(skirt);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.2, 0.6, 7), steel); torso.position.y = 1.55; k.add(torso);
    const head = new THREE.Group(); head.position.y = 2.0; k.add(head);
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.32, 7), steel); head.add(helm);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), steel); top.position.y = 0.16; head.add(top);
    const slit = box(0.22, 0.03, 0.04, new THREE.MeshBasicMaterial({ color: 0x050505 })); slit.position.set(0, 0.03, 0.15); head.add(slit);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 4), lam({ color: 0xcc2434 })); plume.position.set(0, 0.38, -0.04); plume.rotation.x = -0.4; head.add(plume);
    const sword = box(0.05, 1.1, 0.02, steel); sword.position.set(0, 0.85, 0.32); k.add(sword);
    const guard = box(0.32, 0.04, 0.04, steelDark); guard.position.set(0, 1.42, 0.32); k.add(guard);
    k.userData.head = head;
    return k;
  }
  const knights = [knight(), knight()];
  knights[0].position.set(-2.2, 0, HALL - 0.6); knights[1].position.set(2.2, 0, HALL - 0.6);
  knights.forEach((k) => { k.rotation.y = Math.PI; hall.add(k); });

  // ---- the corridor: stone, cobbles, beams, lanterns between the doors, and on into the dark
  const cor = new THREE.Group(); scene.add(cor);
  const cx = COR_X0 - COR_LEN / 2;
  const cFloor = plane(COR_LEN, COR_W, lam({ map: tex('cobblestone_floor_06', [COR_LEN / 2, COR_W / 2]), color: 0xb09a84 }));
  cFloor.rotation.x = -Math.PI / 2; cFloor.position.set(cx, 0, 0); cor.add(cFloor);
  const cCeil = plane(COR_LEN, COR_W, lam({ map: tex('dark_wooden_planks', [COR_LEN / 3, 1]), color: 0x5a3a24 }));
  cCeil.rotation.x = Math.PI / 2; cCeil.position.set(cx, COR_H, 0); cor.add(cCeil);
  for (const s of [-1, 1]) {
    const w = plane(COR_LEN, COR_H, stone(COR_LEN, COR_H)); w.position.set(cx, COR_H / 2, s * COR_W); w.rotation.y = s > 0 ? Math.PI : 0; cor.add(w);
  }
  for (let x = COR_X0 - 2.3; x > COR_X0 - COR_LEN; x -= DOOR_GAP) { const b = box(0.25, 0.3, COR_W * 2, beamM); b.position.set(x, COR_H - 0.15, 0); cor.add(b); }
  const far = plane(COR_W * 2, COR_H, lam({ color: 0x050302 })); far.position.set(COR_X0 - COR_LEN, COR_H / 2, 0); far.rotation.y = Math.PI / 2; cor.add(far);

  // doors: one per piece, alternating sides; each has a stone frame, a plank leaf on a hinge, iron straps, a ring, a sign,
  // and the piece's colour waiting behind it
  const doorFrame = lam({ map: tex('castle_wall_slates', [0.6, 1.4]), color: 0x8a7a68 });
  const leafM = lam({ map: tex('brown_planks_04', [1, 2]), color: 0x9a6038 });
  const iron = P(new THREE.MeshPhongMaterial({ color: 0x24201c, specular: 0x604028, shininess: 18 }));
  const DW = 1.2, DH = 2.35;
  const doors = list.map((p, i) => {
    const s = i % 2 ? 1 : -1, x = DOOR0 - Math.floor(i / 2) * DOOR_GAP * 2 - (i % 2) * DOOR_GAP;
    const g = new THREE.Group(); g.position.set(x, 0, s * (COR_W - 0.01)); g.rotation.y = s > 0 ? Math.PI : 0; cor.add(g);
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

  // lanterns: on brackets between the doors, both walls; the nearest few are real lights (see lights())
  const anchors = [];  // world positions of every flame
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffc070, fog: false });
  const haloT = (() => { const [c, x] = canvas2d(16, 16); const g = x.createRadialGradient(8, 8, 0, 8, 8, 8); g.addColorStop(0, 'rgba(255,200,120,0.9)'); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 16, 16); return pixTex(c); })();
  const haloM = new THREE.SpriteMaterial({ map: haloT, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
  // [x, side or z, kind]: corridor lanterns alternate walls; 'arch' hangs in the arch; 'hall' stands on a hall wall at z
  const lanternSpots = [];
  for (let x = COR_X0 - 2.3, i = 0; x > COR_X0 - COR_LEN + 6; x -= DOOR_GAP, i++) lanternSpots.push([x, i % 2 ? 1 : -1]);
  lanternSpots.push([-HALL + 0.4, 0, 'arch']);
  for (const [x, z] of [[HALL - 0.35, -0.8], [HALL - 0.35, 0.8], [-HALL + 0.35, -3.2], [-HALL + 0.35, 3.2]]) lanternSpots.push([x, z, 'hall']);

  // ---- props from Poly Haven (one bundle: id → GLB, base64; see voyage.js for why)
  const proto = {};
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
        o.material = lam({ map, color: m.color, transparent: m.transparent, alphaTest: m.alphaTest || (m.transparent ? 0.5 : 0), side: m.side });
      });
      proto[id] = g.scene;
    }
    place();
  }).catch((e) => console.error('castle props', e));
  // a copy of a prop, scaled to `h` m tall, standing on y = 0, centred
  const bb = new THREE.Box3(), sz = new THREE.Vector3(), ct = new THREE.Vector3();
  function prop(id, h, at, ry = 0, parent = scene) {
    if (!proto[id]) return null;
    const inner = proto[id].clone(true), o = new THREE.Group();
    bb.setFromObject(inner); bb.getSize(sz); bb.getCenter(ct);
    const k = h / sz.y; inner.scale.setScalar(k); inner.position.set(-ct.x * k, -bb.min.y * k, -ct.z * k);
    o.add(inner); o.position.set(...at); o.rotation.y = ry; parent.add(o);
    return o;
  }
  let chest = null, rat = null;
  function place() {
    prop('Rockingchair_01', 1.05, [-1.6, 0, 2.6], 2.4);
    prop('round_wooden_table_01', 0.75, [1.5, 0, 2.2], 0);
    prop('wine_barrel_01', 0.95, [-4.2, 0, 4.2], 0.4);
    prop('wine_barrel_01', 0.95, [-4.3, 0, 3.1], 1.1);
    prop('wooden_bookshelf_worn', 2.1, [HALL - 0.35, 0, -3.4], -Math.PI / 2);
    prop('kite_shield', 1.0, [0, 3.2, HALL - 0.72], Math.PI, scene)?.rotateX(-0.12);
    const axe = prop('wooden_axe', 0.9, [-0.9, 2.95, HALL - 0.75], Math.PI); axe?.rotateZ(0.7);
    const axe2 = prop('wooden_axe', 0.9, [0.9, 2.95, HALL - 0.75], Math.PI); axe2?.rotateZ(-0.7);
    prop('lantern_chandelier_01', 1.3, [0, HALL_H - 1.6, 0.6], 0);
    chest = prop('treasure_chest', 0.6, [3.7, 0, -3.9], -2.2);
    rat = prop('street_rat', 0.12, [0, 0, 0], 0); if (rat) rat.visible = false;
    for (const [x, s, kind] of lanternSpots) {
      let at, ry;
      if (kind === 'arch') { at = [x, COR_H - 0.95, 0]; ry = 0; }
      else if (kind === 'hall') { at = [x, 2.5, s]; ry = 0; }
      else { at = [x, 2.0, s * (COR_W - 0.32)]; ry = 0; }
      prop('Lantern_01', 0.42, at, ry);
      const br = box(0.06, 0.06, 0.3, iron); br.position.set(at[0], at[1] + 0.45, kind ? at[2] : s * (COR_W - 0.15)); if (!kind) scene.add(br);
      const fl = box(0.06, 0.1, 0.06, flameM); fl.position.set(at[0], at[1] + 0.17, at[2]); scene.add(fl);
      const halo = new THREE.Sprite(haloM); halo.scale.set(0.9, 0.9, 1); halo.position.copy(fl.position); scene.add(halo);
      anchors.push(fl.position.clone());
    }
    kick();
  }
  // candles on the table and the chandelier's light
  const chand = new THREE.PointLight(0xffb060, 6, 0, 1.8); chand.position.set(0, HALL_H - 2.0, 0.6); scene.add(chand);
  // the nearest lanterns get real lights; the rest only glow
  const lamps = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffb468, 5, 0, 1.9); scene.add(l); return l; });

  // the eyes at the dark end of the corridor (a secret)
  const eyes = new THREE.Group(); eyes.position.set(COR_X0 - COR_LEN + 3, 1.3, 0.4); cor.add(eyes);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffc040, fog: false });
  for (const s of [-1, 1]) { const e = box(0.06, 0.03, 0.01, eyeM); e.position.set(0, 0, s * 0.09); e.rotation.y = Math.PI / 2; eyes.add(e); }

  // ---- camera on rails, driven by the scroll
  const cam = new THREE.PerspectiveCamera(62, 1, 0.05, 120);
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
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), tmp = new THREE.Vector3();
  let focus = null, focusK = 0;  // a door being entered: the camera steps up to it
  const END_X = COR_X0 - COR_LEN + 9;
  function rail(t, time) {
    // 0 .. 0.16: in the hall, by the fire; 0.16 .. 0.3: turn to the arch; 0.3 .. 1: down the corridor
    const a = smooth(0, 0.16, t), b = smooth(0.14, 0.3, t), c = smooth(0.28, 1, t);
    pos.set(mix(1.2, 0.4, a), EYE, mix(-3.6, -0.8, a));
    look.set(mix(0.6, 0, a), mix(1.9, 1.4, a), HALL);
    // turn left to the arch, walking to it
    pos.x = mix(pos.x, -3.2, b); pos.z = mix(pos.z, 0, b);
    tmp.set(-HALL - 4, 1.6, 0); look.lerp(tmp, b);
    // and on down the corridor (head bobbing as you walk)
    const x = mix(-3.2, END_X, c);
    if (c > 0) { pos.x = x; look.set(x - 6, 1.55, 0); }
    const walked = Math.abs(pos.x) + Math.abs(pos.z);
    pos.y = EYE + Math.sin(walked * 3.1) * 0.035 * (1 - smooth(0.98, 1, t)) + Math.sin(time * 0.6) * 0.008;
  }
  const qLook = new THREE.Quaternion(), qDoor = new THREE.Quaternion(), mtx = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  const dPos = new THREE.Vector3(), dLook = new THREE.Vector3();
  function placeCamera(time) {
    rail(progress, time);
    // look a little toward the pointer
    const yaw = -mouse[0] * 0.28, pitch = -mouse[1] * 0.14;
    tmp.copy(look).sub(pos);
    tmp.applyAxisAngle(up, yaw); tmp.y += pitch * tmp.length();
    look.copy(pos).add(tmp);
    cam.position.copy(pos);
    qLook.setFromRotationMatrix(mtx.lookAt(pos, look, up));
    if (focus && focusK > 0) {
      // step up to the door, square on, then a little through it
      const d = focus, k = focusK;
      d.g.localToWorld(dPos.set(0, EYE, mix(2.2, 0.9, smooth(0.5, 1, k))));
      d.g.localToWorld(dLook.set(0, 1.35, 0));
      cam.position.lerp(dPos, smooth(0, 0.6, k));
      qDoor.setFromRotationMatrix(mtx.lookAt(cam.position, dLook, up));
      qLook.slerp(qDoor, smooth(0, 0.5, k));
    }
    cam.quaternion.copy(qLook);
    cam.updateMatrixWorld(true);
  }
  // the four nearest lantern flames light the scene
  function lights(time) {
    const p = cam.position;
    const near = anchors.map((a) => [a.distanceToSquared(p), a]).sort((u, v) => u[0] - v[0]).slice(0, lamps.length);
    lamps.forEach((l, i) => { const a = near[i]?.[1]; l.visible = !!a; if (a) { l.position.copy(a); l.intensity = 7 + Math.sin(time * 9 + i * 2.1) * 0.5 + Math.sin(time * 23 + i) * 0.2; } });
    fireLight.intensity = 13 + Math.sin(time * 7) * 1.6 + Math.sin(time * 17.3) * 1.1;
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
  for (let i = 0; i < 18; i++) { const s = box(0.03, 0.03, 0.03, sparkM); s.visible = false; scene.add(s); sparks.push({ s, v: new THREE.Vector3(), life: 0 }); }

  // ---- doors: where each one is on screen (for the page's buttons), and entering
  const corners = [[-DW / 2, 0], [DW / 2, 0], [-DW / 2, DH], [DW / 2, DH]].map(([x, y]) => new THREE.Vector3(x, y, 0.06));
  const v = new THREE.Vector3();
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
    // fire frames, banner sway, star spin, the knight's glance, the chest's sparks, the eyes' blink, the rat's run
    const fr = Math.floor(time * 10);
    fires.forEach(([m, ph]) => { m.material.map.offset.x = ((fr + ph) % 8) / 8; m.lookAt(cam.position.x, m.getWorldPosition(v).y, cam.position.z); });
    hall.children.forEach((o) => { if (o.userData.sway !== undefined) o.rotation.z = Math.sin(time * 0.7 + o.userData.sway) * 0.02; });
    star.rotation.y = time;
    knightLook = Math.max(0, knightLook - dt * 0.18);
    knights.forEach((k) => { const h = k.userData.head; h.rotation.y = Math.sin(Math.min(1, knightLook * 3) * Math.PI / 2) * (k === knights[0] ? 0.7 : -0.7) * (knightLook > 0 ? 1 : 0); });
    if (chestGlow > 0) {
      if (chestGlow === 1 && chest) sparks.forEach((sp) => { sp.life = 1; sp.s.visible = true; sp.s.position.copy(chest.position).add(v.set(0, 0.55, 0)); sp.v.set((Math.random() - 0.5) * 2, 2 + Math.random() * 2, (Math.random() - 0.5) * 2); });
      chestGlow = Math.max(0, chestGlow - dt * 0.5);
    }
    sparks.forEach((sp) => { if (sp.life <= 0) return; sp.life -= dt * 0.8; sp.v.y -= 6 * dt; sp.s.position.addScaledVector(sp.v, dt); if (sp.life <= 0 || sp.s.position.y < 0) sp.s.visible = false; });
    if (eyesGone > 0) { eyesGone = Math.min(2, eyesGone + dt); eyes.visible = eyesGone < 1.6; }
    else eyes.visible = (time % 4.3) > 0.18 && (time % 4.3) < 4.0 || (time % 4.3) < 0.1;
    if (rat) {
      // every so often, when you are in the corridor, a rat runs across in front of you
      ratNext -= dt;
      if (ratRun < 0 && ratNext < 0 && progress > 0.32 && progress < 0.95) { ratRun = 0; rat.userData.x = cam.position.x - 4.5; rat.userData.dir = Math.random() < 0.5 ? 1 : -1; }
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
