import '@fontsource-variable/unbounded/wght.css';
import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/newsreader/opsz-italic.css';
import '@fontsource-variable/manrope/wght.css';
import './style.css';
import './catalogue.css';
import { createCatalogue } from './catalogue.js';
import { coverHTML } from './covers.js';
import { areas, projects, byArea } from './data.js';
import { live } from './pieces.js';
import { stillHTML, openPage, holdPages } from './pages.js';
import { smoothScroll } from './scroll.js';
import { buildChart, ACROSS } from './chart.js';
import { createStars } from './stars.js';
import { SUN_EL, SKY_PAD } from './sky.js';
import { createContours } from './contours.js';
import { warp } from './warp.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const arrow = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5"/></svg>';
const plural = (n) => `${n} piece${n === 1 ? '' : 's'}`;
const lenis = smoothScroll(reduce);                          // eases the wheel, in the work only
const announce = (t) => { $('#announce').textContent = t; };
// table.html is the same site with one long scroll: the pieces pour out of the laptop onto the deck (deck.js) instead of a cut
const DECK = $('#deck');
const areaOf = (p) => areas.find((a) => a.id === p.area);

/* ---------------- hero: the title, the sky and the voyage ---------------- */
const stars = createStars($('.starfield'));
const chart = buildChart($('.chart'));
// the scene: the horizon sits a little above the title, and the planet glows in the sky above it
const wrap = $('.hero-wrap'), voyageEl = $('.voyage'), sky = $('.sky');
sky.style.left = `${-SKY_PAD.l * 100}%`;
let voyage = null;
const fig = $('.chart'), wide = matchMedia('(min-width: 881px)');
let placed = null;
function placeScene() {
  const w = wrap.getBoundingClientRect(), h = $('#hero-title').getBoundingClientRect();
  if (!w.width || !w.height) return;                      // hidden (in the castle): keep the last layout
  const hy = Math.max(160, h.top - w.top - (wide.matches ? 48 : 30)); // the horizon, in px from the top of the hero
  // a planet that fills the sky, far beyond the haze: its foot is gone before it reaches the sea
  const r = wide.matches ? Math.min(hy * 0.8, w.width * 0.29) : Math.min(hy * 0.62, w.width * 0.62);
  const size = r * ACROSS, cx = w.width * (wide.matches ? 0.58 : 0.5), cy = hy - r * (wide.matches ? 0.16 : 0.45);
  chart.place([(hy - cy) / r, r / w.height]);
  // the sky layer reaches past the screen (SKY_PAD)
  fig.style.width = `${size}px`; fig.style.left = `${cx - size / 2 + w.width * SKY_PAD.l}px`; fig.style.top = `${cy - size / 2 + w.height * SKY_PAD.t}px`;
  wrap.style.setProperty('--hz', `${hy}px`);
  // the pale sun hangs just off the side it lights; the boat floats out under it (or the lighthouse stands before the planet)
  const sx = Math.min(cx + r * 1.12, w.width * (wide.matches ? 0.9 : 0.84)) / w.width;
  const asp = w.width / w.height, sun = [Math.atan(-(sx * asp - asp / 2) / 1.1), SUN_EL];
  stars?.place(1 - hy / w.height, sun);
  placed = [1 - hy / w.height, DECK ? cx / w.width + (wide.matches ? 0.08 : -0.02) : sx - 0.015, sun];
  voyage?.place(...placed);
}
// scrolling through the voyage section flies the camera; the copy fades as it leaves, and the end fades into the page
const copy = $('.hero');
function onScroll() {
  const r = voyageEl.getBoundingClientRect(), travel = r.height - wrap.offsetHeight;
  const p = Math.min(1, Math.max(0, -r.top / Math.max(1, travel)));
  if (DECK) return onDeckScroll(-r.top / wrap.offsetHeight);
  voyage?.scroll(p);
  fadeCopy(p);
  showYeah(framed && !warping);
}
function fadeCopy(p) {
  const c = 1 - Math.min(1, Math.max(0, (p - 0.02) / 0.16));
  wrap.style.setProperty('--copy', c.toFixed(3));
  copy.toggleAttribute('inert', c < 0.5);
}
// one long scroll (table.html), in screen heights: 0-1.3 fly in to the laptop, a pause on "Ready?", 1.7-4.5 the pour,
// and from 4 the deck fades up behind the last prints passing the lens. The prints land from 4.05 to 5.3.
let deck = null, sea = 0;
function onDeckScroll(s) {
  sea = s;
  const p = Math.min(1, Math.max(0, s / 1.3)), k = Math.min(1, Math.max(0, (s - 4) / 0.24)), past = $('#work').getBoundingClientRect().top < 80;
  voyage?.scroll(p); voyage?.pour((s - 1.7) / 2.8); voyage?.rest(k >= 1);
  fadeCopy(p); showYeah(framed && s < 1.75);
  DECK.style.opacity = k; DECK.style.visibility = k ? 'visible' : 'hidden';
  deck?.update((s - 4.05) / 1.25, k > 0 && !past);
  document.body.classList.toggle('on-deck', s > 4.1 && !past); document.body.classList.toggle('past-deck', past);
}
let framed = false; // whether the laptop is framed (voyage.js)
addEventListener('scroll', onScroll, { passive: true });
// the laptop's screen asks "Ready?"; the answer, "Yeah", rises once the laptop is framed, and falls through the screen to
// the work. The PS1 castle that used to follow is parked; set CASTLE to bring it back.
const CASTLE = false;
const yeah = $('.yeah');
let warping = false;
const showYeah = (on) => { yeah.classList.toggle('on', on); yeah.toggleAttribute('inert', !on); };
showYeah(false);
// what pours out: the cards' own pictures
const pourPics = projects.flatMap((p) => (p.draft ? [1] : [1, 2, 3]).map((n) => `./formation/${p.id}-${n}.webp`));
(DECK ? import('./lighthouse.js').then((m) => m.createLighthouse) : import('./voyage.js').then((m) => m.createVoyage)).then((create) => create($('.voyage-gl'), {
  onView({ dx, dy, dark }) { document.body.classList.toggle('indoors', !!dark); sky.style.setProperty('--sx', `${dx.toFixed(1)}px`); sky.style.setProperty('--sy', `${dy.toFixed(1)}px`); },
  onFramed(on) { framed = on; if (on) loadFormation(); showYeah(on && !warping); },
  pour: DECK && pourPics,
})).then((v) => { voyage = v; if (placed) v?.place(...placed); onScroll(); });
yeah.addEventListener('click', async () => {
  if (warping || !voyage) return;
  if (DECK) return toDeck();
  warping = true; showYeah(false);
  const land = () => go('work');
  if (!reduce) voyage.dive(1100);
  await warp($('.warp'), { land, wait: reduce ? 0 : 760 });
  warping = false;
});
// "Yeah" on the one long scroll: the page scrolls itself through the pour, and any scroll of yours takes over
function toDeck() {
  const y = scrollY + voyageEl.getBoundingClientRect().top + wrap.offsetHeight * (reduce ? 4.8 : 5.35);
  if (!lenis || sea > 4) { if (lenis) lenis.scrollTo(y); else scrollTo(0, y); return; }
  lenis.scrollTo(y, { duration: 7, easing: (t) => (t < 0.12 ? t * t * 4.4 : 1 - (1 - t) ** 1.12 * 1.0801) });
  DECK.focus({ preventScroll: true });
}
new ResizeObserver(placeScene).observe(wrap);
document.fonts?.ready.then(placeScene);
if (!reduce) addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;                    // a finger scrolling must not drag the sky about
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

/* ---------------- the catalogue: where "Yeah" lands (catalogue.js) ---------------- */
createCatalogue($('#catalogue'), { areas, projects, esc, widgets: !!DECK });
if (DECK) {
  import('./deck.js').then(({ createDeck }) => { deck = createDeck(DECK, { projects, esc, reduce }); onScroll(); });
  lenis?.start();
  new IntersectionObserver(([e], me) => { if (e.isIntersecting) { me.disconnect(); mountCards(); } }, { rootMargin: '150% 0px' }).observe($('#work'));
  $$('[data-to="deck"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); toDeck(); }));
}

/* ---------------- Formation: the cards above the catalogue (src/formation, a React island) ---------------- */
// fetched once the laptop is framed, so it is ready behind the warp; mounted on the first landing
let formationUp = false, formationLoad = null;
const loadFormation = () => (formationLoad ||= import('./formation/index.tsx'));
function mountCards() { loadFormation().then((m) => { if (!formationUp) { formationUp = true; m.mountFormation($('.fm'), { areas, projects }); } }); }
$('.fm-skip').addEventListener('click', () => {
  const y = $('#catalogue').getBoundingClientRect().top + scrollY - 64;
  if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo(0, y);
  $('#catalogue').focus({ preventScroll: true });
});

// clicking a card or a tile grows its picture into the project page: remember where it was
// (the cards are built later, so one listener on the document catches them all)
// origin = the card a piece was picked out of: closing flies the page back into it, at the same scroll spot.
let fromRect = null, origin = null;
const artOf = (el) => $('.tile-art', el) || el;
document.addEventListener('click', (e) => {
  const el = e.target.closest?.('.tile-link, .fm-card, .pr');
  if (!el || openId) return;
  fromRect = artOf(el).getBoundingClientRect();
  origin = { el, id: (el.getAttribute('href') || '').slice(1), y: scrollY };
}, true);

/* ---------------- detail ---------------- */
const detail = $('.detail'), panel = $('.panel');
const contours = createContours($('.contours'));
let openId = null, lastFocus = null, running = null, openY = 0; // openY: where the page was when the piece opened

function fillDetail(p) {
  const a = areaOf(p), next = projects[(projects.indexOf(p) + 1) % projects.length];
  panel.style.setProperty('--c', a.accent);
  running?.stop(); running = null;
  $('.panel-art').classList.toggle('page', !!p.page);
  if (p.page) {
    $('.panel-art').innerHTML = stillHTML(p.page);
    // the page starts once the picture has grown to its full size, so the two don't fight over the frame rate
    let page = null;
    const wait = setTimeout(() => { page = openPage($('.panel-art'), p.page, p.title); }, fromRect && !reduce ? 780 : 0);
    running = { stop() { clearTimeout(wait); page?.stop(); }, owns: (w) => !!page?.owns(w), set() {}, get: () => ({}) };
  } else if (p.piece) {
    $('.panel-art').innerHTML = '<canvas class="piece-live" aria-hidden="true"></canvas>';
    running = live($('.piece-live'), p.piece);
  } else $('.panel-art').innerHTML = coverHTML(p.art);
  fillControls(p);
  $('.panel .meta').textContent = p.draft ? a.name : `${a.name}, ${p.kind.toLowerCase()}`;
  $('#d-title').textContent = p.title;
  $('.panel .lead').textContent = p.line;
  $('.story-made').hidden = p.draft;
  $('.did').innerHTML = p.did.map((d) => `<li>${esc(d)}</li>`).join('');
  $('.stack').textContent = p.stack.join(', ');
  $('.panel-actions').innerHTML = (p.repo ? `<a class="btn solid" href="${esc(p.repo)}" target="_blank" rel="noopener">View code on GitHub</a>` : '');
  $('.panel-next').href = `#${next.id}`;
  $('.panel-next b').textContent = next.title;
  $('.panel-next img').src = `./formation/${next.id}-1.webp`;
}
// the controls beside the title: pause, speed, and whether the light follows the cursor
const SPEEDS = [0.5, 1, 2];
function fillControls(p) {
  const paused = !!running?.get().paused;
  $('.panel-ctl').innerHTML = p.piece ? `
    <button class="ctl-btn" type="button" data-ctl="pause" aria-pressed="${paused}">${paused ? 'Play' : 'Pause'}</button>
    <div class="ctl-seg" role="group" aria-label="Speed">${SPEEDS.map((v) => `<button type="button" data-speed="${v}" aria-pressed="${v === 1}">${v}×</button>`).join('')}</div>
    <button class="ctl-switch" type="button" role="switch" aria-checked="true" data-ctl="follow"><i aria-hidden="true"></i><span>Follow the cursor</span></button>` : p.page ? `<p class="ctl-how">${esc(p.how)}</p>` : `
    <p class="ctl-note">Move across the cloth to shift the light.</p>`;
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
  } else if (b.dataset.ctl === 'follow') {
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
  holdPages(true);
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
      { transform: 'none', borderRadius: '0px' },
    ], { duration: 760, easing: 'cubic-bezier(0.3, 0.9, 0.2, 1)' });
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
    holdPages(false);
    const back = o && document.contains(o.el) && o.el.offsetParent ? o.el : $(`.tile-link[href="#${p.id}"]`) ;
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
    { transform: 'none', borderRadius: '0px', opacity: 1 },
    { transform: t, borderRadius: `${10 / s}px`, opacity: 1, offset: 0.82 },
    { transform: t, borderRadius: `${10 / s}px`, opacity: 0 },
  ], { duration: 560, easing: 'cubic-bezier(0.55, 0, 0.15, 1)', fill: 'forwards' });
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
$('.all-groups').innerHTML = `<ul>${projects.map((p) => `
  <li><a class="row" href="#${p.id}" data-id="${p.id}"><b>${esc(p.title)}</b><span>${p.draft ? 'Not made yet' : `${esc(areaOf(p).name)}, ${esc(p.kind.toLowerCase())}`}</span></a></li>`).join('')}</ul>
  <div class="all-pic" aria-hidden="true">${projects.map((p) => `<img alt="" src="./formation/${p.id}-1.webp" loading="lazy" data-id="${p.id}">`).join('')}</div>`;
// the picture beside the list follows the title under the cursor
const showPic = (id) => $$('.all-pic img').forEach((i) => i.classList.toggle('on', i.dataset.id === id));
showPic(projects[0].id);
for (const ev of ['pointerover', 'focusin']) $('.all-groups').addEventListener(ev, (e) => { const x = e.target.closest('.row'); if (x) showPic(x.dataset.id); });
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
   #work             → the cards and the catalogue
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
  if (DECK && (id === 'work' || id === 'deck')) { closeDetail(); return; }
  if (id === 'work' || id === 'castle') { closeDetail(); return enterCastle(); }
  const p = projects.find((x) => x.id === id);
  if (p) return openDetail(p);
  closeDetail();
  if (inCastle && !id) { leaveCastle(backToLaptop); backToLaptop = false; return; }
}
addEventListener('hashchange', route);
$('[data-home]').addEventListener('click', (e) => {
  e.preventDefault(); closeAll(false); go(''); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
});

/* ---------------- the castle ----------------
   "Yeah" (or #castle) swaps the voyage for the castle; scrolling walks it. Each door is a real link laid over the door
   in the picture: picking it walks up to the door, opens it, and grows the piece's page out of the doorway.        */
const castleEl = $('.castle') || document.createElement('div'), doorBox = $('.castle-doors') || castleEl, toast = $('.c-toast');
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
  lenis?.start();
  scrollTo({ top: 0, behavior: 'instant' });
  $(CASTLE ? '#castle-h' : '.fm').focus({ preventScroll: true });
  if (!CASTLE) mountCards();
  if (CASTLE) castleLoading ||= import('./castle.js').then(({ createCastle }) => createCastle($('.castle-gl'), {
    doors: projects.map((p) => ({ id: p.id, area: p.area, title: p.title, code: p.code })),
    onSecret: secretFound,
  })).then((c) => { castle = c; c?.onDoorRects(placeDoors); onCastleScroll(); });
  onCastleScroll();
}
function leaveCastle(toLaptop) {
  inCastle = false;
  document.body.classList.remove('in-castle');
  lenis?.stop();
  castle?.shut();
  voyage?.back();
  placeScene();
  scrollTo({ top: toLaptop ? document.documentElement.scrollHeight : 0, behavior: 'instant' });
  onScroll();
}
$$('.c-back').forEach((b) => b.addEventListener('click', async () => {
  if (warping) return;
  warping = true;
  await warp($('.warp'), { land: () => { backToLaptop = true; go(''); } });
  warping = false;
}));

/* ---------------- keyboard ---------------- */
// Escape pressed inside a piece that is a page of its own (public/live/embed.js)
addEventListener('message', (e) => { if (e.data?.page === 'escape' && openId && running?.owns?.(e.source)) closeTo(); });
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

document.documentElement.classList.add('ready'); // starts the hero entrance (CSS)
route();

