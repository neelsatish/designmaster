// Procedural vines in SVG. Each vine is a wandering stem with tendrils and alternating leaves.
// The stem draws itself in (stroke dash) and the leaves unfurl in order along it once the svg gets .grown.
const NS = 'http://www.w3.org/2000/svg';
const LEAF_COLS = ['#4f6b29', '#5d7a30', '#6e8a3a', '#84a04a', '#465f24'];

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// a smooth wandering line from p, heading angle a, n steps of len px; bend keeps it lively, pull steers it
function walk(r, p, a, n, len, pull, bend = 0.35) {
  const pts = [[...p]];
  let v = 0;
  for (let i = 0; i < n; i++) {
    v += (r() - 0.5) * bend; v *= 0.86;
    a += v + (pull - a) * 0.06;
    p = [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len];
    pts.push([...p]);
  }
  return pts;
}
function toPath(pts) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    d += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`;
  }
  const l = pts[pts.length - 1];
  return d + ` L${l[0].toFixed(1)} ${l[1].toFixed(1)}`;
}
const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

function leaf(g, r, x, y, ang, size, delay) {
  // outer group places and turns the leaf; inner group scales from its base for the unfurl
  const outer = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(ang * 180 / Math.PI).toFixed(1)})` });
  const inner = el('g', { class: 'leaf' });
  inner.style.transformOrigin = '0 0';
  inner.style.transitionDelay = `${delay.toFixed(0)}ms`;
  const s = size, w = s * (0.38 + r() * 0.12);
  const col = LEAF_COLS[Math.floor(r() * LEAF_COLS.length)];
  inner.append(
    el('path', { d: `M0 0 C${s * 0.25} ${-w} ${s * 0.75} ${-w} ${s} 0 C${s * 0.75} ${w * 0.9} ${s * 0.25} ${w * 0.9} 0 0Z`, fill: col }),
    el('path', { d: `M${s * 0.05} 0 Q${s * 0.5} ${-w * 0.12} ${s * 0.92} 0`, stroke: 'rgba(235,227,211,.35)', 'stroke-width': Math.max(0.6, s * 0.03), fill: 'none' }),
  );
  outer.append(inner); g.append(outer);
}

function vine(svg, r, start, heading, pull, steps, step, width, t0) {
  const g = el('g', {});
  svg.append(g);
  const pts = walk(r, start, heading, steps, step, pull);
  const stem = el('path', { d: toPath(pts), class: 'stem', 'stroke-width': width });
  g.append(stem);
  const len = stem.getTotalLength();
  const dur = Math.min(2600, 700 + len * 1.6);
  stem.style.strokeDasharray = `${len}`;
  stem.style.strokeDashoffset = `${len}`;
  stem.style.transition = `stroke-dashoffset ${dur}ms cubic-bezier(.4,.1,.3,1) ${t0}ms`;
  // leaves alternate sides; tendril curls now and then
  let side = 1;
  for (let i = 2; i < pts.length - 1; i += 1 + Math.floor(r() * 2)) {
    const [x, y] = pts[i], [nx, ny] = pts[i + 1];
    const a = Math.atan2(ny - y, nx - x);
    const f = i / pts.length;
    const delay = t0 + dur * f * 0.95 + 120;
    const size = (step * 1.5 + r() * step) * (1 - f * 0.45);
    leaf(g, r, x, y, a + side * (0.7 + r() * 0.5), size, delay);
    side = -side;
    if (r() < 0.12 && f > 0.2) {
      const c = walk(r, [x, y], a - side * 1.2, 9, step * 0.35, a - side * 4.5, 0.15);
      const t = el('path', { d: toPath(c), class: 'stem', 'stroke-width': Math.max(0.7, width * 0.45) });
      g.append(t);
      const tl = t.getTotalLength();
      t.style.strokeDasharray = `${tl}`; t.style.strokeDashoffset = `${tl}`;
      t.style.transition = `stroke-dashoffset 900ms ease ${delay.toFixed(0)}ms`;
    }
  }
}

// where each set grows from. Coordinates are in the svg's own pixels.
export function growVines(svg, kind) {
  svg.replaceChildren();
  const { width: W, height: H } = svg.getBoundingClientRect();
  if (!W || !H) return;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const small = innerWidth < 760;
  const r = rng(kind === 'hero' ? 11 : kind === 'left' ? 29 : 47);
  const k = small ? 0.7 : 1;
  if (kind === 'hero') {
    // one trails in from the top edge and hangs, another creeps along the bottom from the left corner
    vine(svg, r, [W * 0.08, -6], Math.PI * 0.5, Math.PI * 0.42, Math.round(26 * k), 12 * k, 2.2, 200);
    vine(svg, r, [W * 0.18, -6], Math.PI * 0.55, Math.PI * 0.6, Math.round(14 * k), 11 * k, 1.6, 500);
    vine(svg, r, [-6, H * 0.96], -0.15, -0.05, Math.round((small ? 26 : 44)), 13 * k, 2.4, 400);
    vine(svg, r, [W * 0.3, H + 4], -Math.PI * 0.45, -0.3, Math.round(16 * k), 12 * k, 1.8, 900);
  } else {
    // a climber up the page edge, with a shorter second runner
    const x = kind === 'left' ? 18 * k : W - 18 * k;
    const lean = kind === 'left' ? 0.08 : -0.08;
    vine(svg, r, [x, H + 4], -Math.PI / 2 + lean, -Math.PI / 2, Math.round(H / (15 * k) * 0.8), 15 * k, 2.2, 0);
    vine(svg, r, [x + (kind === 'left' ? 14 : -14) * k, H + 4], -Math.PI / 2 - lean, -Math.PI / 2 + lean * 3, Math.round(H / (15 * k) * 0.35), 13 * k, 1.6, 600);
  }
}
