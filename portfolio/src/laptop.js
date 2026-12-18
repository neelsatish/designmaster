// The laptop on the boat's funnel, built in three.js, in metres. It sits on y = 0, centred on its footprint, and faces +z.
// - An aluminium unibody base with a full keyboard: a function row, five rows in the usual layout (wide tab, caps, shift,
//   return, space and modifier keys) and inverted-T arrows, on dark keycaps with backlit legends.
// - A glass trackpad, speaker grilles either side of the keys, a hinge barrel, and a thin lid with a black glass bezel,
//   a camera and the display.
// - The display reads "Ready?" with a "Yeah" button (drawn on a canvas, redrawn on hover). button() gives the button's
//   corners in the display's own plane, so the page can lay a real <button> over it.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const srgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);

// sizes (m)
const BW = 0.312, BD = 0.221, BT = 0.0155;          // base
const KW = 0.276;                                    // keyboard width
const U = KW / 14.5, GAP = 0.0021;                    // key pitch and gap
const KZ0 = -0.1;                                    // back edge of the keys
const LH = 0.213, LT = 0.0055;                       // lid height and thickness
const SW = 0.29, SH = 0.181;                         // display (16:10)
const OPEN = -0.33;                                  // the lid, tipped back from upright (rad)

// the layout, in key units: [label, width] per key; rows from the back. The function row is half height.
const ROWS = [
  [['esc', 1.25], ...Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, 1]), ['', 1.25]],
  [['`', 1], ['1', 1], ['2', 1], ['3', 1], ['4', 1], ['5', 1], ['6', 1], ['7', 1], ['8', 1], ['9', 1], ['0', 1], ['-', 1], ['=', 1], ['delete', 1.5]],
  [['tab', 1.5], ...'QWERTYUIOP'.split('').map((k) => [k, 1]), ['[', 1], [']', 1], ['\\', 1]],
  [['caps', 1.8], ...'ASDFGHJKL'.split('').map((k) => [k, 1]), [';', 1], ["'", 1], ['return', 1.7]],
  [['shift', 2.3], ...'ZXCVBNM'.split('').map((k) => [k, 1]), [',', 1], ['.', 1], ['/', 1], ['shift', 2.2]],
  [['fn', 1], ['ctrl', 1], ['opt', 1], ['cmd', 1.25], ['', 5], ['cmd', 1.25], ['opt', 1], ['ARROWS', 3]],
];
const ROW_D = [0.55, 1, 1, 1, 1, 1];                 // row depth, in units

function roundRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.ShapeGeometry(s, 6);
}

// every key's rectangle (x, z centre; w, d size; label), in metres
function keys() {
  const out = [];
  let z = KZ0;
  ROWS.forEach((row, ri) => {
    const d = ROW_D[ri] * U;
    let x = -KW / 2;
    for (const [label, w] of row) {
      if (label === 'ARROWS') {
        // inverted T: left, up over down, right; up and down are half height
        const kw = U - GAP, hd = (d - GAP) / 2 - GAP / 4;
        out.push({ x: x + U / 2, z: z + d / 2, w: kw, d: d - GAP, label: '◄' });
        out.push({ x: x + U * 1.5, z: z + GAP / 2 + hd / 2, w: kw, d: hd, label: '▲' });
        out.push({ x: x + U * 1.5, z: z + d - GAP / 2 - hd / 2, w: kw, d: hd, label: '▼' });
        out.push({ x: x + U * 2.5, z: z + d / 2, w: kw, d: d - GAP, label: '►' });
      } else {
        out.push({ x: x + (w * U) / 2, z: z + d / 2, w: w * U - GAP, d: d - GAP, label, small: label.length > 1 });
      }
      x += w * U;
    }
    z += d;
  });
  return { list: out, back: KZ0, front: z };
}

// the legends, as one transparent texture laid over the key tops
function legendTexture(ks) {
  const PX = 6000;                                   // px per metre
  const c = document.createElement('canvas');
  c.width = Math.round(KW * PX); c.height = Math.round((ks.front - ks.back) * PX);
  const x = c.getContext('2d');
  x.fillStyle = '#f3ecdc'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const k of ks.list) {
    if (!k.label) continue;
    const cx = (k.x + KW / 2) * PX, cy = (k.z - ks.back) * PX;
    if (k.small) {
      // modifiers and function keys: small text in the lower left (function keys centred)
      const f = k.label[0] === 'F' && k.label.length <= 3;
      x.font = `500 ${f ? 17 : 19}px "Archivo Variable", Arial, sans-serif`;
      x.textAlign = f ? 'center' : 'left';
      x.fillText(k.label, f ? cx : cx - (k.w * PX) / 2 + 10, f ? cy : cy + (k.d * PX) / 2 - 16);
      x.textAlign = 'center';
    } else {
      x.font = `500 ${k.label.length === 1 && /[A-Z]/.test(k.label) ? 30 : 26}px "Archivo Variable", Arial, sans-serif`;
      x.fillText(k.label, cx, cy + 1);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// a speaker grille: rows of tiny holes
function grilleTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512;
  const x = c.getContext('2d'); x.fillStyle = '#000';
  for (let r = 0; r < 64; r++) for (let q = 0; q < 8; q++) { x.beginPath(); x.arc(4 + q * 8 + (r % 2) * 4, 4 + r * 8, 1.7, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); return t;
}

// ---- the display: "Ready?" and a "Yeah" button
const SCR_W = 1600, SCR_H = 1000;
const BTN = { x: 120, y: 640, w: 360, h: 132 };        // the button, in display px
const STRIPES = ['#2c4c7c', '#d4ac64', '#e46434', '#cc2434'];
function drawScreen(x, hover) {
  x.fillStyle = '#141414'; x.fillRect(0, 0, SCR_W, SCR_H);
  // a soft warm wash from the lower right, as if the sunset reached the glass
  const g = x.createRadialGradient(SCR_W * 0.9, SCR_H * 1.1, 40, SCR_W * 0.9, SCR_H * 1.1, SCR_W * 0.9);
  g.addColorStop(0, 'rgba(212,172,100,0.16)'); g.addColorStop(1, 'rgba(212,172,100,0)');
  x.fillStyle = g; x.fillRect(0, 0, SCR_W, SCR_H);
  // the four stripes along the top
  STRIPES.forEach((s, i) => { x.fillStyle = s; x.fillRect(0, i * 14, SCR_W, 14); });
  x.fillStyle = '#8e8a83'; x.font = '500 30px "JetBrains Mono Variable", monospace'; x.textBaseline = 'alphabetic';
  x.fillText('NEEL SATISH  /  PORTFOLIO', 120, 190);
  x.fillStyle = '#e4e0d2'; x.font = '800 230px "Archivo Variable", Arial, sans-serif';
  x.fillText('Ready?', 108, 470);
  x.fillStyle = '#a9a59b'; x.font = 'italic 500 50px "Playfair Display Variable", Georgia, serif';
  x.fillText('eight pieces, four areas, one jump.', 122, 560);
  // the button: cream, or striped when hovered
  const { x: bx, y: by, w, h } = BTN;
  x.save(); x.beginPath(); x.roundRect(bx, by, w, h, h / 2); x.clip();
  if (hover) STRIPES.forEach((s, i) => { x.fillStyle = s; x.fillRect(bx, by + (i * h) / 4, w, h / 4 + 1); });
  else { x.fillStyle = '#e4e0d2'; x.fillRect(bx, by, w, h); }
  x.restore();
  x.fillStyle = hover ? '#f6f1e4' : '#141414'; x.font = '800 64px "Archivo Variable", Arial, sans-serif';
  if (hover) { x.shadowColor = 'rgba(0,0,0,0.35)'; x.shadowBlur = 8; }
  x.fillText('Yeah', bx + 58, by + 88);
  x.shadowBlur = 0;
  // the arrow
  x.strokeStyle = x.fillStyle; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(bx + 250, by + h / 2); x.lineTo(bx + 312, by + h / 2); x.moveTo(bx + 286, by + h / 2 - 26); x.lineTo(bx + 312, by + h / 2); x.lineTo(bx + 286, by + h / 2 + 26); x.stroke();
  x.fillStyle = '#6f6b64'; x.font = '500 26px "JetBrains Mono Variable", monospace';
  x.fillText('or keep scrolling', bx + w + 48, by + 78);
}

export function laptopSet() {
  const g = new THREE.Group(); g.name = 'laptop';
  const alu = new THREE.MeshStandardMaterial({ color: srgb(0.74, 0.75, 0.77), metalness: 0.9, roughness: 0.34 });
  const aluDark = new THREE.MeshStandardMaterial({ color: srgb(0.5, 0.51, 0.53), metalness: 0.9, roughness: 0.4 });
  const black = new THREE.MeshStandardMaterial({ color: srgb(0.02, 0.02, 0.022), metalness: 0.2, roughness: 0.25 });
  const cap = new THREE.MeshStandardMaterial({ color: srgb(0.075, 0.075, 0.08), roughness: 0.62, metalness: 0.05 });

  // base
  const base = new THREE.Mesh(new RoundedBoxGeometry(BW, BT, BD, 4, 0.0055), alu);
  base.position.y = BT / 2; g.add(base);
  // keyboard well (the dark gaps between keys) and the keys
  const ks = keys(), kd = ks.front - ks.back;
  const well = new THREE.Mesh(new RoundedBoxGeometry(KW + 0.003, 0.001, kd + 0.003, 2, 0.0004), black);
  well.position.set(0, BT - 0.0002, (ks.back + ks.front) / 2); g.add(well);
  const geoms = new Map(), KT = 0.0016, top = BT + KT;
  for (const k of ks.list) {
    const id = `${k.w.toFixed(4)}x${k.d.toFixed(4)}`;
    if (!geoms.has(id)) geoms.set(id, new RoundedBoxGeometry(k.w, KT, k.d, 2, 0.0007));
    const m = new THREE.Mesh(geoms.get(id), cap); m.position.set(k.x, BT + KT / 2, k.z); g.add(m);
  }
  // backlit legends on the key tops
  const legends = new THREE.Mesh(new THREE.PlaneGeometry(KW, kd), new THREE.MeshBasicMaterial({ map: legendTexture(ks), transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }));
  legends.rotation.x = -Math.PI / 2; legends.position.set(0, top + 0.00012, (ks.back + ks.front) / 2); legends.renderOrder = 2; g.add(legends);
  // speaker grilles either side
  const grille = grilleTexture();
  for (const sx of [-1, 1]) {
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(0.011, kd - 0.004), new THREE.MeshStandardMaterial({ color: 0x050505, alphaMap: grille, transparent: true, roughness: 0.8 }));
    gm.rotation.x = -Math.PI / 2; gm.position.set(sx * (KW / 2 + 0.0105), BT + 0.0001, (ks.back + ks.front) / 2); g.add(gm);
  }
  // trackpad, a faint glass panel in the palm rest
  const padZ = (ks.front + BD / 2) / 2 + 0.002;
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.128, 0.0006, 0.081, 2, 0.00025), new THREE.MeshStandardMaterial({ color: srgb(0.66, 0.67, 0.69), metalness: 0.7, roughness: 0.18 }));
  pad.position.set(0, BT + 0.0001, padZ); g.add(pad);
  // the thumb scoop at the front edge
  const scoop = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.004, 0.006, 2, 0.0018), aluDark);
  scoop.position.set(0, BT - 0.0012, BD / 2 - 0.0012); g.add(scoop);
  // hinge barrel
  const hz = -BD / 2 + 0.004;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, BW - 0.06, 24), black);
  barrel.rotation.z = Math.PI / 2; barrel.position.set(0, BT + 0.0006, hz); g.add(barrel);

  // the lid, hinged on the barrel
  const hinge = new THREE.Group(); hinge.position.set(0, BT + 0.0006, hz); hinge.rotation.x = OPEN; g.add(hinge);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(BW, LH, LT, 4, 0.0025), alu);
  lid.position.set(0, LH / 2 + 0.002, -LT / 2); hinge.add(lid);
  const bezel = new THREE.Mesh(roundRect(BW - 0.004, LH - 0.004, 0.009), black);
  bezel.position.set(0, LH / 2 + 0.002, 0.0002); hinge.add(bezel);
  const camDot = new THREE.Mesh(new THREE.CircleGeometry(0.0012, 16), new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.1, metalness: 0.5 }));
  camDot.position.set(0, LH - 0.0045, 0.0004); hinge.add(camDot);

  const c = document.createElement('canvas'); c.width = SCR_W; c.height = SCR_H;
  const ctx = c.getContext('2d'); drawScreen(ctx, false);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.set(0, LH / 2 + 0.0055, 0.0004); hinge.add(screen);
  // a faint reflection of the sky on the glass, over the picture
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 1, roughness: 0.06, transparent: true, opacity: 0.16, envMapIntensity: 1.2 }));
  glass.position.set(0, LH / 2 + 0.0055, 0.0006); hinge.add(glass);

  let hovered = false;
  return {
    group: g, screen,
    // the button's corners on the display, in the screen mesh's own plane (m)
    button() {
      const px = (u, v) => new THREE.Vector3((u / SCR_W - 0.5) * SW, (0.5 - v / SCR_H) * SH, 0.0005);
      return [px(BTN.x, BTN.y), px(BTN.x + BTN.w, BTN.y), px(BTN.x + BTN.w, BTN.y + BTN.h), px(BTN.x, BTN.y + BTN.h)];
    },
    hover(on) { if (on === hovered) return; hovered = on; drawScreen(ctx, on); tex.needsUpdate = true; },
    // fonts may arrive after the first drawing
    redraw() { drawScreen(ctx, hovered); tex.needsUpdate = true; const lg = legends.material.map; lg.image = legendTexture(ks).image; lg.needsUpdate = true; },
  };
}
