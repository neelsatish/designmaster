// The catalogue: every piece, below the cards. The real pieces fill the width and run live while they are on screen; the
// ones not made yet stand in a row under their covers. Area filters sit over the grid, and the search (also ⌘K) filters by
// area, style, colour and technique, or jumps straight to a piece.
import { live } from './pieces.js';
import { stillHTML, watchPages, PLAY_IN_PLACE } from './pages.js';
import { coverHTML } from './covers.js';

export const COLOURS = { navy: '#2c4c7c', gold: '#d4ac64', orange: '#e46434', red: '#cc2434' };
export const COLOUR_NAMES = { navy: 'Navy', gold: 'Gold', orange: 'Orange', red: 'Red' };
const PAUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 4h3.6v12H5zM11.4 4H15v12h-3.6z"/></svg>', PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3.6 16.4 10 6 16.4z"/></svg>';
const SEARCH = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m13.2 13.2 3.6 3.6"/></svg>';

export function createCatalogue(root, { areas, projects, esc, widgets = false }) {
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const areaName = (id) => areas.find((a) => a.id === id)?.name || id;
  const count = (key, v) => projects.filter((p) => (key === 'area' ? [p.area] : p[key] || []).includes(v)).length;
  const uniq = (key) => [...new Set(projects.flatMap((p) => p[key] || []))];
  // the facets the palette offers, each with its options and counts
  const FACETS = [
    { key: 'area', name: 'Area', opts: areas.map((a) => ({ v: a.id, label: a.name })) },
    { key: 'style', name: 'Style', opts: uniq('style').map((v) => ({ v, label: v })) },
    { key: 'colours', name: 'Colour', opts: Object.keys(COLOURS).map((v) => ({ v, label: COLOUR_NAMES[v] })), swatch: true },
    { key: 'tech', name: 'Technique', opts: uniq('tech').map((v) => ({ v, label: v })) },
  ];
  // the finished pieces in this order (two wide ones, two halves, one wide ...), then the covers
  const real = ['room', 'moss', 'glyphs', 'prism', 'pins', 'mercury', 'horizon'];
  const rank = (p) => (p.draft ? 10 : real.indexOf(p.page || p.piece));
  const order = [...projects].sort((a, b) => rank(a) - rank(b));
  const art = (p) => (p.page ? stillHTML(p.page) : p.piece ? `<canvas data-piece="${p.piece}" aria-hidden="true"></canvas>` : coverHTML(p.art));
  const tile = (p) => `
      <li class="tile ${p.piece ? `t-${p.piece}` : p.page ? `t-${p.page}` : 't-cover'}" data-id="${p.id}">
        <a class="tile-link" href="#${p.id}">
          <span class="tile-art">${art(p)}</span>
          <span class="tile-cap"><span class="tile-name">${esc(p.title)}</span><span class="tile-kind">${p.draft ? 'Not made yet' : `${esc(areaName(p.area))}, ${esc(p.kind.toLowerCase())}`}</span></span>
        </a>
      </li>`;

  // table.html's version: every piece runs in its card. Whole pages are used right there; the shaders have their controls framed
  // over the picture; one that isn't made yet is a picture melting into its own colour where the words sit.
  const MELT = { interfaces: '#223a60', brands: '#86632a', motion: '#a8421c', games: '#8c1723' };
  const OPEN = '<span class="wd-go">Open <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5"/></svg></span>';
  const box = (p, tag, more = '') => `<${tag} class="tile-art"${more}>${art(p)}</${tag}>`;
  const widget = ([p, size]) => p.page ? `
      <li class="tile wd wd-live wd-page ${size}" data-id="${p.id}">
        <a class="tile-link" href="#${p.id}"><span class="wd-text"><b>${esc(p.title)}</b><i>${esc(p.line)}</i>${OPEN}</span>${PLAY_IN_PLACE ? '' : box(p, 'span')}</a>${PLAY_IN_PLACE ? box(p, 'div', ` data-page="${p.page}" data-title="${esc(p.title)}, running"`) : ''}
      </li>` : p.piece ? `
      <li class="tile wd wd-live ${size}" data-id="${p.id}" style="--c:${areas.find((a) => a.id === p.area).accent}">
        <a class="tile-link" href="#${p.id}"><span class="wd-text"><b>${esc(p.title)}</b><i>${esc(p.line)}</i></span><span class="tile-art"><canvas data-piece="${p.piece}" aria-hidden="true"></canvas></span></a>
        <div class="wd-ui"><button type="button" data-play aria-label="Pause ${esc(p.title)}">${PAUSE}</button><label>Speed <input type="range" min="0.25" max="3" step="0.05" value="1" aria-label="Speed of ${esc(p.title)}"></label></div>
      </li>` : `
      <li class="tile wd wd-soon" data-id="${p.id}" style="--melt:${MELT[p.area]}">
        <a class="tile-link" href="#${p.id}"><span class="tile-art">${coverHTML(p.art)}</span><span class="wd-text"><b>${esc(p.title)}</b><i>Not made yet.</i></span></a>
      </li>`;
  // the rows: one across the whole width, then a wide one beside a narrow one, swapping sides
  const by = (id) => projects.find((p) => p.id === id);
  const rows = [['interfaces-2', 'wd-wide'], ['interfaces-3', ''], ['interfaces-4', 'wd-narrow'], ['interfaces-1', 'wd-narrow'], ['brands-1', ''], ['motion-1', ''], ['brands-2', ''], ['games-1', 'wd-wide']].map(([id, size]) => [by(id), size]);

  root.innerHTML = `
    <header class="cat-head">
      <h2 id="work-h">Every piece</h2>${widgets ? '\n      <p class="cat-sub">Seven are finished<span class="for-mouse">, and you can use them right here</span>. <span class="for-touch">Open one to play with it. </span>The posters are still under wraps.</p>' : ''}
      <div class="cat-bar">
        <div class="cat-chips" role="group" aria-label="Show one area">
          <button type="button" data-area="" aria-pressed="true">All</button>
          ${areas.map((a) => `<button type="button" data-area="${a.id}" aria-pressed="false" style="--c:${a.accent}">${esc(a.name)}</button>`).join('')}
          <button class="chip-clear" type="button" hidden>Clear filters</button>
        </div>
        <button class="cat-search" type="button" data-palette aria-haspopup="dialog">${SEARCH}<span>Search</span><kbd>${isMac ? '⌘' : 'Ctrl'} K</kbd></button>
      </div>
      <p class="sr-only cat-count" aria-live="polite"></p>
    </header>
    <ul class="cat-grid">${(widgets ? rows.map(widget) : order.map(tile)).join('')}
    </ul>
    <p class="cat-empty" hidden>Nothing matches. <button class="linkish" type="button">Clear the filters</button></p>`;

  if (widgets) watchPages(root);
  // ---- live tiles: mount when near the screen, run only while on it
  const runs = new Map();
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const c = e.target;
    if (e.isIntersecting && !runs.has(c)) {
      const r = live(c, c.dataset.piece, { text: false });
      runs.set(c, r);
      r.ready?.then(() => c.closest('.tile')?.classList.add('ready'));
    }
    runs.get(c)?.active(e.isIntersecting);
  }), { rootMargin: '200px 0px' });
  root.querySelectorAll('.tile canvas').forEach((c) => io.observe(c));
  // the controls on the wide cards
  if (widgets) {
    const of = (el) => runs.get(el.closest('.wd').querySelector('canvas'));
    root.querySelector('.cat-grid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-play]'), r = b && of(b); if (!r) return;
      const stop = !r.get().paused; r.set({ paused: stop });
      b.innerHTML = stop ? PLAY : PAUSE; b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^\w+/, stop ? 'Play' : 'Pause'));
    });
    root.querySelector('.cat-grid').addEventListener('input', (e) => of(e.target)?.set({ speed: +e.target.value }));
  }
  // tiles rise into place the first time they come on screen
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const rise = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('below'); rise.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    root.querySelectorAll('.tile').forEach((t) => { t.classList.add('below'); rise.observe(t); });
  }

  // ---- filters (shared by the area chips and the palette)
  const sel = { area: new Set(), style: new Set(), colours: new Set(), tech: new Set() };
  let query = '';
  const matches = (p, s = sel, q = query) => {
    for (const f of FACETS) { const set = s[f.key]; if (set.size && !(f.key === 'area' ? [p.area] : p[f.key] || []).some((v) => set.has(v))) return false; }
    if (q) { const hay = [p.title, p.kind, areaName(p.area), p.line, ...(p.style || []), ...(p.tech || [])].join(' ').toLowerCase(); if (!q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false; }
    return true;
  };
  const any = () => Object.values(sel).some((s) => s.size) || !!query;
  function applyGrid() {
    let n = 0;
    root.querySelectorAll('.tile').forEach((t) => { const p = projects.find((x) => x.id === t.dataset.id), on = matches(p); t.hidden = !on; n += on; });
    root.querySelector('.cat-count').textContent = `${n} of ${projects.length} pieces shown`;
    root.querySelector('.cat-grid').classList.toggle('filtered', n < projects.length);
    root.querySelector('.cat-empty').hidden = n > 0;
    root.querySelector('.chip-clear').hidden = !any();
    const only = sel.area.size === 1 ? [...sel.area][0] : sel.area.size ? null : '';
    root.querySelectorAll('.cat-chips [data-area]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.area === only)));
  }
  const clear = () => { Object.values(sel).forEach((s) => s.clear()); query = ''; applyGrid(); };
  root.querySelector('.cat-chips').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('chip-clear')) return clear();
    sel.area.clear(); if (b.dataset.area) sel.area.add(b.dataset.area);
    applyGrid();
  });
  root.querySelector('.cat-empty button').addEventListener('click', clear);

  // ---- the ⌘K palette
  const dlg = document.createElement('dialog');
  dlg.className = 'pal';
  dlg.setAttribute('aria-label', 'Search the work');
  dlg.innerHTML = `
    <div class="pal-box">
      <div class="pal-head">${SEARCH}<input type="search" placeholder="Search the work" aria-label="Search the work" autocomplete="off" spellcheck="false"><button class="pal-x" type="button" aria-label="Close">Esc</button></div>
      <div class="pal-body">
        <nav class="pal-facets" aria-label="Facets">${FACETS.map((f, i) => `<button type="button" data-go="${f.key}"${i ? '' : ' class="on"'}>${f.name}</button>`).join('')}<button type="button" data-go="results">Pieces</button></nav>
        <div class="pal-main">
          ${FACETS.map((f) => `<section class="pal-group" data-g="${f.key}"><h3>${f.name}</h3><div class="chips">${f.opts.map((o) => f.swatch
            ? `<button class="swatch" type="button" data-k="${f.key}" data-v="${esc(o.v)}" aria-pressed="false" style="--c:${COLOURS[o.v]}" title="${o.label}"><span class="sr-only">${o.label}</span></button>`
            : `<button class="chip" type="button" data-k="${f.key}" data-v="${esc(o.v)}" aria-pressed="false">${esc(o.label)} <span class="n">${count(f.key, o.v)}</span></button>`).join('')}</div></section>`).join('')}
          <section class="pal-group" data-g="results"><h3>Pieces <span class="pal-n"></span></h3><ul class="pal-results"></ul></section>
        </div>
      </div>
      <div class="pal-foot"><span class="pal-hint">Enter opens the first piece</span><button class="btn pal-reset" type="button">Reset</button><button class="btn solid pal-apply" type="button">Show in the grid</button></div>
    </div>`;
  document.body.append(dlg);
  const input = dlg.querySelector('input');
  // the palette works on a draft of the filters; "Show in the grid" applies it
  let draft = null, draftQ = '';
  const copy = (s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, new Set(v)]));
  function renderPal() {
    const hits = projects.filter((p) => matches(p, draft, draftQ));
    dlg.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(draft[b.dataset.k].has(b.dataset.v))));
    dlg.querySelector('.pal-n').textContent = hits.length;
    dlg.querySelector('.pal-results').innerHTML = hits.map((p) => `<li><a href="#${p.id}"><span class="pr-num">${p.num}</span><span class="pr-t">${esc(p.title)}<span>${esc(areaName(p.area))}, ${esc(p.kind.toLowerCase())}</span></span><span class="pr-sw">${(p.colours || []).map((c) => `<i style="--c:${COLOURS[c]}"></i>`).join('')}</span></a></li>`).join('') || '<li class="pr-none">Nothing matches.</li>';
    dlg.querySelector('.pal-apply').textContent = `Show ${hits.length} in the grid`;
  }
  let opener = null;
  function openPal() {
    if (dlg.open) return;
    opener = document.activeElement;
    draft = copy(sel); draftQ = query; input.value = query;
    renderPal(); dlg.showModal(); input.focus();
  }
  const closePal = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', () => opener?.focus?.({ preventScroll: true }));
  input.addEventListener('input', () => { draftQ = input.value.trim(); renderPal(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = dlg.querySelector('.pal-results a'); if (a) { e.preventDefault(); a.click(); } } });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) return closePal();
    const k = e.target.closest('[data-k]');
    if (k) { const s = draft[k.dataset.k]; s.has(k.dataset.v) ? s.delete(k.dataset.v) : s.add(k.dataset.v); return renderPal(); }
    const go = e.target.closest('[data-go]');
    if (go) {
      dlg.querySelectorAll('.pal-facets button').forEach((b) => b.classList.toggle('on', b === go));
      dlg.querySelector(`[data-g="${go.dataset.go}"]`).scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    if (e.target.closest('.pal-x')) return closePal();
    if (e.target.closest('.pal-reset')) { Object.values(draft).forEach((s) => s.clear()); draftQ = ''; input.value = ''; renderPal(); input.focus(); return; }
    if (e.target.closest('.pal-apply')) { Object.assign(sel, copy(draft)); query = draftQ; applyGrid(); closePal(); return; }
    if (e.target.closest('.pal-results a')) { opener = null; closePal(); }   // the link's hash opens the piece
  });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? closePal() : openPal(); }
  });
  root.querySelector('[data-palette]').addEventListener('click', openPal);

  return { open: openPal, clear };
}
