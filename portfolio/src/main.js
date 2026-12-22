import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/playfair-display/wght-italic.css';
import './style.css';
import './showcase.css';
import './catalogue.css';
import { createCatalogue, COLOURS, COLOUR_NAMES } from './catalogue.js';
import { helix, orb, tiles } from './showcase.js';
import { areas, projects, byArea } from './data.js';
import { artFor } from './art.js';
import { live, still } from './pieces.js';
import { buildChart, ACROSS } from './chart.js';
import { createStars } from './stars.js';
import { SUN_EL, SKY_PAD } from './sky.js';
import { createContours } from './contours.js';
import { warp } from './warp.js';
import { psxScale } from './psx.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const arrow = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5"/></svg>';
const plural = (n) => `${n} piece${n === 1 ? '' : 's'}`;
const announce = (t) => { $('#announce').textContent = t; };
const areaOf = (p) => areas.find((a) => a.id === p.area);

/* ---------------- hero: the title, the sky and the voyage ---------------- */
const stars = createStars($('.starfield'));
buildChart($('.chart'), areas);
// the scene: the horizon sits a little above the title, and the planet glows in the sky above it
const wrap = $('.hero-wrap'), voyageEl = $('.voyage'), sky = $('.sky');
let voyage = null;
const fig = $('.chart'), wide = matchMedia('(min-width: 881px)');
let placed = null;
function placeScene() {
  const w = wrap.getBoundingClientRect(), h = $('#hero-title').getBoundingClientRect();
  if (!w.width || !w.height) return;                      // hidden (in the castle): keep the last layout
  const hy = Math.max(160, h.top - w.top - (wide.matches ? 48 : 30)); // the horizon, in px from the top of the hero
  // a huge planet far off: its lower part sinks behind the horizon, and the mist softens it
  const r = wide.matches ? Math.min(hy * 0.56, w.width * 0.15) : Math.min(hy * 0.5, w.width * 0.3);
  const size = r * ACROSS, cx = w.width * (wide.matches ? 0.7 : 0.62), cy = hy - r * 0.38;
  // the sky layer reaches past the screen (SKY_PAD)
  fig.style.width = `${size}px`; fig.style.left = `${cx - size / 2 + w.width * SKY_PAD.l}px`; fig.style.top = `${cy - size / 2 + w.height * SKY_PAD.t}px`;
  wrap.style.setProperty('--hz', `${hy}px`);
  // the sun sets just right of the planet (the side it lights); the boat floats out in its path of light
  const sx = Math.min(cx + r * (wide.matches ? 1.3 : 1.1), w.width * (wide.matches ? 0.86 : 0.9)) / w.width;
  const asp = w.width / w.height, sun = [Math.atan(-(sx * asp - asp / 2) / 1.1), SUN_EL];
  stars?.place(1 - hy / w.height, sun);
  // the ribbon falls to the left of the planet's rings
  const rx = wide.matches ? Math.max(0.24, (cx - r * 2.7) / w.width) : 0.2;
  placed = [1 - hy / w.height, [cx / w.width, 1 - cy / w.height, r / w.height], rx, sx - 0.015, sun];
  voyage?.place(...placed);
}
// scrolling through the voyage section flies the camera; the copy fades as it leaves, and the end fades into the page
const copy = $('.hero');
function onScroll() {
  const r = voyageEl.getBoundingClientRect(), travel = r.height - wrap.offsetHeight;
  const p = Math.min(1, Math.max(0, -r.top / Math.max(1, travel)));
  voyage?.scroll(p);
  const c = 1 - Math.min(1, Math.max(0, (p - 0.02) / 0.16));
  wrap.style.setProperty('--copy', c.toFixed(3));
  copy.toggleAttribute('inert', c < 0.5);
  showYeah(framed && !warping);
}
let framed = false; // whether the laptop is framed (voyage.js)
addEventListener('scroll', onScroll, { passive: true });
// the laptop's screen asks "Ready?"; the answer, "Yeah", rises on the HUD once the laptop is framed, and warps to the work
// (for now the plain index: the castle is parked while the second part is reworked; set CASTLE to bring it back)
const CASTLE = false;
const yeah = $('.yeah');
let warping = false;
const showYeah = (on) => { yeah.classList.toggle('on', on); yeah.toggleAttribute('inert', !on); };
showYeah(false);
import('./voyage.js').then(({ createVoyage }) => createVoyage($('.voyage-gl'), {
  // the sky moves in whole PS1 pixels, so its pixels stay on the sea's grid
  onView({ dx, dy }) { const k = psxScale(); sky.style.setProperty('--sx', `${Math.round(dx / k) * k}px`); sky.style.setProperty('--sy', `${Math.round(dy / k) * k}px`); },
  onFramed(on) { framed = on; if (on) loadFormation(); showYeah(on && !warping); },
})).then((v) => { voyage = v; if (placed) v?.place(...placed); onScroll(); });
yeah.addEventListener('click', async () => {
  if (warping || !voyage) return;
  warping = true; showYeah(false);
  const land = () => go('work');
  if (!reduce) voyage.dive(900 * (window.__WARP_SLOW || 1));
  const r = wrap.getBoundingClientRect();
  await warp($('.warp'), { from: [0.5, (r.top + r.height * 0.45) / innerHeight], land, reduce });
  warping = false;
});
new ResizeObserver(placeScene).observe(wrap);
document.fonts?.ready.then(placeScene);
if (!reduce) addEventListener('pointermove', (e) => {
  const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
  wrap.style.setProperty('--px', `${(-x * 14).toFixed(1)}px`);
  wrap.style.setProperty('--py', `${(-y * 8).toFixed(1)}px`);
});
// the title: each letter in its own span, so the stripes can stack out behind them one after another
for (const el of $$('.title > span')) {
  el.innerHTML = [...el.textContent].map((c) => (c === ' ' ? ' ' : `<span class="ch" aria-hidden="true">${esc(c)}</span>`)).join('');
}
$$('.title .ch').forEach((c, i) => c.style.setProperty('--i', i));
// show the effect once after the entrance, so people find it
if (!reduce) setTimeout(() => { $('.title').classList.add('lit'); setTimeout(() => $('.title').classList.remove('lit'), 1500); }, 1300);
$('.all-btn .num').textContent = projects.length;

/* ---------------- the index: one section per area, every piece one click away ---------------- */
$('#index').innerHTML = areas.map((a) => `
  <section class="area" id="${a.id}" style="--c:${a.accent}" aria-labelledby="h-${a.id}">
    <header class="area-head">
      <p class="code">${a.code}<span> · ${plural(byArea(a.id).length)}</span></p>
      <h2 id="h-${a.id}">${esc(a.name)}</h2>
      <p class="area-line">${esc(a.line)}</p>
    </header>
    <ul class="cards">${byArea(a.id).map((p) => `
      <li><a class="card" href="#${p.id}">
        <span class="card-art">${p.piece ? `<img alt="" data-piece="${p.piece}">` : artFor(p.art)}</span>
        <span class="card-meta"><span class="code">${p.code}</span><span class="kind">${esc(p.kind)}</span></span>
        <span class="card-title">${esc(p.title)} ${arrow}</span>
      </a></li>`).join('')}
    </ul>
  </section>`).join('');

/* ---------------- the catalogue: where "Yeah" lands (catalogue.js) ---------------- */
createCatalogue($('#catalogue'), { areas, projects, esc, arrow });

/* ---------------- Formation: the cards above the catalogue (src/formation, a React island) ---------------- */
// fetched once the laptop is framed, so it is ready behind the warp; mounted on the first landing
let formationUp = false, formationLoad = null;
const loadFormation = () => (formationLoad ||= import('./formation/index.tsx'));
$('.fm-skip').addEventListener('click', () => {
  $('#catalogue').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  $('#catalogue').focus({ preventScroll: true });
});

/* ---------------- the bands: the four stripes, each holding one real piece ---------------- */
// Each band is a widget: the piece runs live across the whole coloured band (only while on screen), blended
// with the band's colour; a light label box sits on the left. The band brightens on hover, and a click grows it
// into the project page. The bands leave out the titles drawn into Prism and Event Horizon; the moss keeps 16:10.
const BAND = { interfaces: 'var(--navy)', brands: 'var(--gold)', motion: 'var(--orange)', games: 'var(--red)' };
$('.bands').innerHTML = areas.map((a) => {
  const p = byArea(a.id).find((x) => x.piece);
  return p ? `
  <a class="band band-${a.id}" href="#${p.id}" style="--b:${BAND[a.id]}">
    <span class="band-art"><canvas class="fit-${p.piece}" data-piece="${p.piece}" aria-hidden="true"></canvas></span>
    <span class="band-label"><span class="code">${p.code} · ${esc(a.name)}</span><b>${esc(p.title)}</b><span class="kind">${esc(p.kind)} ${arrow}</span></span>
  </a>` : '';
}).join('');
// (the bands, the index, the spiral and the orb are parked for now: the castle shows the work. Parked parts start nothing.)
const parked = (sel) => !!$(sel)?.classList.contains('parked');
const minis = new Map();
const seen = new IntersectionObserver((es) => es.forEach((e) => minis.get(e.target)?.active(e.isIntersecting)));
if (!parked('.bands')) $$('.band-art canvas').forEach((c) => { minis.set(c, live(c, c.dataset.piece, { text: false, band: true })); seen.observe(c); });
// the index cards show a still frame of the same piece (one shared canvas, so the page stays light)
// (drawn once the index is on screen, so each still is cut to its card's real size)
let stillsDone = false;
async function drawStills() {
  if (stillsDone || parked('#index')) return;
  stillsDone = true;
  for (const img of $$('.card-art img[data-piece]')) {
    const r = img.parentElement.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    const url = await still(img.dataset.piece, Math.round(r.width * dpr) || 640, Math.round(r.height * dpr) || 400);
    if (url) img.src = url;
  }
}
// clicking a band or a card grows its picture into the project page: remember where it was
// The helix cards and orb tiles are built later, so one listener on the document catches them all.
// origin = the card a piece was picked out of: closing flies the page back into it, at the same scroll spot.
let fromRect = null, origin = null;
const artOf = (el) => $('.card-art, .band-art, .tile-art', el) || el;
document.addEventListener('click', (e) => {
  const el = e.target.closest?.('.card, .band, .h-card, .o-tile, .tile-link, .fm-card');
  if (!el || openId) return;
  fromRect = artOf(el).getBoundingClientRect();
  origin = { el, id: (el.getAttribute('href') || '').slice(1), y: scrollY };
}, true);

/* ---------------- detail ---------------- */
const detail = $('.detail'), panel = $('.panel');
const contours = createContours($('.contours'));
let openId = null, lastFocus = null, running = null, openY = 0; // openY: where the page was when the piece opened

function fillDetail(p) {
  const a = areaOf(p), sib = byArea(p.area), next = sib[(sib.indexOf(p) + 1) % sib.length];
  panel.style.setProperty('--c', a.accent);
  running?.stop(); running = null;
  if (p.piece) {
    $('.panel-art').innerHTML = '<canvas class="piece-live" aria-hidden="true"></canvas>';
    running = live($('.piece-live'), p.piece);
  } else $('.panel-art').innerHTML = artFor(p.art);
  fillControls(p, a);
  $('.panel .meta').textContent = `${p.code} · ${a.name} · ${p.kind}`;
  $('#d-title').textContent = p.title;
  $('.panel .lead').textContent = p.line;
  $('.did').innerHTML = p.did.map((d) => `<li>${esc(d)}</li>`).join('');
  $('.stack').innerHTML = p.stack.map((d) => `<li>${esc(d)}</li>`).join('');
  $('.draft-note').hidden = !p.draft;
  $('.panel-actions').innerHTML =
    (p.repo ? `<a class="btn solid" href="${esc(p.repo)}" target="_blank" rel="noopener">View code on GitHub</a>` : '') +
    (next !== p ? `<a class="btn link" href="#${next.id}">Next: ${esc(next.title)} ${arrow}</a>` : '');
}
// the right-hand column: live controls for the piece (speed, pause, whether the light follows the cursor,
// reset), then its specs. Placeholders get the specs only.
const SPEEDS = [0.25, 0.5, 1, 2];
function fillControls(p, a) {
  const spec = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  $('.panel-ctl').innerHTML = (p.piece ? `
    <section class="ctl-group" aria-labelledby="ctl-play">
      <h3 id="ctl-play">Playback</h3>
      <div class="ctl-row">
        <button class="ctl-btn" type="button" data-ctl="pause" aria-pressed="${!!running?.get().paused}">${running?.get().paused ? 'Play' : 'Pause'}</button>
        <button class="ctl-btn" type="button" data-ctl="reset">Reset</button>
      </div>
    </section>
    <section class="ctl-group" aria-labelledby="ctl-speed">
      <h3 id="ctl-speed">Speed</h3>
      <div class="ctl-seg" role="group" aria-labelledby="ctl-speed">${SPEEDS.map((v) => `<button type="button" data-speed="${v}" aria-pressed="${v === 1}">${v}×</button>`).join('')}</div>
    </section>
    <section class="ctl-group" aria-labelledby="ctl-light">
      <h3 id="ctl-light">Cursor</h3>
      <button class="ctl-switch" type="button" role="switch" aria-checked="true" data-ctl="follow"><span>Steers the light</span><i aria-hidden="true"></i></button>
      <p class="ctl-note">Move over the piece. Off, it runs on its own.</p>
    </section>` : `
    <section class="ctl-group">
      <h3>Playback</h3>
      <p class="ctl-note">A still for now. The live piece comes with the real project.</p>
    </section>`) + `
    <section class="ctl-group" aria-labelledby="ctl-spec">
      <h3 id="ctl-spec">Specs</h3>
      <dl class="ctl-spec">
        ${spec('No.', p.num)}${spec('Area', esc(a.name))}${spec('Kind', esc(p.kind))}
        ${spec('Colour', (p.colours || []).map((c) => `<i class="sw" style="--c:${COLOURS[c]}" title="${COLOUR_NAMES[c]}"></i>`).join('') + `<span class="sr-only">${(p.colours || []).map((c) => COLOUR_NAMES[c]).join(', ')}</span>`)}
        ${(p.tech || []).length ? spec('Technique', p.tech.map(esc).join(', ')) : ''}
        ${spec('Style', (p.style || []).map(esc).join(', '))}
      </dl>
    </section>`;
}
$('.panel-ctl').addEventListener('click', (e) => {
  if (!running) return;
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.speed) {
    running.set({ speed: +b.dataset.speed });
    $$('[data-speed]', panel).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  } else if (b.dataset.ctl === 'pause') {
    const on = b.getAttribute('aria-pressed') !== 'true';
    running.set({ paused: on }); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Play' : 'Pause';
  } else if (b.dataset.ctl === 'reset') running.set({ reset: true });
  else if (b.dataset.ctl === 'follow') {
    const on = b.getAttribute('aria-checked') !== 'true';
    running.set({ follow: on }); b.setAttribute('aria-checked', String(on));
  }
});
// where the panel must sit so its picture lands exactly on rect r (panel scales from its top-left corner)
function onto(r) {
  const to = $('.panel-art').getBoundingClientRect(), pr = panel.getBoundingClientRect(), s = r.width / to.width;
  return { s, t: `translate(${r.left - pr.left - (to.left - pr.left) * s}px, ${r.top - pr.top - (to.top - pr.top) * s}px) scale(${s})` };
}
let closing = null;
function openDetail(p) {
  if (closing) { closing.cancel(); closing = null; detail.classList.remove('out'); }
  if (openId === p.id) return;
  if (!openId) { lastFocus = document.activeElement; openY = scrollY; }
  openId = p.id;
  fillDetail(p);
  detail.hidden = false;
  document.body.classList.add('locked');
  contours.start();
  panel.scrollTop = 0;
  detail.classList.remove('in', 'grow'); void detail.offsetWidth;
  if (fromRect && !reduce) {
    // grow from the card: the panel starts scaled so its picture sits exactly on the card's, then opens out
    const { s, t } = onto(fromRect);
    detail.classList.add('grow');
    panel.animate([
      { transform: t, borderRadius: `${10 / s}px` },
      { transform: 'none', borderRadius: '14px' },
    ], { duration: 520, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  } else detail.classList.add('in');
  fromRect = null;
  $('.close', panel).focus({ preventScroll: true });
  announce(`${p.title} opened.`);
}
function closeDetail() {
  if (!openId) return;
  const p = projects.find((x) => x.id === openId), o = origin;
  openId = null; origin = null;
  // (in the work, the browser has just jumped to #work: put the page back where the piece was opened)
  const y = o ? o.y : inCastle ? openY : scrollY;
  if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' });
  const done = () => {
    closing = null;
    detail.hidden = true;
    detail.classList.remove('out');
    document.body.classList.remove('locked');
    contours.stop();
    running?.stop(); running = null;
    const back = o && document.contains(o.el) && o.el.offsetParent ? o.el : $(`.tile-link[href="#${p.id}"]`) || $(`.card[href="#${p.id}"]`);
    (back || lastFocus)?.focus({ preventScroll: true });
    if (inCastle) castle?.shut();                            // step back from the door, and it swings shut
    announce(`${p.title} closed.`);
  };
  // picked out of a card that is still on screen: fly the page back down into it
  const r = o && o.id === p.id && !reduce && document.contains(o.el) ? artOf(o.el).getBoundingClientRect() : null;
  if (!r || r.width < 4 || r.bottom < 0 || r.top > innerHeight) return done();
  panel.getAnimations().forEach((a) => a.cancel());
  const { s, t } = onto(r);
  detail.classList.remove('in', 'grow');
  detail.classList.add('out');
  closing = panel.animate([
    { transform: 'none', borderRadius: '14px', opacity: 1 },
    { transform: t, borderRadius: `${10 / s}px`, opacity: 1, offset: 0.82 },
    { transform: t, borderRadius: `${10 / s}px`, opacity: 0 },
  ], { duration: 480, easing: 'cubic-bezier(0.55, 0, 0.2, 1)', fill: 'forwards' });
  const a = closing;
  a.finished.then(() => { if (closing === a) { done(); a.cancel(); } }, () => {});
}
// closing goes back to where the piece was picked from (in the castle, the corridor where you stood)
const closeTo = () => {
  if (closing) return;
  go(inCastle ? 'work' : '');
};
$('.close', panel).addEventListener('click', closeTo);
$('.detail-scrim').addEventListener('click', closeTo);

/* ---------------- all work list ---------------- */
const allDlg = $('.all');
$('.all-groups').innerHTML = areas.map((a) => `
  <section class="group" style="--c:${a.accent}">
    <h3><span class="code">${a.code}</span> ${esc(a.name)}</h3>
    <ul>${byArea(a.id).map((p) => `
      <li><a class="row" href="#${p.id}"><b>${esc(p.title)}</b><span>${esc(p.line)}</span><em>${p.code}</em></a></li>`).join('')}
    </ul>
  </section>`).join('');
let allReturn = null;
function openAll() {
  allReturn = document.activeElement;
  allDlg.hidden = false;
  document.body.classList.add('locked');
  $('.close-all').focus({ preventScroll: true });
}
function closeAll(restore = true) {
  if (allDlg.hidden) return;
  allDlg.hidden = true;
  if (!openId) document.body.classList.remove('locked');
  if (restore && allReturn && document.contains(allReturn)) allReturn.focus({ preventScroll: true });
}
$$('[data-open-all]').forEach((b) => b.addEventListener('click', openAll));
$('.close-all').addEventListener('click', () => closeAll());
allDlg.addEventListener('click', (e) => { if (e.target.closest('.row')) closeAll(false); else if (e.target === allDlg) closeAll(); });

/* ---------------- routing ----------------
   #interfaces       → scroll to that area
   #interfaces-1     → that piece open
   (no hash)         → the top                                            */
function go(id) {
  if (location.hash.slice(1) === id) return route();
  if (!id) {
    try { history.pushState(null, '', location.pathname + location.search); return route(); } catch { /* sandboxed frames may refuse */ }
  }
  location.hash = id;
}
function route() {
  const id = location.hash.slice(1);
  if (id === 'work' || id === 'castle') { closeDetail(); return enterCastle(); }
  const p = projects.find((x) => x.id === id);
  if (p) return openDetail(p);
  closeDetail();
  if (inCastle && !id) { leaveCastle(backToLaptop); backToLaptop = false; return; }
  const target = areas.some((x) => x.id === id) || id === 'index' ? document.getElementById(id) : null;
  target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
addEventListener('hashchange', route);
$('[data-home]').addEventListener('click', (e) => {
  e.preventDefault(); closeAll(false); go(''); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
});

/* ---------------- the castle ----------------
   "Yeah" (or #castle) swaps the voyage for the castle; scrolling walks it. Each door is a real link laid over the door
   in the picture: picking it walks up to the door, opens it, and grows the piece's page out of the doorway.        */
const castleEl = $('.castle'), doorBox = $('.castle-doors'), toast = $('.c-toast');
let castle = null, castleLoading = null, inCastle = false, backToLaptop = false, entering = false;
const doorEls = new Map(projects.map((p) => {
  const a = document.createElement('a');
  a.className = 'door'; a.href = `#${p.id}`; a.style.setProperty('--c', areaOf(p).accent);
  a.setAttribute('aria-label', `${p.title}, ${areaOf(p).name}. Open the door`);
  a.innerHTML = `<span class="door-tag"><span class="code">${p.code}</span><b>${esc(p.title)}</b></span>`;
  a.addEventListener('click', async (e) => {
    e.preventDefault();
    if (entering || openId || !castle) return;
    entering = true;
    origin = { el: a, id: p.id, y: scrollY };
    await castle.enter(p.id);
    fromRect = castle.rectOf(p.id) || a.getBoundingClientRect();
    entering = false;
    go(p.id);
  });
  doorBox.append(a);
  return [p.id, a];
}));
function placeDoors(rects) {
  for (const { id, rect, show } of rects) {
    const a = doorEls.get(id);
    a.classList.toggle('on', show);
    a.toggleAttribute('inert', !show);
    if (show) Object.assign(a.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.right - rect.left}px`, height: `${rect.bottom - rect.top}px` });
  }
}
function onCastleScroll() {
  if (!inCastle) return;
  const r = castleEl.getBoundingClientRect(), travel = r.height - $('.castle-wrap').offsetHeight;
  const p = Math.min(1, Math.max(0, -r.top / Math.max(1, travel)));
  castle?.scroll(p);
  castleEl.classList.toggle('walked', p > 0.03);
}
addEventListener('scroll', onCastleScroll, { passive: true });
let toastTimer = 0;
function secretFound(id, text, n) {
  toast.textContent = text;
  toast.classList.add('on'); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('on'), 4200);
}
function enterCastle() {
  if (inCastle) return;
  inCastle = true;
  document.body.classList.add('in-castle');
  scrollTo({ top: 0, behavior: 'instant' });
  $(CASTLE ? '#castle-h' : '.fm').focus({ preventScroll: true });
  if (!CASTLE) loadFormation().then((m) => { if (!formationUp) { formationUp = true; m.mountFormation($('.fm'), { areas, projects }); } });
  if (!CASTLE && !parked('#index')) requestAnimationFrame(drawStills);
  if (CASTLE) castleLoading ||= import('./castle.js').then(({ createCastle }) => createCastle($('.castle-gl'), {
    doors: projects.map((p) => ({ id: p.id, area: p.area, title: p.title, code: p.code })),
    onSecret: secretFound,
  })).then((c) => { castle = c; c?.onDoorRects(placeDoors); onCastleScroll(); });
  onCastleScroll();
}
function leaveCastle(toLaptop) {
  inCastle = false;
  document.body.classList.remove('in-castle');
  castle?.shut();
  voyage?.back();
  placeScene();
  scrollTo({ top: toLaptop ? document.documentElement.scrollHeight : 0, behavior: 'instant' });
  onScroll();
}
$$('.c-back').forEach((b) => b.addEventListener('click', async () => {
  if (warping) return;
  warping = true;
  await warp($('.warp'), { from: [0.5, 0.5], land: () => { backToLaptop = true; go(''); }, reduce });
  warping = false;
}));

/* ---------------- keyboard ---------------- */
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!allDlg.hidden) return closeAll();
    if (openId) return closeTo();
  }
  if (e.key === 'Tab' && (!allDlg.hidden || openId)) trapFocus(e, !allDlg.hidden ? allDlg : panel);
});
function trapFocus(e, box) {
  const f = $$('button, a[href]', box).filter((el) => !el.hidden && el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ---------------- view rail ----------------
   The voyage, the spiral, the bands, the index and the orb are five arrangements of the same pieces.
   The rail names the one you are in and jumps between them.                                         */
{
  const rail = $('.views'), btns = $$('button', rail);
  const stops = [$('.voyage'), $('.sec-intro'), $('.bands'), $('#index'), $('.orb')];
  const top = (el, i) => (i ? el.getBoundingClientRect().top + scrollY - 64 : 0);
  let cur = -1;
  const mark = () => {
    const y = scrollY + innerHeight * 0.45;
    let i = 0;
    stops.forEach((el, k) => { if (k && top(el, k) + 64 <= y) i = k; });
    if (i === cur) return;
    cur = i;
    btns.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    // out on the water the HUD belongs to the voyage; the rail shows once you are among the work
    rail.classList.toggle('on', i > 0);
    rail.toggleAttribute('inert', i === 0);
  };
  btns.forEach((b, k) => b.addEventListener('click', () => {
    scrollTo({ top: top(stops[k], k), behavior: reduce ? 'auto' : 'smooth' });
    if (k === 1) $('.sec-intro h2').focus({ preventScroll: true });
  }));
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();
}

document.documentElement.classList.add('ready'); // starts the hero entrance (CSS)
route();

// the helix (selected work) and the orb (closing scene): the same pieces, shown two more ways
tiles().then((list) => { helix($('.helix-wrap'), list); orb($('.orb'), list); });
