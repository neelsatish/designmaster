// One branch that grows down the whole page as you scroll.
// It leaves the hero from under the driftwood, then winds down the page, crossing between the left and right
// margins where one section meets the next. Twigs carry peepal leaves (heart shaped, long drip tip),
// marigolds (the flower in the Seerey mark) and Mysore jasmine (mallige) with buds.
// Growth follows scroll: the tip sits a little below the bottom of the screen. Reduced motion shows it grown.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const f1 = (n) => n.toFixed(1);

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Catmull-Rom through points, sampled every ~step px of chord
function sampleSpline(P, step = 5) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, P.length - 1)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      const c = (a, b, c2, d) => 0.5 * ((2 * b) + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(P[P.length - 1]);
  // cumulative length
  let L = 0; out[0][2] = 0;
  for (let i = 1; i < out.length; i++) { L += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]); out[i][2] = L; }
  return out;
}
const pathOf = (pts) => 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join(' L');

/* ---------- leaves and flowers ---------- */
// peepal: widest near the stalk, tapering into a long drip tip; pointing along +x, length s
function peepal(s, col) {
  const g = el('g');
  const w = s * 0.46;
  g.append(
    el('path', { d: `M0 0 C${f1(s * 0.02)} ${f1(-w * 1.05)} ${f1(s * 0.52)} ${f1(-w * 0.95)} ${f1(s * 0.7)} ${f1(-w * 0.18)} Q${f1(s * 0.8)} ${f1(-w * 0.03)} ${f1(s)} 0 Q${f1(s * 0.8)} ${f1(w * 0.03)} ${f1(s * 0.7)} ${f1(w * 0.18)} C${f1(s * 0.52)} ${f1(w * 0.95)} ${f1(s * 0.02)} ${f1(w * 1.05)} 0 0Z`, fill: col }),
    el('path', { d: `M0 0 Q${f1(s * 0.45)} ${f1(-w * 0.06)} ${f1(s * 0.95)} 0`, stroke: 'rgba(240,232,210,.45)', 'stroke-width': f1(Math.max(0.6, s * 0.025)), fill: 'none' }),
  );
  // a few side veins
  for (let i = 1; i <= 4; i++) {
    const x = s * (0.1 + i * 0.13);
    for (const sg of [-1, 1]) g.append(el('path', { d: `M${f1(x)} 0 Q${f1(x + s * 0.08)} ${f1(sg * w * 0.3)} ${f1(x + s * 0.18)} ${f1(sg * w * 0.55)}`, stroke: 'rgba(240,232,210,.22)', 'stroke-width': f1(Math.max(0.4, s * 0.014)), fill: 'none' }));
  }
  return g;
}
// marigold (genda): rings of ruffled petals, darker at the rim
function marigold(r, rand) {
  const g = el('g');
  const rings = [[r, 16, '#d9761a'], [r * 0.78, 13, '#ea8f20'], [r * 0.55, 10, '#f2ac3b'], [r * 0.32, 7, '#f7c14a']];
  for (const [rr, n, col] of rings) {
    const off = rand() * Math.PI;
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * Math.PI * 2;
      const pr = rr * 0.36;
      g.append(el('ellipse', { cx: f1(Math.cos(a) * rr * 0.62), cy: f1(Math.sin(a) * rr * 0.62), rx: f1(pr * 1.15), ry: f1(pr * 0.8), transform: `rotate(${f1(a * 180 / Math.PI)} ${f1(Math.cos(a) * rr * 0.62)} ${f1(Math.sin(a) * rr * 0.62)})`, fill: col }));
    }
  }
  g.append(el('circle', { r: f1(r * 0.14), fill: '#b8600f' }));
  return g;
}
// Mysore jasmine (mallige): five white petals, a green-gold eye; buds are slim and blush at the tip
function jasmine(s) {
  const g = el('g');
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 360;
    g.append(el('ellipse', { cx: f1(s * 0.48), cy: 0, rx: f1(s * 0.42), ry: f1(s * 0.2), fill: '#fbf8ef', stroke: 'rgba(120,110,80,.25)', 'stroke-width': '0.6', transform: `rotate(${f1(a)})` }));
  }
  g.append(el('circle', { r: f1(s * 0.13), fill: '#d8c45a' }));
  return g;
}
function bud(s) {
  const g = el('g');
  g.append(
    el('path', { d: `M0 0 L${f1(s * 0.45)} 0`, stroke: '#6f7f3a', 'stroke-width': f1(s * 0.08) }),
    el('ellipse', { cx: f1(s * 0.72), cy: 0, rx: f1(s * 0.3), ry: f1(s * 0.13), fill: '#f6efe4' }),
    el('ellipse', { cx: f1(s * 0.92), cy: 0, rx: f1(s * 0.1), ry: f1(s * 0.09), fill: '#e8c7c2' }),
  );
  return g;
}

const LEAF = ['#4f6b29', '#5d7a30', '#6e8a3a', '#466024', '#7c9644'];

export function initTree(svg, { reduced }) {
  let items = [], trunk = [], samples = [], tipTarget = 0, tip = 0, raf = 0, docH = 0;

  function layout() {
    svg.replaceChildren();
    items = []; trunk = [];
    const W = document.documentElement.clientWidth;
    svg.style.height = '0px';
    docH = document.documentElement.scrollHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${docH}`);
    svg.style.height = `${docH}px`;
    const rand = rng(7);
    const small = W < 760;
    const pad = small ? 20 : Math.min(64, W * 0.05);
    const wrap = Math.min(1180, W - 2 * pad);
    const gut = (W - wrap) / 2;
    const xL = small ? 12 : Math.max(26, gut * 0.5), xR = W - xL;
    const top = (sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect().top + scrollY : 0; };
    const hero = document.querySelector('.hero').getBoundingClientRect().height;

    // waypoints: out of the hero, then down each section on alternating sides, crossing at the seams
    const seams = ['#story', '#collection', '#craft', '#visit', '.foot'].map(top);
    const P = [[W * (small ? 0.8 : 0.6), hero * (small ? 0.3 : 0.8)], [W * (small ? 0.92 : 0.78), hero * 0.92], [xR, hero + 20]];
    let side = 1; // 1 = right
    for (let i = 0; i < seams.length - 1; i++) {
      const a = seams[i], b = seams[i + 1], h = b - a, x = side > 0 ? xR : xL;
      // run down this side with a gentle wobble
      const n = Math.max(2, Math.round(h / 260));
      for (let k = 1; k <= n; k++) P.push([x + (rand() - 0.5) * (small ? 8 : gut * 0.35) * side, a + (h * k) / (n + 1)]);
      // cross over at the seam below, in a long lazy S
      const nx = side > 0 ? xL : xR;
      P.push([x - side * W * 0.18, b - 30], [nx + side * W * 0.18, b + 30]);
      side = -side;
    }
    P.pop(); P.pop(); side = -side;
    { const x = side > 0 ? xR : xL, b = seams[seams.length - 1]; P.push([x, b - 120], [x - side * (small ? 6 : 30), b - 30]); }
    samples = sampleSpline(P, 5);
    const total = samples[samples.length - 1][2];

    // trunk drawn in chunks so it can taper from thick (old wood) to thin (new growth)
    const wMax = small ? 7 : 14, wMin = small ? 2.2 : 3.5;
    const gBark = el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    svg.append(gBark);
    const CH = 30; // samples per chunk
    for (let i = 0; i < samples.length - 1; i += CH) {
      const seg = samples.slice(i, Math.min(i + CH + 1, samples.length));
      const t = seg[0][2] / total;
      const w = wMax + (wMin - wMax) * Math.pow(t, 1.3);
      const d = pathOf(seg);
      const dark = el('path', { d, stroke: '#5a4330', 'stroke-width': f1(w) });
      const lite = el('path', { d, stroke: '#9a7a58', 'stroke-width': f1(w * 0.3), transform: `translate(${f1(-w * 0.12)} ${f1(-w * 0.12)})`, opacity: '.75' });
      // bark: broken darker fibres along the wood
      const fib = el('path', { d, stroke: '#3e2c1f', 'stroke-width': f1(Math.max(0.6, w * 0.12)), transform: `translate(${f1(w * 0.18)} ${f1(w * 0.1)})`, opacity: '.6' });
      gBark.append(dark, lite, fib);
      const len = seg[seg.length - 1][2] - seg[0][2];
      for (const p of [dark, lite]) p.style.strokeDasharray = `${f1(len + 1)} ${f1(total)}`;
      // the fibre line is itself dashed, so it gets its own pattern and is revealed with a clip-like opacity instead
      fib.style.strokeDasharray = `${f1(6 + (i % 7) * 3)} ${f1(9 + (i % 5) * 4)}`;
      trunk.push({ els: [dark, lite], fib, start: seg[0][2], len });
    }

    // twigs with leaves and flowers, every so often along the trunk
    const gTw = el('g');
    svg.append(gTw);
    let tw = 1;
    for (let L = 140; L < total - 40; L += (small ? 150 : 190) + rand() * 120) {
      const i = samples.findIndex((p) => p[2] >= L);
      const [x, y] = samples[i], [nx, ny] = samples[Math.min(i + 3, samples.length - 1)];
      const ang = Math.atan2(ny - y, nx - x);
      tw = -tw;
      // keep twigs pointing into the margin side mostly, so they hang over the edge rather than the text
      const out = ang + tw * (0.9 + rand() * 0.5);
      const tl = (small ? 34 : 60) + rand() * (small ? 20 : 50);
      const bend = tw * (0.4 + rand() * 0.3);
      const ex = x + Math.cos(out) * tl, ey = y + Math.sin(out) * tl;
      const cx = x + Math.cos(out - bend) * tl * 0.55, cy = y + Math.sin(out - bend) * tl * 0.55;
      const g = el('g', { class: 'twig' });
      const stem = el('path', { d: `M${f1(x)} ${f1(y)} Q${f1(cx)} ${f1(cy)} ${f1(ex)} ${f1(ey)}`, stroke: '#6b5038', 'stroke-width': small ? '1.6' : '2.2', fill: 'none', 'stroke-linecap': 'round' });
      stem.style.strokeDasharray = `${f1(tl * 1.3)}`; stem.style.strokeDashoffset = `${f1(tl * 1.3)}`;
      g.append(stem);
      const parts = [];
      // leaves along the twig, alternating sides
      const nl = 2 + Math.floor(rand() * 3);
      for (let k = 0; k < nl; k++) {
        const u = 0.25 + (k / nl) * 0.7;
        const px = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * cx + u * u * ex, py = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * cy + u * u * ey;
        const la = out + (k % 2 ? 1 : -1) * (0.7 + rand() * 0.4);
        const s = (small ? 16 : 24) + rand() * (small ? 8 : 14);
        parts.push({ node: peepal(s, LEAF[Math.floor(rand() * LEAF.length)]), x: px, y: py, rot: la, d: 120 + k * 110 });
      }
      // flower at the end: marigold or a jasmine cluster
      const kind = rand();
      if (kind < 0.22) {
        // a strand of marigolds hanging straight down from the twig end, a jasmine at the bottom
        const r = small ? 8 : 12, n = 3 + Math.floor(rand() * 3), sp = r * 1.55;
        const thread = el('path', { d: `M${f1(ex)} ${f1(ey)} L${f1(ex)} ${f1(ey + sp * n)}`, stroke: '#7a6a3a', 'stroke-width': '0.8' });
        const tg = el('g', { class: 'bloom' }); tg.style.transitionDelay = '360ms'; tg.style.transformOrigin = '50% 0'; tg.append(thread); g.append(tg);
        for (let k = 1; k <= n; k++) parts.push({ node: marigold(r * (1 - k * 0.04), rand), x: ex, y: ey + sp * k, rot: rand() * 6.28, d: 420 + k * 120 });
        parts.push({ node: jasmine(r * 0.9), x: ex, y: ey + sp * (n + 0.85), rot: rand() * 6.28, d: 420 + (n + 1) * 120 });
      } else if (kind < 0.58) {
        const r = (small ? 11 : 17) + rand() * 7;
        parts.push({ node: marigold(r, rand), x: ex, y: ey, rot: rand() * 6.28, d: 420 });
        if (rand() < 0.5) parts.push({ node: marigold(r * 0.7, rand), x: ex + Math.cos(out + 1.2) * r * 1.6, y: ey + Math.sin(out + 1.2) * r * 1.6, rot: 0, d: 520 });
      } else if (kind < 0.92) {
        const s = (small ? 9 : 12) + rand() * 3;
        const n = 2 + Math.floor(rand() * 2);
        for (let k = 0; k < n; k++) {
          const a = out + (k - (n - 1) / 2) * 0.9;
          parts.push({ node: jasmine(s), x: ex + Math.cos(a) * s * 1.1, y: ey + Math.sin(a) * s * 1.1, rot: rand() * 6.28, d: 420 + k * 90 });
        }
        for (let k = 0; k < 2; k++) parts.push({ node: bud(s * 1.4), x: ex, y: ey, rot: out + (k ? 0.6 : -0.6), d: 380 });
      }
      for (const p of parts) {
        const o = el('g', { transform: `translate(${f1(p.x)} ${f1(p.y)}) rotate(${f1(p.rot * 180 / Math.PI)})` });
        const inner = el('g', { class: 'bloom' });
        inner.style.transitionDelay = `${p.d}ms`;
        inner.append(p.node); o.append(inner); g.append(o);
      }
      gTw.append(g);
      items.push({ at: L, g, stem, tl });
    }
    // a few leaves straight off the trunk, between twigs
    for (let L = 90; L < total - 20; L += 70 + rand() * 60) {
      const i = samples.findIndex((p) => p[2] >= L);
      const [x, y] = samples[i], [nx, ny] = samples[Math.min(i + 3, samples.length - 1)];
      const ang = Math.atan2(ny - y, nx - x) + (rand() < 0.5 ? -1 : 1) * (0.8 + rand() * 0.5);
      const g = el('g', { class: 'twig' });
      const o = el('g', { transform: `translate(${f1(x)} ${f1(y)}) rotate(${f1(ang * 180 / Math.PI)})` });
      const inner = el('g', { class: 'bloom' });
      inner.append(peepal((small ? 13 : 18) + rand() * 10, LEAF[Math.floor(rand() * LEAF.length)]));
      o.append(inner); g.append(o); gTw.append(g);
      items.push({ at: L, g });
    }
    tip = reduced ? total : Math.min(tip, total);
    measureTarget(); if (reduced) tip = total;
    apply(true);
  }

  // where the tip should be: the trunk length at a point 85% down the screen
  function measureTarget() {
    const yLine = scrollY + innerHeight * 0.85;
    const total = samples.length ? samples[samples.length - 1][2] : 0;
    if (scrollY + innerHeight >= docH - 4) { tipTarget = total; return; }
    let best = 0;
    for (const p of samples) if (p[1] <= yLine) best = Math.max(best, p[2]); else if (p[1] > yLine + 200) break;
    tipTarget = best;
  }

  function apply() {
    for (const c of trunk) {
      const shown = Math.max(0, Math.min(c.len + 1, tip - c.start));
      const off = c.len + 1 - shown;
      for (const e of c.els) e.style.strokeDashoffset = f1(off);
      c.fib.style.visibility = shown >= c.len ? 'visible' : 'hidden';
    }
    for (const it of items) {
      const on = tip >= it.at;
      if (on !== it.g.classList.contains('on')) {
        it.g.classList.toggle('on', on);
        if (it.stem) it.stem.style.strokeDashoffset = on ? '0' : f1(it.tl * 1.3);
      }
    }
  }

  function frame() {
    raf = 0;
    const d = tipTarget - tip;
    tip += Math.abs(d) < 1 ? d : d * 0.09;
    apply();
    if (Math.abs(tipTarget - tip) > 0.5) raf = requestAnimationFrame(frame);
  }
  const kick = () => { measureTarget(); if (reduced) { tip = tipTarget = samples.at(-1)?.[2] ?? 0; apply(); return; } if (!raf) raf = requestAnimationFrame(frame); };

  addEventListener('scroll', kick, { passive: true });
  let rt;
  const relayout = () => { clearTimeout(rt); rt = setTimeout(() => { layout(); kick(); }, 150); };
  addEventListener('resize', relayout);
  new ResizeObserver(relayout).observe(document.querySelector('main'));
  document.fonts?.ready.then(relayout);
  layout(); kick();
}
