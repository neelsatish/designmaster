// The hero: a banded gas giant in muted stripe colours on a 26.7 degree axial tilt, with Saturn-like rings that
// pass behind it and in front of it (and throw a shadow on it). A game-style scan runs once on load: brackets
// close in, a sweep line crosses the planet, then callouts draw out from points on the planet with readouts.
// Each of the four ring bands is one area of work; hovering an area in the legend lights its band.

const C = 300, R = 132;
const TILT = 26.7;
const RY = 0.24; // ring ellipse ry / rx (how far we look down on the rings)
// ring bands: [inner rx, outer rx, colour, opacity]; the gap between bands 2 and 3 is the "division"
const RINGS = [[168, 196, '#b9a27a', 0.34], [200, 236, '#d8c7a3', 0.62], [247, 262, '#c99a4a', 0.5], [266, 290, '#a78d6a', 0.3]];

// planet bands in the planet's own frame (y from -R to R), muted stripe colours
const BANDS = [
  [-R, -96, '#2c3463'], [-96, -70, '#3e4a86'], [-70, -56, '#b8995c'], [-56, -30, '#c9a35a'], [-30, -18, '#c27043'],
  [-18, 6, '#d6c29b'], [6, 22, '#b75b3a'], [22, 40, '#c27043'], [40, 62, '#3e4a86'], [62, 76, '#c9a35a'],
  [76, 102, '#9c4436'], [102, 118, '#3e4a86'], [118, R, '#2c3463'],
];

const rad = (d) => (d * Math.PI) / 180;
// a point in the tilted planet frame → chart coordinates
const P = (x, y) => {
  const a = rad(TILT);
  return [C + x * Math.cos(a) - y * Math.sin(a), C + x * Math.sin(a) + y * Math.cos(a)];
};
const f1 = (n) => n.toFixed(1);

// callouts: target point (planet frame), elbow and label position (chart), label lines, which side the text sits
const CALLOUTS = [
  { at: [-70, -78], elbow: [118, 40], label: [-20, 40], lines: ['SURFACE TEMP', '−178 °C'], bar: 0.28, side: 'l' },
  { at: [0, -R - 30], elbow: [470, -6], label: [600, -6], lines: ['AXIAL TILT', '26.7°'], side: 'r', tilt: true },
  { at: [282, 0], elbow: [592, 236], label: [632, 236], lines: ['RING SPAN', '282,000 km'], side: 'r' },
  { at: [-22, 89], elbow: [130, 528], label: [-20, 528], lines: ['STORM NS-0b', '2,400 km/h winds'], side: 'l', spot: true },
  { at: [70, 96], elbow: [470, 600], label: [632, 600], lines: ['COMPOSITION', 'H₂ 94 · He 5 · CH₄ 1'], comp: true, side: 'r' },
];

const ellipse = (rx, ry, extra = '') => `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" ${extra}/>`;

export function buildChart(fig, areas) {
  const a = rad(TILT);
  const ringBand = (half) => RINGS.map(([r0, r1, col, op], i) => {
    const mid = (r0 + r1) / 2, w = r1 - r0;
    // fine ringlets inside each band, for detail
    const lets = Array.from({ length: Math.max(2, Math.round(w / 6)) }, (_, k) => {
      const rr = r0 + ((k + 0.5) * w) / Math.max(2, Math.round(w / 6));
      return ellipse(rr, rr * RY, `class="ringlet${k % 2 ? ' dark' : ''}" style="opacity:${(0.3 + ((k * 37) % 10) / 20).toFixed(2)}"`);
    }).join('');
    return `<g class="ring" data-o="${i}" style="--op:${op}">${ellipse(mid, mid * RY, `stroke="${col}" stroke-width="${w}" class="band-s"`)}${lets}</g>`;
  }).join('');

  const hud = CALLOUTS.map((c, i) => {
    const [tx, ty] = P(...c.at);
    const [ex, ey] = c.elbow, [lx, ly] = c.label;
    const anchor = c.side === 'l' ? 'start' : 'end';
    const textX = c.side === 'l' ? lx : lx;
    const extra = c.bar != null
      ? `<rect class="meter" x="${lx}" y="${ly + 30}" width="120" height="4"/><rect class="meter-on" x="${lx}" y="${ly + 30}" width="${120 * c.bar}" height="4"/>`
      : c.comp
        ? `<g class="comp"><rect x="${lx - 150}" y="${ly + 30}" width="141" height="5" fill="var(--gold)"/><rect x="${lx - 9}" y="${ly + 30}" width="7.5" height="5" fill="var(--orange)"/><rect x="${lx - 1.5}" y="${ly + 30}" width="1.5" height="5" fill="var(--red-hi)"/></g>`
        : '';
    return `<g class="co" style="--i:${i}">
      <circle class="tgt" cx="${f1(tx)}" cy="${f1(ty)}" r="5"/><circle class="tgt-dot" cx="${f1(tx)}" cy="${f1(ty)}" r="1.8"/>
      <polyline class="lead" pathLength="1" points="${f1(tx)},${f1(ty)} ${ex},${ey} ${lx},${ly}"/>
      <text class="k" x="${textX}" y="${ly - 6}" text-anchor="${anchor}">${c.lines[0]}</text>
      <text class="v" x="${textX}" y="${ly + 20}" text-anchor="${anchor}">${c.lines[1]}</text>
      ${extra}
    </g>`;
  }).join('');

  const [n0x, n0y] = P(0, -R - 46), [s0x, s0y] = P(0, R + 46);
  fig.innerHTML = `
  <svg viewBox="-36 -36 672 672" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="disc"><circle cx="0" cy="0" r="${R}"/></clipPath>
      <clipPath id="back"><rect x="-400" y="-400" width="800" height="400"/></clipPath>
      <clipPath id="front"><rect x="-400" y="0" width="800" height="400"/></clipPath>
      <filter id="wavy" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.06" numOctaves="3" seed="4"/>
        <feDisplacementMap in="SourceGraphic" scale="16" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
      <radialGradient id="shade" cx="0.34" cy="0.3" r="0.85">
        <stop offset="0" stop-color="#fff6e0" stop-opacity="0.16"/>
        <stop offset="0.45" stop-color="#0b0c17" stop-opacity="0"/>
        <stop offset="0.8" stop-color="#05060d" stop-opacity="0.6"/>
        <stop offset="1" stop-color="#05060d" stop-opacity="0.92"/>
      </radialGradient>
      <radialGradient id="atmo" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0.86" stop-color="#f2b33d" stop-opacity="0"/>
        <stop offset="0.93" stop-color="#f2b33d" stop-opacity="0.22"/>
        <stop offset="1" stop-color="#f2b33d" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="sweep" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f2b33d" stop-opacity="0"/><stop offset="0.85" stop-color="#f2b33d" stop-opacity="0.22"/><stop offset="1" stop-color="#f2e9d6" stop-opacity="0.9"/>
      </linearGradient>
    </defs>

    <circle class="atmo" cx="${C}" cy="${C}" r="${R * 1.16}" fill="url(#atmo)"/>
    <g transform="translate(${C} ${C}) rotate(${TILT})">
      <line class="axis" x1="0" y1="${-R - 70}" x2="0" y2="${R + 70}"/>
      <g class="rings back" clip-path="url(#back)">${ringBand()}</g>
      <g class="planet" clip-path="url(#disc)">
        <g filter="url(#wavy)">${BANDS.map(([y0, y1, col]) => `<rect x="${-R - 20}" y="${y0 - 2}" width="${2 * R + 40}" height="${y1 - y0 + 4}" fill="${col}"/>`).join('')}
          <ellipse cx="-22" cy="89" rx="20" ry="8" fill="#6e2a24"/><ellipse cx="-22" cy="89" rx="11" ry="4" fill="#c27043"/>
        </g>
        <!-- the rings' shadow across the planet -->
        <ellipse cx="0" cy="-16" rx="236" ry="${236 * RY}" fill="none" stroke="#05060d" stroke-opacity="0.45" stroke-width="26"/>
        <rect x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}" filter="url(#grain)" fill="#fff"/>
      </g>
    </g>
    <circle cx="${C}" cy="${C}" r="${R}" fill="url(#shade)"/>
    <circle class="limb" cx="${C}" cy="${C}" r="${R}"/>
    <g transform="translate(${C} ${C}) rotate(${TILT})">
      <g class="rings front" clip-path="url(#front)">${ringBand()}</g>
    </g>
    <text class="pole" x="${f1(n0x + 8)}" y="${f1(n0y - 4)}">N</text>
    <path class="tilt-arc" d="M ${C} ${C - R - 40} A ${R + 40} ${R + 40} 0 0 1 ${f1(P(0, -R - 40)[0])} ${f1(P(0, -R - 40)[1])}"/>
    <line class="vert" x1="${C}" y1="${C - R - 58}" x2="${C}" y2="${C - R - 20}"/>

    <g class="scan">
      <path class="br" d="M ${C - 190} ${C - 150} v -22 h 22 M ${C + 168} ${C - 172} h 22 v 22 M ${C + 190} ${C + 150} v 22 h -22 M ${C - 168} ${C + 172} h -22 v -22"/>
      <rect class="sweep" x="${C - 160}" y="${C - 160}" width="320" height="26" fill="url(#sweep)"/>
      <text class="tag" x="${C - 190}" y="${C - 182}">TARGET NS-0 · GAS GIANT · LOCKED</text>
      <g class="hud">${hud}</g>
    </g>
  </svg>`;

  const svg = fig.querySelector('svg');
  return {
    light(i) {
      svg.querySelectorAll('.ring').forEach((el) => el.classList.toggle('on', +el.dataset.o === i));
      svg.classList.toggle('focus', i >= 0);
    },
    areas,
  };
}
