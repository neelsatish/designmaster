// Photos and videos from the shoot (web copies live in public/media).
const BASE = import.meta.env.BASE_URL;
const photo = (id) => id.startsWith('look-') ? `${BASE}media/stills/${id}.webp` : `${BASE}media/photos/${id}.webp`;
const vid = (id) => `${BASE}media/videos/${id}.mp4`;
// each look video gets its own cover frame, picked from the video
const COVERS = { 'look-1': 'look-1-2', 'look-2': 'look-2-4', 'look-3': 'look-3-3', 'look-4': 'look-4-7', 'look-5': 'look-5-5', 'look-6': 'look-6-4', 'look-7': 'look-7-7' };
const poster = (id) => COVERS[id] ? photo(COVERS[id]) : `${BASE}media/videos/${id}.jpg`;

const REELS = [
  { id: 'look-1', n: '01' }, { id: 'look-2', n: '02' }, { id: 'look-3', n: '03', alt: 'look-3-kannada' },
  { id: 'look-4', n: '04' }, { id: 'look-5', n: '05' }, { id: 'look-6', n: '06' }, { id: 'look-7', n: '07' },
];
// one entry per look: a lead picture, then the rest (photos from the shoot, or stills from that look's video)
const P1 = (x) => `look1-DSC${x}`, P2 = (x) => `look2-DSC${x}`;
const LOOKS = [
  { n: '01', colour: 'Indigo checks, a red pallu', sw: ['#2f2347', '#8f2a2a'], pics: [P1('08606'), P1('08627'), P1('08594'), P1('08643'), P1('08588')] },
  { n: '02', colour: 'Orange silk, a peacock pallu', sw: ['#e2552b', '#3b2a6b'], pics: [P2('08709'), P2('08741'), P2('08758'), P2('08781'), P2('08725')] },
  { n: '03', colour: 'Turquoise silk, a black and gold border', sw: ['#2a9bb5', '#1d1a16'], pics: ['look-3-4', 'look-3-1', 'look-3-2', 'look-3-6'] },
  { n: '04', colour: 'Maroon and gold', sw: ['#6b1424', '#b08b46'], pics: ['look-4-1', 'look-4-6', 'look-4-4', 'look-4-3', 'look-4-5'] },
  { n: '05', colour: 'Pink, a blue border', sw: ['#c4245a', '#2b2f7a'], pics: ['look-5-6', 'look-5-7', 'look-5-4', 'look-5-3'] },
  { n: '06', colour: 'Mustard, a black pallu', sw: ['#d9a521', '#211d18'], pics: ['look-6-7', 'look-6-3', 'look-6-6', 'look-6-1', 'look-6-5'] },
  { n: '07', colour: 'Rose pink silk', sw: ['#e0607e', '#a8324e'], pics: ['look-7-2', 'look-7-5', 'look-7-1', 'look-7-4', 'look-7-6'] },
];
const LOUPES = [
  { id: 'look1-DSC08650', cap: 'Look 01 · the pallu border' },
  { id: 'look2-DSC08722', cap: 'Look 02 · the peacock pallu' },
  { id: 'look2-DSC08805', cap: 'Look 02 · zari on the drape' },
];

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initMedia() {
  heroVideo(); intro(); snaps(); marquee(); reels(); lookbook(); loupes(); lightbox(); cursor();
  for (const img of document.querySelectorAll('img[data-photo]')) { img.src = photo(img.dataset.photo); img.loading = 'lazy'; }
}

/* ---------- hero teaser in the arch ---------- */
function heroVideo() {
  const v = document.querySelector('.arch-video');
  v.poster = poster('teaser'); v.src = vid('teaser');
  if (reduced) { v.removeAttribute('autoplay'); v.pause(); }
}

/* ---------- opening: a maroon pallu sweeps off the page (once per visit) ---------- */
function intro() {
  const el2 = document.querySelector('.intro');
  if (!el2) return;
  if (reduced || sessionStorage.getItem('seerey-intro')) { el2.remove(); return; }
  sessionStorage.setItem('seerey-intro', '1');
  const go = () => { el2.classList.add('go'); setTimeout(() => el2.remove(), 1600); };
  if (document.readyState === 'complete') setTimeout(go, 700); else addEventListener('load', () => setTimeout(go, 500), { once: true });
  setTimeout(go, 2600); // never hold the page longer than this
}

/* ---------- the taped snapshots drift a little with the cursor ---------- */
function snaps() {
  if (reduced || !matchMedia('(hover: hover)').matches) return;
  const hero = document.querySelector('.hero'), s = [...document.querySelectorAll('.snap')];
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    s.forEach((n, i) => { const k = i ? -14 : 18; n.style.setProperty('--px', `${x * k}px`); n.style.setProperty('--py', `${y * k}px`); });
  });
}

/* ---------- red band with yellow words, scrolling ---------- */
function marquee() {
  const sets = [
    ['Seerey', '<span lang="kn">ಸೀರೆ</span>', '<em>Seven looks</em>', 'Silk and zari', '<em>Draped in the garden</em>', 'Made to be worn'],
    ['<span lang="kn">ಸೀರೆ</span>', '<em>Indigo</em>', 'Peacock pallu', '<em>Marigold</em>', 'Temple borders', '<em>Seerey</em>'],
  ];
  document.querySelectorAll('.marquee-track').forEach((t, k) => {
    const run = sets[k % 2].map((w) => `<span>${w}</span><i>✿</i>`).join('');
    t.innerHTML = run + run + run + run;
  });
}

/* ---------- look videos: a snap carousel, the centred one plays ---------- */
function reels() {
  const list = document.querySelector('.reels');
  const count = document.querySelector('.reel-count b');
  REELS.forEach((r, i) => {
    const li = el('li', 'reel');
    li.innerHTML = `<button type="button" class="reel-btn" data-open-video="${r.id}" aria-label="Play look ${r.n} with sound">
      <video muted loop playsinline preload="none" poster="${poster(r.id)}" data-src="${vid(r.id)}"></video>
      <span class="reel-tag"><b>Look ${r.n}</b></span>
      <span class="reel-name" data-ph>[Saree name]</span>
      <span class="reel-prog"><i></i></span></button>${r.alt ? `<button type="button" class="reel-kn" data-open-video="${r.alt}" lang="kn" aria-label="Play look 03 in Kannada">ಕನ್ನಡ</button>` : ''}`;
    li.dataset.i = i;
    list.append(li);
  });
  const items = [...list.children];
  let active = -1;
  const setActive = (i) => {
    if (i === active) return; active = i;
    count.textContent = String(i + 1).padStart(2, '0');
    items.forEach((li, j) => {
      const v = li.querySelector('video');
      li.classList.toggle('on', j === i);
      if (j === i && !reduced) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
    });
  };
  // the card nearest the left edge is the active one
  const pick = () => {
    const pad = parseFloat(getComputedStyle(list).paddingLeft), edge = list.getBoundingClientRect().left + pad;
    let best = 0, bd = Infinity;
    items.forEach((li, j) => { const d = Math.abs(li.getBoundingClientRect().left - edge); if (d < bd) { bd = d; best = j; } });
    setActive(best);
  };
  let tick = 0;
  list.addEventListener('scroll', () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(pick); }, { passive: true });
  const go = (d) => { const j = Math.max(0, Math.min(items.length - 1, active + d)); items[j].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', inline: 'start', block: 'nearest' }); };
  document.querySelectorAll('[data-reel]').forEach((b) => b.addEventListener('click', () => go(+b.dataset.reel)));
  // play only while the section is on screen
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { active = -1; pick(); } else items.forEach((li) => li.querySelector('video').pause());
  }, { threshold: 0.3 }).observe(list);
  // progress line on the playing card
  const loop = () => {
    const li = items[active]; if (li) { const v = li.querySelector('video'); if (v.duration) li.querySelector('.reel-prog i').style.transform = `scaleX(${v.currentTime / v.duration})`; }
    requestAnimationFrame(loop);
  };
  loop();
  // drag to scroll with a mouse
  let down = null;
  list.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') down = { x: e.clientX, s: list.scrollLeft, moved: false }; });
  addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 4) { down.moved = true; list.classList.add('dragging'); } list.scrollLeft = down.s - dx; });
  addEventListener('pointerup', () => { if (!down) return; const m = down.moved; down = null; list.classList.remove('dragging'); if (m) { list.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); pick(); go(0); } });
}

/* ---------- lookbook: a tab per look, a lead picture and a grid ---------- */
function lookbook() {
  const tabs = document.querySelector('.lb-tabs'), panel = document.querySelector('.lb-panel');
  LOOKS.forEach((l, i) => {
    const b = el('button', 'lb-tab', `<i style="--a:${l.sw[0]};--b:${l.sw[1]}"></i>${l.n}`);
    b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', `Look ${l.n}`);
    b.addEventListener('click', () => show(i));
    tabs.append(b);
  });
  const show = (i) => {
    const l = LOOKS[i];
    [...tabs.children].forEach((t, j) => t.setAttribute('aria-selected', String(j === i)));
    const [lead, ...rest] = l.pics;
    panel.innerHTML = `
      <figure class="lb-lead"><button type="button" data-open-photo="${lead}" aria-label="Open photo"><img src="${photo(lead)}" alt="Look ${l.n}"></button></figure>
      <div class="lb-info">
        <span class="lb-n">${l.n}</span>
        <h3 data-ph>[Saree name]</h3>
        <p>${l.colour}</p>
        <div class="lb-sw"><i style="background:${l.sw[0]}"></i><i style="background:${l.sw[1]}"></i></div>
        <button type="button" class="btn btn-solid lb-watch" data-open-video="look-${i + 1}">Watch look ${l.n}</button>
      </div>
      <div class="lb-grid n${rest.length}">${rest.map((id) => `<figure><button type="button" data-open-photo="${id}" aria-label="Open photo"><img src="${photo(id)}" alt="Look ${l.n}" loading="lazy"></button></figure>`).join('')}</div>`;
    panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in');
  };
  show(0);
}

/* ---------- loupe: a round magnifier follows the pointer ---------- */
function loupes() {
  const wrap = document.querySelector('.loupes');
  for (const { id, cap } of LOUPES) {
    const f = el('figure', 'loupe');
    f.innerHTML = `<div class="loupe-img"><img src="${photo(id)}" alt="${cap}" loading="lazy" width="1067" height="1600"><span class="lens" aria-hidden="true"></span></div><figcaption>${cap}</figcaption>`;
    wrap.append(f);
    const box = f.querySelector('.loupe-img'), lens = f.querySelector('.lens');
    lens.style.backgroundImage = `url(${photo(id)})`;
    const Z = 2.6;
    box.addEventListener('pointermove', (e) => {
      const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, L = lens.offsetWidth / 2;
      lens.style.transform = `translate(${x - L}px, ${y - L}px)`;
      lens.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`;
      lens.style.backgroundPosition = `${-(x * Z - L)}px ${-(y * Z - L)}px`;
      box.classList.add('look');
    });
    box.addEventListener('pointerleave', () => box.classList.remove('look'));
  }
}

/* ---------- lightbox for photos and videos ---------- */
function lightbox() {
  const dlg = document.querySelector('.lightbox');
  const stage = dlg.querySelector('.lb-stage'), cap = dlg.querySelector('.lb-cap');
  let list = [], i = 0, kind = 'photo';
  const show = () => {
    stage.replaceChildren();
    if (kind === 'photo') {
      const im = el('img'); im.src = photo(list[i]); im.alt = ''; stage.append(im);
      cap.textContent = `Look ${LOOKS.find((l) => l.pics.includes(list[i]))?.n ?? ''} · ${i + 1} of ${list.length}`;
    } else {
      const v = el('video'); v.src = list[i] === 'teaser' ? vid('teaser') : vid(list[i]); v.poster = poster(list[i]);
      v.controls = true; v.autoplay = true; v.playsInline = true; stage.append(v);
      const r = REELS.find((x) => x.id === list[i]);
      cap.textContent = r ? `Look ${r.n}` : list[i] === 'look-3-kannada' ? 'Look 03 · Kannada' : 'Teaser';
    }
    dlg.classList.toggle('single', list.length < 2);
  };
  const open = (k, l, j) => {
    kind = k; list = l; i = j; show();
    document.querySelectorAll('video').forEach((v) => { if (!stage.contains(v)) v.dataset.was = v.paused ? '' : '1'; if (!stage.contains(v)) v.pause(); });
    dlg.showModal();
  };
  const step = (d) => { i = (i + d + list.length) % list.length; show(); };
  dlg.addEventListener('close', () => {
    stage.replaceChildren();
    document.querySelectorAll('video[data-was="1"]').forEach((v) => v.play().catch(() => {}));
  });
  dlg.querySelector('.lb-x').onclick = () => dlg.close();
  dlg.querySelector('.lb-prev').onclick = () => step(-1);
  dlg.querySelector('.lb-next').onclick = () => step(1);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
  let sx = null;
  stage.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); sx = null; });

  const all = LOOKS.flatMap((l) => l.pics);
  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-open-photo]');
    if (p) { const k = all.indexOf(p.dataset.openPhoto); if (k < 0) open('photo', [p.dataset.openPhoto], 0); else open('photo', all, k); return; }
    const v = e.target.closest('[data-open-video]');
    if (v) {
      const id = v.dataset.openVideo;
      if (id === 'teaser' || id === 'look-3-kannada') open('video', [id], 0);
      else { const ids = REELS.map((r) => r.id); open('video', ids, ids.indexOf(id)); }
    }
  });
}

/* ---------- a soft cursor label over photos and videos (mouse only) ---------- */
function cursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || reduced) return;
  const c = document.querySelector('.cursor'), label = c.querySelector('span');
  let x = 0, y = 0, cx = 0, cy = 0;
  addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    const t = e.target.closest('[data-open-video], [data-open-photo]');
    c.classList.toggle('show', !!t);
    if (t) label.textContent = t.dataset.openVideo ? 'Play' : 'View';
  });
  const loop = () => { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; c.style.transform = `translate(${cx}px, ${cy}px)`; requestAnimationFrame(loop); };
  loop();
}
