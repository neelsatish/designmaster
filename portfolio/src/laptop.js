// The laptop on the boat's funnel, built the way a PS1 game would have: a few chunky boxes in beige plastic, with the
// keyboard, the trackpad and the vents painted into small textures instead of modelled. In metres; it sits on y = 0,
// centred on its footprint, and faces +z.
// - The display reads "Ready?" in gold pixel letters on navy, filling it, and nothing else. The answer ("Yeah") is a
//   button on the page's HUD (main.js).

import * as THREE from 'three';

const srgb = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);

// sizes (m)
const BW = 0.312, BD = 0.221, BT = 0.024;            // base: thick, like a late-90s notebook
const KW = 0.262, KD = 0.098, KZ = -0.052;           // keyboard: width, depth, centre (z)
const LH = 0.214, LT = 0.014;                        // lid height and thickness
const SW = 0.25, SH = 0.15625;                       // display (16:10), inside a wide bezel
const OPEN = -0.3;                                   // the lid, tipped back from upright (rad)

// the layout, in key units: [label, width] per key, rows from the back
const ROWS = [
  [['esc', 1.25], ...Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, 1]), ['', 1.25]],
  [['`', 1], ['1', 1], ['2', 1], ['3', 1], ['4', 1], ['5', 1], ['6', 1], ['7', 1], ['8', 1], ['9', 1], ['0', 1], ['-', 1], ['=', 1], ['del', 1.5]],
  [['tab', 1.5], ...'QWERTYUIOP'.split('').map((k) => [k, 1]), ['[', 1], [']', 1], ['\\', 1]],
  [['caps', 1.8], ...'ASDFGHJKL'.split('').map((k) => [k, 1]), [';', 1], ["'", 1], ['ret', 1.7]],
  [['shift', 2.3], ...'ZXCVBNM'.split('').map((k) => [k, 1]), [',', 1], ['.', 1], ['/', 1], ['shift', 2.2]],
  [['fn', 1], ['ctl', 1], ['alt', 1.25], ['', 6.25], ['alt', 1.25], ['ctl', 1], ['◄', 1], ['►', 1], ['▼', 1]],
];

const font = (px, w = 700) => `${w} ${px}px "JetBrains Mono Variable", "Archivo Variable", monospace`;
// letters drawn small and snapped to whole pixels (no soft edges), like text baked into a PS1 texture
function hardEdges(c) {
  const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0;
  x.putImageData(d, 0, 0);
  return c;
}
const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pixelTex = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
};

// ---- the deck: palm rest, keyboard and trackpad, painted into one small texture (8 px a key)
const KPX = 8 / (KW / 15);                           // px per metre on the deck
function drawDeck(c) {
  c.width = Math.round(BW * KPX); c.height = Math.round(BD * KPX);
  const x = c.getContext('2d'), W = c.width, H = c.height;
  x.imageSmoothingEnabled = false;
  // plastic, with a faint speckle
  x.fillStyle = '#cfc6ae'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H * 0.08; i++) { x.fillStyle = Math.random() < 0.5 ? '#c4bba3' : '#d8d0b9'; x.fillRect((Math.random() * W) | 0, (Math.random() * H) | 0, 1, 1); }
  const kx0 = Math.round((BW / 2 - KW / 2) * KPX), ky0 = Math.round((BD / 2 + KZ - KD / 2) * KPX);
  const kw = Math.round(KW * KPX), kd = Math.round(KD * KPX), U = kw / 15, rh = kd / ROWS.length;
  // the well, then the keys: a lighter top, a highlight on the upper left, a shadow lower right
  x.fillStyle = '#2b2824'; x.fillRect(kx0 - 1, ky0 - 1, kw + 2, kd + 2);
  const lc = layer(W, H), lx = lc.getContext('2d');          // the legends, drawn apart so their edges can be made hard
  lx.fillStyle = '#ece4d0'; lx.textAlign = 'center'; lx.textBaseline = 'middle';
  ROWS.forEach((row, r) => {
    const total = row.reduce((s, [, w]) => s + w, 0);
    let kxp = kx0;
    for (const [label, w] of row) {
      const ww = Math.round((w / total) * kw), y = Math.round(ky0 + r * rh), hh = Math.round(rh);
      x.fillStyle = '#5b554c'; x.fillRect(kxp + 1, y + 1, ww - 1, hh - 1);
      x.fillStyle = '#6f685d'; x.fillRect(kxp + 1, y + 1, ww - 2, hh - 2);
      x.fillStyle = '#857d70'; x.fillRect(kxp + 1, y + 1, ww - 2, 1); x.fillRect(kxp + 1, y + 1, 1, hh - 2);
      if (label) {
        lx.font = font(label.length > 1 ? 3 : 5);
        lx.fillText(label, kxp + ww / 2, y + hh / 2);
      }
      kxp += ww;
    }
  });
  x.drawImage(hardEdges(lc), 0, 0);
  // trackpad and its two buttons
  const tw = Math.round(0.1 * KPX), th = Math.round(0.052 * KPX), tx = Math.round(W / 2 - tw / 2), ty = Math.round(ky0 + kd + (H - ky0 - kd - th) / 2 - 3);
  x.fillStyle = '#a99f88'; x.fillRect(tx - 1, ty - 1, tw + 2, th + 2);
  x.fillStyle = '#bdb39b'; x.fillRect(tx, ty, tw, th);
  x.fillStyle = '#8e8573'; x.fillRect(tx, ty + th + 2, (tw >> 1) - 1, 3); x.fillRect(tx + (tw >> 1) + 1, ty + th + 2, (tw >> 1) - 1, 3);
  // the four stripes, as a little badge on the palm rest
  ['#2c4c7c', '#d4ac64', '#e46434', '#cc2434'].forEach((col, i) => { x.fillStyle = col; x.fillRect(W - 26, H - 12 + i * 2, 16, 2); });
}

// ---- the display: "Ready?" as big as it fits, gold on navy, at a PS1-sized 192 x 120
const SCR_W = 192, SCR_H = 120;
function drawScreen(c) {
  c.width = SCR_W; c.height = SCR_H;
  const x = c.getContext('2d');
  x.fillStyle = '#0f1d3a'; x.fillRect(0, 0, SCR_W, SCR_H);
  const t = layer(SCR_W, SCR_H), y = t.getContext('2d');
  y.fillStyle = '#d4ac64'; y.textAlign = 'center'; y.textBaseline = 'middle';
  let size = 40;
  y.font = `800 ${size}px "Archivo Variable", Arial, sans-serif`;
  size *= Math.min(1.4, (SCR_W * 0.84) / y.measureText('Ready?').width);
  y.font = `800 ${size}px "Archivo Variable", Arial, sans-serif`;
  y.fillText('Ready?', SCR_W / 2, SCR_H / 2 + size * 0.04);
  hardEdges(t);
  // a drop shadow one pixel down and right, then the letters
  const sh = layer(SCR_W, SCR_H), z = sh.getContext('2d');
  z.drawImage(t, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#050a16'; z.fillRect(0, 0, SCR_W, SCR_H);
  x.drawImage(sh, 1, 1); x.drawImage(t, 0, 0);
  // faint scan lines
  x.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let r = 1; r < SCR_H; r += 2) x.fillRect(0, r, SCR_W, 1);
}

export function laptopSet() {
  const g = new THREE.Group(); g.name = 'laptop';
  const plastic = new THREE.MeshStandardMaterial({ color: srgb(0.85, 0.81, 0.7), roughness: 0.85, metalness: 0 });
  const darker = new THREE.MeshStandardMaterial({ color: srgb(0.6, 0.56, 0.48), roughness: 0.9, metalness: 0 });
  const bezelM = new THREE.MeshStandardMaterial({ color: srgb(0.22, 0.21, 0.2), roughness: 0.8, metalness: 0 });

  // base, with the deck texture laid on its top
  const base = new THREE.Mesh(new THREE.BoxGeometry(BW, BT, BD), plastic);
  base.position.y = BT / 2; g.add(base);
  const deckC = document.createElement('canvas'); drawDeck(deckC);
  const deckT = pixelTex(deckC);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD), new THREE.MeshStandardMaterial({ map: deckT, roughness: 0.85, metalness: 0 }));
  deck.rotation.x = -Math.PI / 2; deck.position.y = BT + 0.0003; g.add(deck);
  // a darker band round the base's lower edge
  const foot = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.01, 0.006, BD - 0.01), darker);
  foot.position.y = 0.003; g.add(foot);
  // two chunky hinge blocks and the bar between them
  const hz = -BD / 2 + 0.009;
  for (const sx of [-1, 1]) {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.018), darker);
    blk.position.set(sx * (BW / 2 - 0.05), BT + 0.006, hz); g.add(blk);
  }

  // the lid, hinged at the back of the base
  const hinge = new THREE.Group(); hinge.position.set(0, BT + 0.004, hz); hinge.rotation.x = OPEN; g.add(hinge);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(BW, LH, LT), plastic);
  lid.position.set(0, LH / 2, -LT / 2); hinge.add(lid);
  // the screen sits in a dark inset frame, with four screw heads in the bezel
  const inset = new THREE.Mesh(new THREE.PlaneGeometry(SW + 0.012, SH + 0.012), bezelM);
  inset.position.set(0, LH / 2 + 0.006, 0.0003); hinge.add(inset);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.002), darker);
    scr.position.set(sx * (BW / 2 - 0.011), LH / 2 + 0.006 + sy * (LH / 2 - 0.012), 0.001); hinge.add(scr);
  }
  const sc = document.createElement('canvas'); drawScreen(sc);
  const tex = pixelTex(sc);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.set(0, LH / 2 + 0.006, 0.0006); screen.userData.straight = true; hinge.add(screen);

  return {
    group: g, screen,
    // fonts may arrive after the first drawing
    redraw() { drawScreen(sc); tex.needsUpdate = true; drawDeck(deckC); deckT.needsUpdate = true; },
  };
}
