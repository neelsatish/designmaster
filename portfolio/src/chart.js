// The hero chart: a striped planet (the site's one graphic: navy, gold, orange and red bands) inside a star-chart
// graticule, with four orbits, one per area of work. A dot travels each orbit; the back half of an orbit passes
// behind the planet. Hovering an area in the legend lights its orbit.

const NS = 'http://www.w3.org/2000/svg';
const C = 300, PR = 118; // centre and planet radius (viewBox 600)
const TILT = (-16 * Math.PI) / 180;
const ORB = [168, 198, 228, 258];

// a small seeded random, so the stars sit in the same place every visit
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

const pt = (rx, a) => {
  const x = rx * Math.cos(a), y = rx * 0.3 * Math.sin(a);
  return [C + x * Math.cos(TILT) - y * Math.sin(TILT), C + x * Math.sin(TILT) + y * Math.cos(TILT)];
};
const arc = (rx, a0, a1) => {
  let d = '';
  for (let i = 0; i <= 48; i++) { const [x, y] = pt(rx, a0 + ((a1 - a0) * i) / 48); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }
  return d;
};

export function buildChart(fig, areas) {
  const r = rng(7);
  const stars = Array.from({ length: 70 }, () => {
    const x = r() * 600, y = r() * 600, s = 0.5 + r() * 1.3, o = 0.25 + r() * 0.65;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(2)}" opacity="${o.toFixed(2)}"/>`;
  }).join('');
  // one faint constellation, top left
  const con = [[70, 120], [112, 92], [150, 108], [172, 70], [214, 58]];
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = (i * 5 * Math.PI) / 180, big = i % 6 === 0, r0 = big ? 270 : 278;
    return `<line x1="${(C + r0 * Math.cos(a)).toFixed(1)}" y1="${(C + r0 * Math.sin(a)).toFixed(1)}" x2="${(C + 286 * Math.cos(a)).toFixed(1)}" y2="${(C + 286 * Math.sin(a)).toFixed(1)}"${big ? ' class="big"' : ''}/>`;
  }).join('');
  const hours = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 * Math.PI) / 180 - Math.PI / 2;
    return `<text x="${(C + 304 * Math.cos(a)).toFixed(1)}" y="${(C + 304 * Math.sin(a) + 3).toFixed(1)}">${String(i * 2).padStart(2, '0')}h</text>`;
  }).join('');
  // the planet's bands, top to bottom: [y from the top of the planet, height, colour]
  const bands = [[0, 104, 'var(--navy)'], [110, 26, 'var(--gold)'], [142, 22, 'var(--orange)'], [170, 18, 'var(--red)'],
    [194, 13, 'var(--gold)'], [213, 9, 'var(--orange)'], [228, 6, 'var(--red)']];
  const top = C - PR;
  fig.innerHTML = `
  <svg viewBox="-36 -36 672 672" xmlns="${NS}">
    <defs><clipPath id="planet"><circle cx="${C}" cy="${C}" r="${PR}"/></clipPath></defs>
    <g class="stars">${stars}</g>
    <polyline class="con" points="${con.map((p) => p.join(',')).join(' ')}"/>
    <g class="con-dots">${con.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g>
    <g class="grat">
      <circle cx="${C}" cy="${C}" r="286"/><circle cx="${C}" cy="${C}" r="210" class="dash"/>
      <line x1="${C}" y1="6" x2="${C}" y2="594" class="dash"/><line x1="6" y1="${C}" x2="594" y2="${C}" class="dash"/>
      ${ticks}<g class="hours">${hours}</g>
    </g>
    <g class="orbits back">${ORB.map((rx, i) => `<path d="${arc(rx, Math.PI, 2 * Math.PI)}" data-o="${i}" pathLength="1"/>`).join('')}</g>
    <g class="planet" clip-path="url(#planet)">
      ${bands.map(([y, h, c], i) => `<rect class="band" style="--i:${i}" x="${C - PR}" y="${top + y}" width="${PR * 2}" height="${h}" fill="${c}"/>`).join('')}
    </g>
    <circle class="rim" cx="${C}" cy="${C}" r="${PR}"/>
    <g class="orbits front">${ORB.map((rx, i) => `<path d="${arc(rx, 0, Math.PI)}" data-o="${i}" pathLength="1"/>`).join('')}</g>
    <g class="bodies">${areas.map((a, i) => `<g class="body" data-o="${i}" style="--c:${a.accent}"><circle r="5"/><text x="10" y="-8">${a.code}</text></g>`).join('')}</g>
  </svg>`;

  const bodies = [...fig.querySelectorAll('.body')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const speed = [0.11, 0.08, 0.06, 0.045]; // inner orbits are faster
  const phase = [0.4, 2.2, 4.1, 5.6];
  function place(t) {
    bodies.forEach((b, i) => {
      const a = phase[i] + t * speed[i];
      const [x, y] = pt(ORB[i], a);
      const behind = Math.sin(a) < 0 && Math.hypot(x - C, y - C) < PR + 4; // on the far side, behind the planet
      b.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      b.classList.toggle('hid', behind);
    });
  }
  let raf = 0, t0 = performance.now();
  const tick = (now) => { place((now - t0) / 1000); raf = requestAnimationFrame(tick); };
  place(0);
  const run = () => { if (!reduce && !document.hidden && !raf) raf = requestAnimationFrame(tick); };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; };
  // only move while the chart is on screen
  new IntersectionObserver(([e]) => (e.isIntersecting ? run() : halt())).observe(fig);
  document.addEventListener('visibilitychange', () => (document.hidden ? halt() : run()));

  return {
    light(i) { fig.querySelectorAll('[data-o]').forEach((el) => el.classList.toggle('on', +el.dataset.o === i)); fig.classList.toggle('focus', i >= 0); },
  };
}
