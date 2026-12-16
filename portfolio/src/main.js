import '@fontsource-variable/inter';
import '@fontsource/instrument-serif';
import '@fontsource-variable/jetbrains-mono';
import './style.css';
import gsap from 'gsap';
import { galaxies as G, projects, byGalaxy } from './data.js';
import { artFor } from './art.js';
import { createScene } from './scene.js';
import { createContours } from './contours.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const arrow = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5"/></svg>';
const plural = (n) => `${n} piece${n === 1 ? "" : "s"}`;

const S = createScene($('#sky'), G);
const cam = S.camera;
const noGL = document.documentElement.classList.contains('no-webgl'); // no 3D: jumps become fades
const root = document.documentElement;
const skyView = $('.sky-view'), deckView = $('.deck-view'), deck = $('.deck');
const backBtn = $('.back'), flash = $('.flash');
const detail = $('.detail'), panel = $('.panel');
const allDlg = $('.all');
const contours = createContours($('.contours'));
const announce = (t) => { $('#announce').textContent = t; };

const veil = document.createElement('div');
veil.className = 'veil';
document.body.append(veil);

let view = 'sky'; // 'sky' | 'galaxy'
let gi = -1; // galaxy index we are in
let busy = false;
let items = []; // projects in the current galaxy
let active = 0;
const pos = { v: 0 }; // continuous deck position (tweened)
let openProject = null;
let lastFocus = null;

$('.num').textContent = projects.length;

/* ---------------- sky: galaxy buttons ---------------- */
$('.gx-list').innerHTML = G.map((g, i) => {
  const n = byGalaxy(g.id).length;
  return `<li><button class="gx" type="button" data-i="${i}" style="--g:${g.hue}" aria-label="${esc(g.name)}, ${plural(n)}">
    <span class="gx-ring"></span>
    <span class="gx-label" aria-hidden="true"><span class="gx-name">${esc(g.name)}</span><span class="gx-meta"><i>●</i> ${plural(n)}</span><span class="gx-cta">Fly in</span></span>
  </button></li>`;
}).join('');
const gxBtns = $$('.gx');
gxBtns.forEach((b) => {
  const i = +b.dataset.i;
  b.addEventListener('pointerenter', () => { if (view === 'sky') S.state.hover = i; });
  b.addEventListener('pointerleave', () => { if (view === 'sky' && S.state.hover === i) S.state.hover = -1; });
  b.addEventListener('focus', () => { if (view === 'sky') S.state.hover = i; });
  b.addEventListener('blur', () => { if (view === 'sky' && S.state.hover === i) S.state.hover = -1; });
  b.addEventListener('click', () => go(G[i].id));
});

function placeLabels() {
  if (view !== 'sky' && !busy) return;
  const info = S.screenInfo();
  info.forEach((p, i) => {
    const r = Math.max(36, p.r * 0.92);
    const b = gxBtns[i];
    b.style.width = b.style.height = `${r * 2}px`;
    b.style.transform = `translate(${p.x - r}px, ${p.y - r}px)`;
  });
}
gsap.ticker.add(placeLabels);

addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  S.state.mouse.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
});

/* ---------------- camera moves ---------------- */
const SKY_POS = { x: 0, y: 0, z: 12 };
const projUpdate = () => cam.updateProjectionMatrix();
const done = (tl) => new Promise((res) => {
  tl.eventCallback('onComplete', res);
  if (tl.duration() === 0 || tl.progress() === 1) res();
});
// Fade the black veil; a zero duration sets it at once.
const fadeVeil = (to, dur) => (dur ? done(gsap.to(veil, { opacity: to, duration: dur, overwrite: true })) : (gsap.set(veil, { opacity: to, overwrite: true }), Promise.resolve()));

function setInside(i) {
  const { eye, look } = S.interior(i);
  cam.position.copy(eye);
  S.state.look.copy(look);
  cam.fov = 58;
  projUpdate();
}

async function enterGalaxy(i, instant = false) {
  busy = true;
  gi = i;
  const g = G[i];
  root.style.setProperty('--hue', g.hue);
  S.warp.color.set(g.hue).lerp(S.warp.color.clone().set('#ffffff'), 0.45);
  S.state.hover = i;
  S.state.dir = 1;
  buildDeck(i);
  backBtn.hidden = false;

  if (instant || reduce || noGL) {
    await fadeVeil(1, instant ? 0 : 0.25);
    skyView.hidden = true;
    S.state.focus = i;
    setInside(i);
    showDeck(true);
    await fadeVeil(0, 0.35);
  } else {
    const { eye, look } = S.interior(i);
    const away = cam.position.clone().sub(S.galaxies[i].group.position).normalize().multiplyScalar(0.9).add(cam.position);
    const tl = gsap.timeline();
    tl.to(skyView, { autoAlpha: 0, duration: 0.3 }, 0)
      // anticipation: a small pull back before the jump
      .to(cam.position, { x: away.x, y: away.y, z: away.z, duration: 0.4, ease: 'power2.out' }, 0)
      .to(cam, { fov: 44, duration: 0.4, ease: 'power2.out', onUpdate: projUpdate }, 0)
      .to(S.state.look, { x: S.galaxies[i].group.position.x, y: S.galaxies[i].group.position.y, z: S.galaxies[i].group.position.z, duration: 0.5, ease: 'power2.inOut' }, 0)
      .add(() => { S.state.focus = i; }, 0.35)
      // the jump
      .to(S.state, { warp: 1, duration: 0.55, ease: 'power2.in' }, 0.35)
      .to(cam, { fov: 82, duration: 0.85, ease: 'power3.in', onUpdate: projUpdate }, 0.35)
      .to(cam.position, { x: eye.x, y: eye.y, z: eye.z, duration: 1.15, ease: 'power3.inOut' }, 0.4)
      .to(S.state.look, { x: look.x, y: look.y, z: look.z, duration: 0.9, ease: 'power2.inOut' }, 0.75)
      // arrival
      .to(flash, { opacity: 0.55, duration: 0.1, ease: 'none' }, 1.22)
      .to(flash, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 1.32)
      .to(S.state, { warp: 0, duration: 0.8, ease: 'power2.out' }, 1.25)
      .to(cam, { fov: 58, duration: 0.9, ease: 'power3.out', onUpdate: projUpdate }, 1.2)
      .add(() => { skyView.hidden = true; showDeck(); }, 1.3);
    await done(tl);
  }
  busy = false;
  announce(`${g.name}. ${plural(items.length)}.`);
}

async function exitGalaxy(instant = false) {
  busy = true;
  hideDeck();
  backBtn.hidden = true;
  S.state.dir = -1;
  const from = gi;
  if (instant || reduce || noGL) {
    await fadeVeil(1, instant ? 0 : 0.25);
    S.state.focus = -1;
    S.state.yaw = 0;
    cam.position.set(SKY_POS.x, SKY_POS.y, SKY_POS.z);
    S.state.look.set(0, 0, 0);
    cam.fov = 50; projUpdate();
    showSky();
    await fadeVeil(0, 0.35);
  } else {
    const tl = gsap.timeline();
    tl.to(S.state, { warp: 0.75, duration: 0.4, ease: 'power2.in' }, 0)
      .to(S.state, { yaw: 0, duration: 0.6 }, 0)
      .to(cam, { fov: 72, duration: 0.45, ease: 'power2.in', onUpdate: projUpdate }, 0)
      .add(() => { S.state.focus = -1; }, 0.3)
      .to(cam.position, { ...SKY_POS, duration: 1.1, ease: 'power3.inOut' }, 0.2)
      .to(S.state.look, { x: 0, y: 0, z: 0, duration: 1.1, ease: 'power3.inOut' }, 0.2)
      .to(S.state, { warp: 0, duration: 0.6, ease: 'power2.out' }, 0.75)
      .to(cam, { fov: 50, duration: 0.8, ease: 'power3.out', onUpdate: projUpdate }, 0.6)
      .add(showSky, 0.9);
    await done(tl);
  }
  S.state.hover = -1;
  gi = -1;
  busy = false;
  announce('Back in the sky.');
  gxBtns[from]?.focus({ preventScroll: true });
}

function showSky() {
  skyView.hidden = false;
  view = 'sky';
  gsap.fromTo(skyView, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduce ? 0 : 0.5 });
}

/* ---------------- deck ---------------- */
function buildDeck(i) {
  const g = G[i];
  items = byGalaxy(g.id);
  $('#deck-title').textContent = g.name;
  $('.deck-line').textContent = g.line;
  deck.innerHTML = items.map((p, j) => `
    <button class="card" type="button" role="listitem" data-j="${j}" aria-label="${esc(p.title)}. Open">
      <div class="card-art">${artFor(p.art)}</div>
      <div class="card-body">
        <span class="kind">${esc(p.kind)}</span>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.line)}</p>
        <span class="card-open">Open ${arrow}</span>
      </div>
    </button>`).join('');
  active = 0;
  pos.v = 0;
  S.state.yaw = 0;
  layoutDeck();
  updateNav();
}

const cards = () => $$('.card', deck);
let intro = []; // per-card entrance offsets (depth, opacity)
function layoutDeck() {
  const mobile = innerWidth <= 700;
  const P = mobile ? 600 : 1100;
  const step = mobile ? 30 : 26;
  deck.style.perspective = `${P}px`;
  cards().forEach((c, j) => {
    const d = j - pos.v;
    const a = Math.abs(d);
    const theta = d * step;
    const k = intro[j] || { z: 0, o: 1 };
    c.style.transform = `translate(-50%, -50%) translateZ(${P}px) rotateY(${-theta}deg) translateZ(${-P - a * 90 + k.z}px)`;
    // side cards stay opaque (so the sky never shows through them) and dim with a veil instead
    c.style.opacity = (Math.max(0, Math.min(1, 1 - (a - 1.5) * 1.6)) * k.o).toFixed(3);
    c.style.setProperty('--dim', Math.min(0.72, a * 0.5).toFixed(3));
    c.style.zIndex = String(100 - Math.round(a * 10));
    c.style.pointerEvents = a > 1.6 ? 'none' : '';
    c.classList.toggle('is-active', j === active);
    c.tabIndex = j === active ? 0 : -1;
  });
}

function updateNav() {
  $('.count').textContent = `${active + 1} / ${items.length}`;
  $('.prev').disabled = active === 0;
  $('.next').disabled = active === items.length - 1;
}

function moveTo(j, focus = true) {
  j = Math.max(0, Math.min(items.length - 1, j));
  if (j === active && Math.abs(pos.v - j) < 0.01) return;
  active = j;
  updateNav();
  gsap.to(pos, { v: j, duration: reduce ? 0 : 0.7, ease: 'power3.out', onUpdate: layoutDeck, overwrite: true });
  gsap.to(S.state, { yaw: -(j - (items.length - 1) / 2) * 0.06, duration: reduce ? 0 : 1.2, ease: 'power2.out', overwrite: true });
  layoutDeck();
  if (focus && deck.contains(document.activeElement)) cards()[j].focus({ preventScroll: true });
}

function showDeck(instant = false) {
  view = 'galaxy';
  deckView.hidden = false;
  const cs = cards();
  if (instant || reduce) {
    gsap.set(deckView, { autoAlpha: 1 });
  } else {
    gsap.set(deckView, { autoAlpha: 1 });
    gsap.from('.deck-head > *', { autoAlpha: 0, y: 12, duration: 0.6, stagger: 0.08, ease: 'power3.out' });
    gsap.from('.deck-nav, .deck-hint', { autoAlpha: 0, duration: 0.6, delay: 0.4 });
    // cards arrive out of the depth they were flown through
    intro = cs.map(() => ({ z: -1400, o: 0 }));
    layoutDeck();
    intro.forEach((k, j) => gsap.to(k, { z: 0, o: 1, duration: 1, delay: 0.05 + j * 0.08, ease: 'expo.out', onUpdate: layoutDeck }));
  }
  setTimeout(() => cs[0]?.focus({ preventScroll: true }), instant || reduce ? 0 : 450);
}
function hideDeck() {
  gsap.to(deckView, { autoAlpha: 0, duration: reduce ? 0 : 0.25, onComplete: () => { deckView.hidden = true; } });
}

deck.addEventListener('click', (e) => {
  const c = e.target.closest('.card');
  if (!c || dragged) return;
  const j = +c.dataset.j;
  if (j !== active) moveTo(j, false);
  go(items[j].id);
});
$('.prev').addEventListener('click', () => moveTo(active - 1));
$('.next').addEventListener('click', () => moveTo(active + 1));

// Wheel / trackpad: one card per gesture, with a short lock so a trackpad flick doesn't skip three.
let wheelAcc = 0, wheelLock = 0;
addEventListener('wheel', (e) => {
  if (view !== 'galaxy' || busy || !detail.hidden || !allDlg.hidden) return;
  const now = performance.now();
  wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (now < wheelLock) { wheelAcc = 0; return; }
  if (Math.abs(wheelAcc) > 40) {
    moveTo(active + Math.sign(wheelAcc), false);
    wheelAcc = 0;
    wheelLock = now + 420;
  }
}, { passive: true });

// Touch / pen drag on the deck.
let drag = null, dragged = false;
deck.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' || busy) return;
  drag = { x: e.clientX, y: e.clientY, start: pos.v, t: performance.now(), lastX: e.clientX, lastT: performance.now(), vx: 0 };
  dragged = false;
});
addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!dragged && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) dragged = true;
  if (!dragged) return;
  const w = cards()[0]?.offsetWidth || 300;
  const now = performance.now();
  drag.vx = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
  drag.lastX = e.clientX; drag.lastT = now;
  pos.v = Math.max(-0.4, Math.min(items.length - 0.6, drag.start - dx / (w * 0.85)));
  gsap.killTweensOf(pos);
  layoutDeck();
});
const endDrag = () => {
  if (!drag) return;
  if (dragged) {
    const flick = Math.abs(drag.vx) > 0.4 ? -Math.sign(drag.vx) * 0.6 : 0;
    const j = Math.round(pos.v + flick);
    active = -1; // force the tween even if j equals the old index
    moveTo(j, false);
    setTimeout(() => { dragged = false; }, 50);
  }
  drag = null;
};
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

/* ---------------- project detail ---------------- */
function fillDetail(p) {
  const g = G.find((x) => x.id === p.galaxy);
  const sib = byGalaxy(p.galaxy);
  const next = sib[(sib.indexOf(p) + 1) % sib.length];
  root.style.setProperty('--hue', g.hue);
  const art = artFor(p.art);
  $('.panel-art').innerHTML = art;
  $('.panel-art').style.background = (art.match(/fill="(#[0-9a-f]+)"/i) || [])[1] || '#000';
  $('.panel .meta').textContent = `${g.name} · ${p.kind}`;
  $('#d-title').textContent = p.title;
  $('.panel .lead').textContent = p.line;
  $('.did').innerHTML = p.did.map((d) => `<li>${esc(d)}</li>`).join('');
  $('.stack').innerHTML = p.stack.map((d) => `<li>${esc(d)}</li>`).join('');
  $('.draft-note').hidden = !p.draft;
  $('.panel-actions').innerHTML =
    (p.repo ? `<a class="btn solid" href="${esc(p.repo)}" target="_blank" rel="noopener">View code on GitHub</a>` : '') +
    (next !== p ? `<button class="btn link" type="button" data-next="${esc(next.id)}">Next: ${esc(next.title)} ${arrow}</button>` : '');
  $('.btn.link svg', panel)?.setAttribute('style', 'width:16px;height:16px');
}

async function openDetail(p) {
  const from = cards().find((c) => items[+c.dataset.j]?.id === p.id);
  lastFocus = from || document.activeElement;
  fillDetail(p);
  openProject = p.id;
  detail.hidden = false;
  contours.start();
  $('.panel-body').scrollTop = 0;
  panel.scrollTop = 0;
  const to = panel.getBoundingClientRect();
  const fr = from && from.style.opacity !== '0' ? from.getBoundingClientRect() : null;
  gsap.killTweensOf([panel, '.detail-scrim', '.panel-body > *']);
  if (fr && !reduce) {
    gsap.fromTo(panel, {
      x: fr.left - to.left, y: fr.top - to.top, scaleX: fr.width / to.width, scaleY: fr.height / to.height, opacity: 0.6,
    }, { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1, duration: 0.6, ease: 'expo.out' });
    gsap.from('.panel-body > *', { autoAlpha: 0, y: 10, duration: 0.45, delay: 0.18, stagger: 0.03, ease: 'power2.out' });
  } else {
    gsap.fromTo(panel, { opacity: 0, y: reduce ? 0 : 16 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' });
  }
  gsap.fromTo('.detail-scrim', { opacity: 0 }, { opacity: 1, duration: 0.35 });
  $('.close', panel).focus({ preventScroll: true });
  announce(`${p.title} opened.`);
}

async function closeDetail(instant = false) {
  if (detail.hidden) return;
  const p = projects.find((x) => x.id === openProject);
  openProject = null;
  const tl = gsap.timeline();
  tl.to(panel, { opacity: 0, y: reduce || instant ? 0 : 12, scale: reduce || instant ? 1 : 0.98, duration: instant ? 0 : 0.25, ease: 'power2.in' }, 0)
    .to('.detail-scrim', { opacity: 0, duration: instant ? 0 : 0.25 }, 0);
  await done(tl);
  detail.hidden = true;
  contours.stop();
  gsap.set(panel, { clearProps: 'all' });
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  if (p) announce(`${p.title} closed.`);
}

$('.close', panel).addEventListener('click', () => go(G[gi]?.id || ''));
$('.detail-scrim').addEventListener('click', () => go(G[gi]?.id || ''));
panel.addEventListener('click', (e) => {
  const n = e.target.closest('[data-next]');
  if (n) go(n.dataset.next);
});

/* ---------------- all projects list ---------------- */
$('.all-groups').innerHTML = G.map((g) => `
  <section class="group" style="--g:${g.hue}">
    <h3>${esc(g.name)}</h3>
    <ul>${byGalaxy(g.id).map((p) => `
      <li><button class="row" type="button" data-p="${p.id}"><b>${esc(p.title)}</b><span>${esc(p.line)}</span><em>${esc(p.kind)}</em></button></li>`).join('')}
    </ul>
  </section>`).join('');

let allReturn = null;
function openAll() {
  allReturn = document.activeElement;
  allDlg.hidden = false;
  gsap.fromTo(allDlg, { opacity: 0 }, { opacity: 1, duration: reduce ? 0 : 0.25 });
  gsap.from('.group', { y: reduce ? 0 : 14, opacity: 0, duration: 0.4, stagger: 0.05, ease: 'power2.out' });
  $('.close-all').focus({ preventScroll: true });
}
function closeAll(restore = true) {
  if (allDlg.hidden) return;
  gsap.to(allDlg, { opacity: 0, duration: reduce ? 0 : 0.2, onComplete: () => { allDlg.hidden = true; } });
  if (restore && allReturn && document.contains(allReturn)) allReturn.focus({ preventScroll: true });
}
$$('[data-open-all]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openAll(); }));
$('.close-all').addEventListener('click', () => closeAll());
allDlg.addEventListener('click', (e) => {
  const r = e.target.closest('[data-p]');
  if (!r) return;
  closeAll(false);
  go(r.dataset.p, { fromList: true });
});

/* ---------------- routing ----------------
   #tools        → inside a galaxy
   #myriad       → that project open, inside its galaxy
   (no hash)     → the sky                                                  */
let pending = null;
function go(id, opts = {}) {
  if (location.hash.slice(1) === id) return route(opts);
  if (id) { pending = opts; location.hash = id; return; }
  try {
    history.pushState(null, '', location.pathname + location.search); // clear the hash without a jump
  } catch {
    pending = opts; location.hash = ''; return; // sandboxed frames may refuse pushState
  }
  route(opts);
}
addEventListener('hashchange', () => route(pending || {}));

let routing = Promise.resolve();
function route(opts = {}) {
  pending = null;
  routing = routing.then(() => doRoute(location.hash.slice(1), opts)).catch((e) => console.error(e));
  return routing;
}
async function doRoute(id, { fromList = false, first = false } = {}) {
  const gIdx = G.findIndex((g) => g.id === id);
  const proj = projects.find((p) => p.id === id);
  if (!id || (gIdx < 0 && !proj)) {
    await closeDetail(true);
    if (view === 'galaxy') await exitGalaxy(first);
    return;
  }
  const targetG = gIdx >= 0 ? gIdx : G.findIndex((g) => g.id === proj.galaxy);
  if (view === 'galaxy' && gi !== targetG) {
    await closeDetail(true);
    await exitGalaxy(true);
  }
  if (view !== 'galaxy') await enterGalaxy(targetG, first || fromList || !!proj);
  if (proj) {
    if (openProject === proj.id) return;
    if (openProject) await closeDetail(true);
    const j = items.indexOf(proj);
    if (j !== active) { moveTo(j, false); await new Promise((r) => setTimeout(r, reduce ? 0 : 250)); }
    await openDetail(proj);
  } else {
    await closeDetail();
  }
}

backBtn.addEventListener('click', () => go(''));
$('[data-home]').addEventListener('click', (e) => { e.preventDefault(); closeAll(false); go(''); });

/* ---------------- keyboard ---------------- */
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!allDlg.hidden) return closeAll();
    if (!detail.hidden) return go(G[gi]?.id || '');
    if (view === 'galaxy' && !busy) return go('');
  }
  if (!allDlg.hidden || !detail.hidden) {
    if (e.key === 'Tab') trapFocus(e, !allDlg.hidden ? allDlg : panel);
    return;
  }
  if (view === 'galaxy' && !busy) {
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); moveTo(active + 1); }
    if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); moveTo(active - 1); }
    if (e.key === 'Home') { e.preventDefault(); moveTo(0); }
    if (e.key === 'End') { e.preventDefault(); moveTo(items.length - 1); }
  }
  if (view === 'sky' && ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
    const cur = gxBtns.indexOf(document.activeElement);
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    gxBtns[(cur + step + gxBtns.length) % gxBtns.length].focus();
    e.preventDefault();
  }
});
function trapFocus(e, box) {
  const f = $$('button, a[href]', box).filter((el) => !el.hidden && el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ---------------- resize ---------------- */
let rz;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    S.layout();
    if (view === 'galaxy' && !busy) setInside(gi);
    layoutDeck();
  }, 120);
});

/* ---------------- start ---------------- */
if (!reduce) {
  gsap.from('.intro > *', { autoAlpha: 0, y: 16, duration: 1, stagger: 0.12, delay: 0.3, ease: 'power3.out' });
  gsap.from(cam.position, { z: 20, duration: 2.4, ease: 'power3.out' });
  gsap.from('.gx-label', { autoAlpha: 0, duration: 0.8, delay: 1, stagger: 0.1 });
}
route({ first: true });
