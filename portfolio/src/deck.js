// The lighthouse table, seen from above (table.html): where the pieces land when they pour out of the laptop (spill.js), and where
// four of them carry on as things you can use: a print you light, a contact sheet under a magnifying glass, a handheld that
// plays Event Horizon, and a tablet running the Room. The light over it all is deck-light.js. The page scrolls the wood like any page; only the
// landing is pinned, so the prints can settle before it moves.
import { live } from './pieces.js';
import { stillHTML, watchPages, PLAY_IN_PLACE } from './pages.js';
import { createLight } from './deck-light.js';
import './deck.css';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const F = './formation/', D = './deck/';
// the prints: [piece, picture, wide place, width, turn, phone place or null, phone width]. Places are the middle of the print, as
// a percentage of the screen; widths are in vmax-ish units (see deck.css). Later ones land on top.
const PRINTS = [
  ['brands-1', D + 'moss-b', [9, 14], 25, -9, [8, 9], 48],
  ['interfaces-3', F + 'interfaces-3-2', [92, 10], 15, 8, null, 0],
  ['motion-1', F + 'motion-1-2', [27, 7], 13, 5, null, 0],
  ['interfaces-2', D + 'room-b', [78, 13], 25, -4, [86, 11], 52],
  ['interfaces-1', F + 'interfaces-1-2', [3, 47], 14, 6, null, 0],
  ['interfaces-4', F + 'interfaces-4-3', [97, 44], 14.5, -7, [97, 32], 30],
  ['brands-1', F + 'brands-1-3', [50, 3], 13, -3, [50, 3], 28],
  ['interfaces-3', F + 'interfaces-3-1', [6, 84], 15, -12, [4, 71], 32],
  ['motion-1', D + 'prism-a', [23, 90], 25, 4, [20, 91], 52],
  ['brands-2', F + 'brands-2-1', [91, 82], 15, 11, [98, 72], 30],
  ['interfaces-4', F + 'interfaces-4-1', [42, 97], 13.5, -5, null, 0],
  ['interfaces-2', D + 'room-a', [73, 92], 25, -6, [80, 92], 50],
  ['brands-1', D + 'moss-a', [17, 63], 20, 9, null, 0],
  ['games-1', D + 'horizon-b', [84, 62], 19, 5, null, 0],
];
// what was already lying on the table: [picture, place, width, turn, phone place or null, phone width]
const THINGS = {
  land: [['camera', [16, 36], 25, 14, null, 0], ['watch', [83, 37], 11, 18, [16, 27], 27], ['compass', [57, 88], 14, -24, [51, 82], 32], ['cassette', [69, 5], 15, -12, null, 0]],
};
const thing = ([n, [x, y], w, r, m, mw]) => `<img class="thing${m ? '' : ' wide-only'}" alt="" src="${D}${n}.webp" draggable="false" style="--x:${x};--y:${y};--w:${w};--r:${r}deg;${m ? `--mx:${m[0]};--my:${m[1]};--mw:${mw}` : ''}">`;

export function createDeck(root, { projects, esc, reduce }) {
  const by = (id) => projects.find((p) => p.id === id);
  const $ = (s) => root.querySelector(s);
  $('.dk-land').insertAdjacentHTML('afterbegin', THINGS.land.map(thing).join('') + PRINTS.map(([id, src, [x, y], w, r, m, mw]) => `
    <a class="pr${m ? '' : ' wide-only'}${src.startsWith(D) ? ' land' : ''}" href="#${id}" draggable="false" aria-label="${esc(by(id).title)}" style="--x:${x};--y:${y};--w:${w};--r:${r}deg;${m ? `--mx:${m[0]};--my:${m[1]};--mw:${mw}` : ''}"><span class="pr-in"><img alt="" src="${src}.webp" draggable="false"></span></a>`).join(''));

  /* ---- the landing: each print falls from the lens to the wood, from over the middle out to its place ---- */
  const stage = $('.dk-land'), prints = [...root.querySelectorAll('.pr')], text = $('.dk-hi');
  let fallen = -1;
  function land(p) {                                            // 0: all in the air, 1: all down and the words in
    if (p === fallen) return; fallen = p;
    const W = stage.clientWidth, H = stage.clientHeight, n = prints.length;
    prints.forEach((el, i) => {
      const t0 = 0.60 * (i / n), t = Math.min(1, Math.max(0, (p - t0) / 0.30)), e = 1 - (1 - t) ** 3, up = 1 - e;
      const cs = el.pos ||= getComputedStyle(el), x = parseFloat(cs.left) - W / 2, y = parseFloat(cs.top) - H / 2;
      el.style.setProperty('--h', up.toFixed(4));
      el.style.setProperty('--fall', `translate(${(-x * 0.55 * up + (el.dx || 0)).toFixed(1)}px, ${(-y * 0.55 * up - H * 0.1 * up + (el.dy || 0)).toFixed(1)}px) rotate(${(up * (i % 2 ? 46 : -52)).toFixed(2)}deg) scale(${(1 + 2.3 * up).toFixed(4)})`);
      el.style.opacity = smooth(0, 0.13, t).toFixed(3);
      el.style.visibility = t > 0 ? 'visible' : 'hidden';
    });
    const w = smooth(0.80, 1, p); text.style.opacity = w.toFixed(3); text.style.translate = `0 ${((1 - w) * 26).toFixed(1)}px`;
  }

  /* ---- a print can be picked up and put down somewhere else (mouse only: a finger scrolls) ---- */
  let top = 20;
  stage.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.pr'); if (!el || e.pointerType !== 'mouse' || e.button) return;
    const x0 = e.clientX - (el.dx || 0), y0 = e.clientY - (el.dy || 0), sx = e.clientX, sy = e.clientY; let moved = false;
    const move = (m) => {
      if (!moved && Math.hypot(m.clientX - sx, m.clientY - sy) < 5) return;
      if (!moved) { moved = true; el.classList.add('held'); el.style.zIndex = ++top; }
      el.dx = m.clientX - x0; el.dy = m.clientY - y0; fallen = -1; land(last.p);
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.classList.remove('held');
      if (!moved) return;
      const eat = (c) => { c.preventDefault(); c.stopPropagation(); };              // letting go is not a click
      addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 60);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });

  /* ---- the live screens run only while they are near ---- */
  const runs = new Map();
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const c = e.target;
    if (e.isIntersecting && !runs.has(c)) { const r = live(c, c.dataset.piece, { text: c.dataset.piece === 'horizon' }); runs.set(c, r); r.ready?.then(() => c.classList.add('on')); }
    runs.get(c)?.active(e.isIntersecting);
  }), { rootMargin: '300px 0px' });
  root.querySelectorAll('canvas[data-piece]').forEach((c) => io.observe(c));

  /* ---- the Room runs on the tablet; on a touch screen its picture opens it ---- */
  const tab = $('.tab .scr');
  tab.innerHTML = PLAY_IN_PLACE ? stillHTML('room') : `<a href="#interfaces-2" aria-label="Open Room">${stillHTML('room')}</a>`;
  watchPages(root);

  /* ---- the magnifying glass over the contact sheet ---- */
  const sheet = $('.sheet'), glass = $('.loupe'), lens = $('.loupe-lens'), Z = 2.7;
  let at = [0.62, 0.42], moved = false;
  function aim() {
    const W = sheet.clientWidth, H = sheet.clientHeight, L = lens.clientWidth;
    glass.style.left = `${at[0] * 100}%`; glass.style.top = `${at[1] * 100}%`;
    lens.style.backgroundSize = `${W * Z}px ${H * Z}px`;
    lens.style.backgroundPosition = `${(L / 2 - at[0] * W * Z).toFixed(1)}px ${(L / 2 - at[1] * H * Z).toFixed(1)}px`;
  }
  new ResizeObserver(aim).observe(sheet);
  const put = (x, y) => { at = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]; aim(); };
  glass.addEventListener('pointerdown', (e) => {
    e.preventDefault(); glass.setPointerCapture(e.pointerId); glass.focus({ preventScroll: true }); moved = true; glass.classList.add('held');
    // the sheet lies a little turned, so the drag is turned back into the sheet's own directions
    const [ax, ay] = at, sx = e.clientX, sy = e.clientY, r = -parseFloat(getComputedStyle(sheet).getPropertyValue('--r')) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const move = (m) => { const x = m.clientX - sx, y = m.clientY - sy; put(ax + (x * c - y * s) / sheet.clientWidth, ay + (x * s + y * c) / sheet.clientHeight); };
    const up = () => { glass.removeEventListener('pointermove', move); glass.classList.remove('held'); };
    glass.addEventListener('pointermove', move); glass.addEventListener('pointerup', up, { once: true }); glass.addEventListener('pointercancel', up, { once: true });
  });
  glass.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
    e.preventDefault(); moved = true; put(at[0] + d[0] * 0.05, at[1] + d[1] * 0.07);
  });

  /* ---- the handheld: the pad steers, the four buttons tint the light, Start lets you fall in ---- */
  const hand = $('.hand'), scr = $('.hand .scr'), game = $('.hand canvas'), says = $('.hand-says');
  let pt = [0.6, 0.55], falling = false;
  hand.addEventListener('click', async (e) => {
    const b = e.target.closest('button'), run = runs.get(game); if (!b || !run) return;
    if (b.dataset.pad) { const [x, y] = b.dataset.pad.split(',').map(Number); pt = [Math.min(1, Math.max(0, pt[0] + x * 0.22)), Math.min(1, Math.max(0, pt[1] + y * 0.28))]; run.point(...pt); }
    if (b.dataset.tint != null) { scr.style.setProperty('--tint', b.dataset.tint); scr.classList.toggle('tinted', b.dataset.tint !== scr.dataset.t); scr.dataset.t = scr.classList.contains('tinted') ? b.dataset.tint : ''; }
    if (b.dataset.start != null && !falling) {
      falling = true; run.set({ speed: 4 });
      if (!reduce) await game.animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: 'scale(9)', filter: 'brightness(0.9)', offset: 0.86 }, { transform: 'scale(14)', filter: 'brightness(0)' }], { duration: 2600, easing: 'cubic-bezier(0.7, 0, 0.9, 0.6)', fill: 'forwards' }).finished;
      scr.classList.add('over'); says.textContent = 'You fell in.';
      await new Promise((r) => setTimeout(r, 1700));
      scr.classList.remove('over'); says.textContent = ''; game.getAnimations().forEach((a) => a.cancel()); run.set({ speed: 1 }); falling = false;
    }
  });

  /* ---- scroll: the landing, the light, the time of day ---- */
  const air = $('.dk-light'), light = createLight(air, { still: reduce });
  const screens = [[hand.querySelector('.scr'), [0.8, 0.82, 0.85]], [tab, [1.0, 0.72, 0.42]]];
  let last = { p: -1 };
  // p: the landing (0..1); on: whether any of the deck shows
  function update(p, on) {
    last.p = p; light.active(on); air.style.visibility = on ? 'inherit' : 'hidden'; if (!on) return;
    land(reduce ? 1 : p);
    const r = root.getBoundingClientRect(), H = innerHeight, hold = stage.parentElement.offsetHeight - stage.offsetHeight;
    // the wood stands still while the landing is pinned, so its shadows do too
    const top = -r.top - Math.min(hold, Math.max(0, -r.top));
    const day = Math.min(1, Math.max(0, top / Math.max(1, r.height - hold - H * 1.15)));
    light.set({ day, top, screens: screens.map(([el, glow]) => { const b = el.getBoundingClientRect(); return b.bottom > -200 && b.top < H + 200 ? { x: b.left + b.width / 2, y: b.top + b.height / 2, w: el.offsetWidth, h: el.offsetHeight, glow } : null; }) });
    root.style.setProperty('--night', smooth(0.86, 1, day).toFixed(3));
  }
  addEventListener('resize', () => { prints.forEach((el) => { el.pos = null; }); fallen = -1; });
  // once, when the sheet first comes up, the glass moves by itself, so people see it can be moved
  if (!reduce) new IntersectionObserver(([e], me) => {
    if (!e.isIntersecting) return; me.disconnect();
    const t0 = performance.now(), from = [...at], to = [0.38, 0.55];
    const step = (now) => { const t = Math.min(1, (now - t0) / 1500), k = t * t * (3 - 2 * t); if (moved) return; put(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + 0.06 * Math.sin(k * Math.PI)); if (t < 1) requestAnimationFrame(step); };
    setTimeout(() => requestAnimationFrame(step), 500);
  }, { threshold: 0.55 }).observe(sheet);
  return { update };
}
