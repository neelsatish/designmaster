// Two ways to show the pieces, ported to plain CSS 3D from the React components Neel sent:
// - helix: a pinned section where the pieces ride a spiral that turns as you scroll (helix-scroll-gallery);
// - orb: the closing scene, every piece on the inside of a slowly turning sphere round a button (closing-tiles-sphere).
// Each item is { p: project, html: the tile's inner markup }. Clicking a tile goes to #<project id>.
import { still } from './pieces.js';
import { projects } from './data.js';

const COL = { interfaces: 'var(--navy)', brands: 'var(--gold)', motion: 'var(--orange)', games: 'var(--red)' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HEX = { interfaces: '#2c4c7c', brands: '#d4ac64', motion: '#e46434', games: '#cc2434' };

// a stripe card for a placeholder piece
function card(p, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#1c1c1c'; x.fillRect(0, 0, w, h);
  const col = HEX[p.area];
  ['#2c4c7c', '#d4ac64', '#e46434', '#cc2434'].forEach((s, i) => { x.fillStyle = s; x.globalAlpha = s === col ? 1 : 0.18; x.fillRect(0, h * 0.5 + i * h * 0.09, w, h * 0.07); });
  x.globalAlpha = 1; x.fillStyle = '#d1cfc0';
  x.font = `800 ${Math.round(w * 0.1)}px "Archivo Variable", sans-serif`; x.fillText(p.title, w * 0.07, h * 0.3);
  x.fillStyle = '#8e8a83'; x.font = `500 ${Math.round(w * 0.045)}px "JetBrains Mono Variable", monospace`; x.fillText(`${p.code} · placeholder`, w * 0.07, h * 0.4);
  return c.toDataURL('image/webp', 0.9);
}
export async function tiles() {
  await document.fonts?.ready;
  const out = [];
  for (const p of projects) {
    const src = p.piece ? await still(p.piece, 640, 400) : card(p, 640, 400);
    out.push({ p, html: `<img alt="" src="${src}">` });
  }
  return out;
}

const visible = (el, cb) => new IntersectionObserver(([e]) => cb(e.isIntersecting)).observe(el);

export function helix(wrap, list, { href = (p) => `#${p.id}` } = {}) {
  const stage = wrap.querySelector('.helix-stage'), root = wrap.querySelector('.helix');
  const cap = { code: wrap.querySelector('.hc-code'), title: wrap.querySelector('.hc-title'), kind: wrap.querySelector('.hc-kind') };
  const perTurn = 7, step = 360 / perTurn, spins = 1.5;
  let cards = [], pitch = 0;
  function build() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const stepRad = (Math.PI * 2) / perTurn;
    const R = Math.max(140, Math.min(Math.min(w, h * 1.3) * 0.42, (h * 0.26) / (stepRad * 0.75 * 0.68)));
    const cw = R * stepRad * 0.75, ch = cw * 0.68;
    pitch = ch * 0.45;
    const lean = (Math.atan(pitch / (R * stepRad)) * 180) / Math.PI;
    const reach = Math.ceil((h / 2 + ch * 2) / pitch), travel = Math.ceil(spins * perTurn);
    root.innerHTML = ''; cards = [];
    for (let i = -reach; i <= reach + travel; i++) {
      const it = list[((i % list.length) + list.length) % list.length];
      const el = document.createElement('a');
      el.className = 'h-card'; el.href = href(it.p); el.tabIndex = -1; el.setAttribute('aria-label', it.p.title);
      el.style.width = `${cw}px`; el.style.height = `${ch}px`; el.style.setProperty('--c', COL[it.p.area]);
      el.innerHTML = `<span class="face">${it.html}</span><span class="back">${it.html}</span>`;
      el.style.transform = `translate(-50%,-50%) translateY(${-i * pitch}px) rotateY(${i * step}deg) translateZ(${R}px) skewY(${-lean}deg)`;
      root.appendChild(el); cards.push({ i, it });
    }
  }
  let cur = 0, on = false, raf = 0;
  function frame() {
    raf = 0;
    const r = wrap.getBoundingClientRect();
    const prog = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    const target = prog * spins * 360;
    cur = reduce ? target : cur + (target - cur) * 0.12;
    // turn and travel together, so the cards ride the spiral up
    root.style.transform = `translateY(${(cur / step) * pitch}px) rotateY(${-cur}deg)`;
    const c = cards.find((k) => k.i === Math.round(cur / step));
    if (c && cap.title.textContent !== c.it.p.title) {
      cap.code.textContent = c.it.p.code; cap.title.textContent = c.it.p.title; cap.kind.textContent = c.it.p.kind;
    }
    if (on) raf = requestAnimationFrame(frame);
  }
  build(); addEventListener('resize', build);
  visible(wrap, (v) => { on = v; if (v && !raf) raf = requestAnimationFrame(frame); });
}

export function orb(sec, list, { href = (p) => `#${p.id}` } = {}) {
  const world = sec.querySelector('.orb-world'), btn = sec.querySelector('.orb-btn');
  const rows = 5, perRow = 14;
  let R = 0;
  function build() {
    R = Math.max(700, sec.clientHeight * 1.05);
    const tw = ((2 * Math.PI * R) / perRow) * 0.62, th = tw * 0.66;
    world.innerHTML = '';
    let n = 0;
    for (let row = 0; row < rows; row++) {
      const lat = (row - (rows - 1) / 2) * 15;
      for (let k = 0; k < perRow; k++) {
        const it = list[n++ % list.length];
        const lon = k * (360 / perRow) + (row % 2) * (180 / perRow);
        const el = document.createElement('a');
        el.className = 'o-tile'; el.href = href(it.p); el.tabIndex = -1; el.setAttribute('aria-label', it.p.title);
        el.style.width = `${tw}px`; el.style.height = `${th}px`; el.style.setProperty('--c', COL[it.p.area]);
        el.innerHTML = it.html;
        el.style.transform = `translate(-50%,-50%) rotateY(${lon}deg) rotateX(${lat}deg) translateZ(${-R}px)`;
        world.appendChild(el);
      }
    }
  }
  let a = 0, speed = 1, boost = 1, last = performance.now(), on = false, raf = 0;
  btn.addEventListener('pointerenter', () => { boost = 3.5; }); btn.addEventListener('pointerleave', () => { boost = 1; });
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    speed += (boost - speed) * 0.05;
    if (!reduce) a += dt * 4 * speed;
    // the camera sits a little behind the centre, so the far wall fills the view
    world.style.transform = `translateZ(${900 - R * 0.35}px) rotateX(4deg) rotateY(${a}deg)`;
    if (on) raf = requestAnimationFrame(frame);
  }
  build(); addEventListener('resize', build);
  visible(sec, (v) => { on = v; last = performance.now(); if (v && !raf) raf = requestAnimationFrame(frame); });
}
