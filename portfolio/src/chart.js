// The hero: the planet (rendered in planet.js) with a game-style scan drawn over it in SVG.
// The scan runs once on load:
// - brackets lock on;
// - a line sweeps the planet;
// - a triangulated wireframe maps part of the surface;
// - glassy readout panels pop in, each with a pointer to the feature it reads.
// Positions come from the planet's own geometry (planet.js), so the pointers land on the right spots.
// Each of the four ring bands is one area of work; hovering an area in the legend lights its band.

import { createPlanet, roll, VOLC, ELEV, RING_OUT } from './planet.js';

const C = 300, R = 132, SPAN = 672; // chart units: centre, planet radius, canvas width (viewBox -36..636)
const toSvg = (x, y) => { const [sx, sy] = roll(x, y); return [C + R * sx, C - R * sy]; };
const f1 = (n) => n.toFixed(1);

// readout panels: [x, y, w] of the glass box (chart units), label, value, target (view frame), which panels phones keep
const PANELS = [
  { box: [-30, -30, 196], k: 'AXIAL TILT', v: '26.7°', at: [0, Math.cos(ELEV)], keep: true },
  { box: [440, -30, 196], k: 'DIAMETER', v: '7,214.06 km', at: [0.62, 0.74] },
  { box: [452, 236, 184], k: 'RING SPAN', v: '16,880 km', at: [RING_OUT - 0.04, 0], keep: true },
  { box: [440, 540, 196], k: 'SHIELD VOLCANO', v: '21.9 km high', at: VOLC },
  { box: [-30, 540, 196], k: 'SURFACE TEMP', v: '−63.4 °C', at: [-0.42, -0.78], keep: true },
];

// a seeded random, so the wireframe is the same on every visit
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

// the wireframe: rows of points down the left of the disc, joined into triangles
function mesh() {
  const r = rng(5), rows = [];
  for (let k = 0; k < 8; k++) {
    const y = 0.84 - k * 0.235, row = [];
    const x0 = -0.78 + Math.sin(k * 1.3) * 0.08, x1 = -0.18 + Math.cos(k * 0.9) * 0.12;
    for (let i = 0; i < 3; i++) {
      let x = x0 + ((x1 - x0) * (i + r() * 0.6)) / 2.6;
      const yy = y + (r() - 0.5) * 0.08;
      const lim = Math.sqrt(Math.max(0.9 - yy * yy, 0));
      x = Math.max(-lim, Math.min(lim, x));
      row.push(toSvg(x, yy));
    }
    rows.push(row);
  }
  const seg = [];
  rows.forEach((row, k) => {
    row.forEach((p, i) => {
      if (row[i + 1]) seg.push([p, row[i + 1]]);
      const nx = rows[k + 1];
      if (nx) { seg.push([p, nx[i]]); if (nx[i + 1]) seg.push([p, nx[i + 1]]); }
    });
  });
  return `<g class="mesh">${seg.map(([a, b], i) => `<line style="--j:${i}" pathLength="1" x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}"/>`).join('')}
    ${rows.flat().map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.8"/>`).join('')}</g>`;
}

export function buildChart(fig, areas) {
  const hud = PANELS.map((p, i) => {
    const [bx, by, bw] = p.box, bh = 70;
    const [tx, ty] = toSvg(...p.at);
    // the pointer leaves from the side of the box nearest the target
    const ax = tx < bx ? bx : tx > bx + bw ? bx + bw : bx + bw / 2;
    const ay = ty < by ? by : ty > by + bh ? by + bh : by + bh / 2;
    return `<g class="co${p.keep ? ' keep' : ''}" style="--i:${i}">
      <line class="lead" pathLength="1" x1="${f1(tx)}" y1="${f1(ty)}" x2="${f1(ax)}" y2="${f1(ay)}"/>
      <circle class="tgt" cx="${f1(tx)}" cy="${f1(ty)}" r="6"/><circle class="tgt-dot" cx="${f1(tx)}" cy="${f1(ty)}" r="2"/>
      <g class="glass-g"><rect class="glass" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="14"/>
      <text class="k" x="${bx + 16}" y="${by + 25}">${p.k}</text>
      <text class="v" x="${bx + 16}" y="${by + 55}">${p.v}</text></g>
    </g>`;
  }).join('');

  const [px0, py0] = toSvg(0, 1.0), [px1, py1] = toSvg(0, 1.42), [qx0, qy0] = toSvg(0, -1.0), [qx1, qy1] = toSvg(0, -1.42);
  fig.innerHTML = `
  <canvas class="planet-gl"></canvas>
  <svg viewBox="-36 -36 672 672" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="sweep" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f2b33d" stop-opacity="0"/><stop offset="0.85" stop-color="#f2b33d" stop-opacity="0.18"/><stop offset="1" stop-color="#f2e9d6" stop-opacity="0.85"/>
    </linearGradient></defs>
    <line class="axis" x1="${f1(px0)}" y1="${f1(py0)}" x2="${f1(px1)}" y2="${f1(py1)}"/>
    <line class="axis" x1="${f1(qx0)}" y1="${f1(qy0)}" x2="${f1(qx1)}" y2="${f1(qy1)}"/>
    <text class="pole" x="${f1(px1 - 18)}" y="${f1(py1 - 4)}">N</text>
    <g class="scan">
      <path class="br" d="M ${C - 175} ${C - 140} v -30 h 30 M ${C + 145} ${C - 170} h 30 v 30 M ${C + 175} ${C + 140} v 30 h -30 M ${C - 145} ${C + 170} h -30 v -30"/>
      <rect class="sweep" x="${C - 150}" y="${C - 160}" width="300" height="24" fill="url(#sweep)"/>
      ${mesh()}
      <text class="tag" x="${C - 175}" y="${C + 196}">NS-0 · TERRESTRIAL · SCAN 100%</text>
      <g class="hud">${hud}</g>
    </g>
  </svg>`;

  const svg = fig.querySelector('svg');
  const planet = createPlanet(fig.querySelector('.planet-gl'));
  if (!planet) fig.classList.add('no-gl');
  const across = SPAN / R;
  const draw = () => planet?.draw(across);
  draw();
  new ResizeObserver(draw).observe(fig);
  return {
    light(i) { planet?.highlight(i, across); svg.classList.toggle('focus', i >= 0); },
    areas,
  };
}
