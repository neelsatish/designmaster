// The catalogue: where "Yeah" lands. A hairline bento grid in the manner of a component gallery (Neel's reference:
// uicapsule). Every tile plays its piece: the live ones run their shader while on screen, the placeholders show their
// wireframe under a slow scan. Captions are mono: the name on the left, the catalogue number on the right.
// The page chrome is a mono metadata frame (a live clock, a piece counter); area chips filter the grid, and the ⌘K
// palette filters by area, style, colour and technique, or jumps straight to a piece.
import { live } from './pieces.js';
import { artFor } from './art.js';

export const COLOURS = { navy: '#2c4c7c', gold: '#d4ac64', orange: '#e46434', red: '#cc2434' };
export const COLOUR_NAMES = { navy: 'Navy', gold: 'Gold', orange: 'Orange', red: 'Red' };
const pad = (n) => String(n).padStart(3, '0');
const SEARCH = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m13.2 13.2 3.6 3.6"/></svg>';
const BACK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H5M9 5.5 4.5 10 9 14.5"/></svg>';

export function createCatalogue(root, { areas, projects, esc, arrow }) {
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
  // the hero tiles: the live piece of each area takes a 2 x 2 cell
  const live1 = projects.filter((p) => p.piece);
  const order = [...projects].sort((a, b) => rank(a) - rank(b));
  // two heroes, a row of placeholders, then the other two heroes
  function rank(p) { const k = live1.indexOf(p); return k < 0 ? 10 + projects.indexOf(p) : k < 2 ? k : 100 + k; }

  root.innerHTML = `
    <div class="cat-top">
      <button class="c-back" type="button">${BACK}<span>Back to the boat</span></button>
      <button class="cat-search" type="button" data-palette aria-haspopup="dialog">${SEARCH}<span>Search the work</span><kbd>${isMac ? '⌘' : 'Ctrl'} K</kbd></button>
      <p class="cat-meta"><span>Neel Satish</span><span class="cat-clock" aria-hidden="true">--:--:--</span></p>
    </div>
    <div class="cat-bar"><div class="cat-bar-in">
      <div class="cat-chips" role="group" aria-label="Show one area">
        <button class="chip" type="button" data-area="" aria-pressed="true">All <span class="n">${pad(projects.length)}</span></button>
        ${areas.map((a) => `<button class="chip" type="button" data-area="${a.id}" aria-pressed="false" style="--c:${a.accent}"><span class="dot" aria-hidden="true"></span>${esc(a.name)} <span class="n">${pad(count('area', a.id))}</span></button>`).join('')}
        <button class="chip chip-clear" type="button" hidden>Clear filters</button>
      </div>
      <p class="cat-count" aria-live="polite"><b>${pad(projects.length)}</b> / ${pad(projects.length)} pieces</p>
    </div></div>
    <h2 id="work-h" class="sr-only">Catalogue of work</h2>
    <ul class="cat-grid">${order.map((p) => `
      <li class="tile${p.piece ? ' t-hero' : ''}" data-id="${p.id}">
        <a class="tile-link" href="#${p.id}" aria-label="${esc(p.title)}, ${esc(areaName(p.area))}, ${esc(p.kind)}">
          <span class="tile-art${p.piece ? '' : ' ph'}">${p.piece ? `<canvas data-piece="${p.piece}" aria-hidden="true"></canvas>` : artFor(p.art)}<span class="tile-wait" aria-hidden="true"></span></span>
          <span class="tile-cap"><span class="tile-name">${esc(p.title)}${arrow}</span>${p.draft ? '<span class="badge">Placeholder</span>' : `<span class="tile-num">${p.num}</span>`}</span>
        </a>
        ${p.piece ? '<span class="tile-pill" aria-hidden="true"><i></i>Live</span>' : ''}
      </li>`).join('')}
    </ul>
    <p class="cat-empty" hidden>Nothing matches. <button class="linkish" type="button">Clear the filters</button></p>`;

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
  root.querySelectorAll('.tile-art.ph').forEach((a) => a.closest('.tile').classList.add('ready'));

  // ---- the clock in the frame
  const clock = root.querySelector('.cat-clock');
  const fmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZoneName: 'short' });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 1000);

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
    root.querySelector('.cat-count').innerHTML = `<b>${pad(n)}</b> / ${pad(projects.length)} pieces`;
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
      <div class="pal-foot"><span class="pal-hint">↵ opens the first piece</span><button class="btn pal-reset" type="button">Reset</button><button class="btn solid pal-apply" type="button">Show in the grid</button></div>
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
    dlg.querySelector('.pal-results').innerHTML = hits.map((p) => `<li><a href="#${p.id}"><span class="pr-num">${p.num}</span><span class="pr-t">${esc(p.title)}<span>${esc(areaName(p.area))} · ${esc(p.kind)}</span></span><span class="pr-sw">${(p.colours || []).map((c) => `<i style="--c:${COLOURS[c]}"></i>`).join('')}</span></a></li>`).join('') || '<li class="pr-none">Nothing matches.</li>';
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
