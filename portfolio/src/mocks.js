// Mocks: a helix scroll gallery and a closing orb of tiles, ported to plain CSS 3D from the React components Neel sent
// (helix-scroll-gallery, closing-tiles-sphere). The tiles are his pieces: live-shader stills for the real ones, stripe
// cards for the placeholders.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/playfair-display/wght-italic.css';
import './mocks.css';
import { still } from './pieces.js';
import { projects } from './data.js';

const COL = { interfaces: '#2c4c7c', brands: '#d4ac64', motion: '#e46434', games: '#cc2434' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// a stripe card for a placeholder piece
function card(p, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#1c1c1c'; x.fillRect(0, 0, w, h);
  const col = COL[p.area];
  ['#2c4c7c', '#d4ac64', '#e46434', '#cc2434'].forEach((s, i) => { x.fillStyle = s; x.globalAlpha = s === col ? 1 : 0.18; x.fillRect(0, h * 0.5 + i * h * 0.09, w, h * 0.07); });
  x.globalAlpha = 1; x.fillStyle = '#d1cfc0';
  x.font = `800 ${Math.round(w * 0.1)}px "Archivo Variable", sans-serif`; x.fillText(p.title, w * 0.07, h * 0.3);
  x.fillStyle = '#8e8a83'; x.font = `500 ${Math.round(w * 0.045)}px "JetBrains Mono Variable", monospace`; x.fillText(`${p.code} · placeholder`, w * 0.07, h * 0.4);
  return c.toDataURL('image/webp', 0.9);
}
async function images() {
  await document.fonts?.ready;
  const out = [];
  for (const p of projects) {
    const src = p.piece ? await still(p.piece, 640, 400) : card(p, 640, 400);
    out.push({ p, src });
  }
  return out;
}

/* ---------- helix ---------- */
function helix(list) {
  const wrap = document.querySelector('.helix-wrap'), stage = wrap.querySelector('.helix-stage'), root = wrap.querySelector('.helix');
  const cap = { code: stage.querySelector('.hc-code'), title: stage.querySelector('.hc-title'), kind: stage.querySelector('.hc-kind') };
  const perTurn = 7, step = 360 / perTurn, spins = 1.5;
  let cards = [], R = 0, pitch = 0, cw = 0, chh = 0;
  function build() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const stepRad = (Math.PI * 2) / perTurn;
    R = Math.max(140, Math.min(Math.min(w, h * 1.3) * 0.42, (h * 0.26) / (stepRad * 0.75 * 0.68)));
    cw = R * stepRad * 0.75; chh = cw * 0.68; pitch = chh * 0.45;
    const reach = Math.ceil((h / 2 + chh * 2) / pitch), travel = Math.ceil(spins * perTurn);
    root.innerHTML = ''; cards = [];
    for (let i = -reach; i <= reach + travel; i++) {
      const it = list[((i % list.length) + list.length) % list.length];
      const el = document.createElement('div');
      el.className = 'h-card'; el.style.width = `${cw}px`; el.style.height = `${chh}px`; el.style.setProperty('--c', COL[it.p.area]);
      el.innerHTML = `<div class="face" style="background-image:url(${it.src})"></div><div class="back" style="background-image:url(${it.src})"></div>`;
      el.title = it.p.title;
      el.addEventListener('click', () => { location.href = `./index.html#${it.p.id}`; });
      const lean = Math.atan(pitch / (R * stepRad)) * 180 / Math.PI;
      el.style.transform = `translate(-50%,-50%) translateY(${-i * pitch}px) rotateY(${i * step}deg) translateZ(${R}px) skewY(${-lean}deg)`;
      root.appendChild(el); cards.push({ el, i, it });
    }
  }
  let cur = 0;
  function frame() {
    const r = wrap.getBoundingClientRect();
    const prog = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    const target = prog * spins * 360;
    cur = reduce ? target : cur + (target - cur) * 0.12;
    // turn and travel together, so the cards ride the spiral up
    root.style.transform = `translateY(${(cur / step) * pitch}px) rotateY(${-cur}deg)`;
    // the card facing us names itself
    const front = Math.round(cur / step);
    const c = cards.find((k) => k.i === front);
    if (c && cap.title.textContent !== c.it.p.title) {
      cap.code.textContent = c.it.p.code; cap.title.textContent = c.it.p.title; cap.kind.textContent = c.it.p.kind;
    }
    requestAnimationFrame(frame);
  }
  build(); addEventListener('resize', build); requestAnimationFrame(frame);
}

/* ---------- tile orb ---------- */
function orb(list) {
  const sec = document.querySelector('.orb'), world = sec.querySelector('.orb-world'), btn = sec.querySelector('.orb-btn');
  const rows = 5, perRow = 14;
  let R = 0;
  function build() {
    const h = sec.clientHeight;
    R = Math.max(700, h * 1.05);
    const tw = (2 * Math.PI * R / perRow) * 0.62, th = tw * 0.66;
    world.innerHTML = '';
    let n = 0;
    for (let row = 0; row < rows; row++) {
      const lat = (row - (rows - 1) / 2) * 15;
      for (let k = 0; k < perRow; k++) {
        const it = list[n++ % list.length];
        const lon = k * (360 / perRow) + (row % 2) * (180 / perRow);
        const el = document.createElement('div');
        el.className = 'o-tile'; el.style.width = `${tw}px`; el.style.height = `${th}px`;
        el.style.backgroundImage = `url(${it.src})`; el.style.setProperty('--c', COL[it.p.area]);
        el.style.transform = `translate(-50%,-50%) rotateY(${lon}deg) rotateX(${lat}deg) translateZ(${-R}px)`;
        world.appendChild(el);
      }
    }
  }
  let a = 0, speed = 1, boost = 1, last = performance.now();
  btn.addEventListener('pointerenter', () => { boost = 3.5; }); btn.addEventListener('pointerleave', () => { boost = 1; });
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    speed += (boost - speed) * 0.05;
    if (!reduce) a += dt * 4 * speed;
    // the camera sits a little behind the centre, so the far wall fills the view
    world.style.transform = `translateZ(${900 - R * 0.35}px) rotateX(4deg) rotateY(${a}deg)`;
    requestAnimationFrame(frame);
  }
  build(); addEventListener('resize', build); requestAnimationFrame(frame);
}

images().then((list) => { helix(list); orb(list); });
