// Photos and videos from the shoot (web copies live in public/media).
const BASE = import.meta.env.BASE_URL;
const photo = (id) => `${BASE}media/photos/${id}.webp`;
const vid = (id) => `${BASE}media/videos/${id}.mp4`;
const poster = (id) => `${BASE}media/videos/${id}.jpg`;

const REELS = [
  { id: 'look-1', n: '01' }, { id: 'look-2', n: '02' }, { id: 'look-3', n: '03' },
  { id: 'look-3-kannada', n: '03', note: 'ಕನ್ನಡ' }, { id: 'look-4', n: '04' }, { id: 'look-5', n: '05' },
  { id: 'look-6', n: '06' }, { id: 'look-7', n: '07' },
];
const LOOK1 = ['08606', '08627', '08594', '08652', '08643', '08588', '08667', '08637', '08682', '08672'].map((x) => `look1-DSC${x}`);
const LOOK2 = ['08703', '08722', '08753', '08741', '08718', '08758', '08709', '08781', '08725', '08810'].map((x) => `look2-DSC${x}`);
const LOUPES = [
  { id: 'look1-DSC08650', cap: 'Look 01 · the pallu border' },
  { id: 'look2-DSC08722', cap: 'Look 02 · the peacock pallu' },
  { id: 'look2-DSC08805', cap: 'Look 02 · zari on the drape' },
];

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initMedia() {
  heroVideo(); marquee(); reels(); lookbook(); loupes(); lightbox(); cursor();
  for (const img of document.querySelectorAll('img[data-photo]')) { img.src = photo(img.dataset.photo); img.loading = 'lazy'; }
}

/* ---------- hero teaser in the arch ---------- */
function heroVideo() {
  const v = document.querySelector('.arch-video');
  v.poster = poster('teaser'); v.src = vid('teaser');
  if (reduced) { v.removeAttribute('autoplay'); v.pause(); }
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
    li.innerHTML = `<button type="button" class="reel-btn" data-open-video="${r.id}" aria-label="Play look ${r.n}${r.note ? ' in Kannada' : ''} with sound">
      <video muted loop playsinline preload="none" poster="${poster(r.id)}" data-src="${vid(r.id)}"></video>
      <span class="reel-tag"><b>Look ${r.n}</b>${r.note ? ` <span lang="kn">${r.note}</span>` : ''}</span>
      <span class="reel-name" data-ph>[Saree name]</span>
      <span class="reel-prog"><i></i></span></button>`;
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

/* ---------- lookbook: pinned, scrolling down moves the photos sideways ---------- */
function lookbook() {
  const sec = document.querySelector('.lookbook');
  const track = document.querySelector('.lb-track');
  const bar = document.querySelector('.lb-bar i');
  const add = (ids, n, colour) => {
    track.append(el('div', 'lb-title', `<span class="lb-n">${n}</span><h3 data-ph>[Saree name]</h3><p>${colour}</p>`));
    ids.forEach((id, i) => {
      const f = el('figure', `lb-ph lb-ph-${i % 3}`);
      f.innerHTML = `<button type="button" data-open-photo="${id}" aria-label="Open photo"><img src="${photo(id)}" alt="Look ${n}, photo ${i + 1}" loading="lazy" decoding="async" width="1067" height="1600"></button>`;
      track.append(f);
    });
  };
  add(LOOK1, '01', 'Indigo checks, a red pallu');
  add(LOOK2, '02', 'Orange silk, a peacock pallu');
  const wide = matchMedia('(min-width: 900px)');
  let span = 0;
  const measure = () => {
    if (!wide.matches || reduced) { sec.style.height = ''; track.style.transform = ''; span = 0; return; }
    span = track.scrollWidth - innerWidth + 64;
    sec.style.height = `${span * 0.7 + innerHeight}px`; // the photos move a bit faster than the page
    update();
  };
  const update = () => {
    if (!span) return;
    const p = Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / (span * 0.7)));
    track.style.transform = `translate3d(${-p * span}px,0,0)`;
    bar.style.transform = `scaleX(${p})`;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', measure); wide.addEventListener('change', measure);
  track.querySelectorAll('img').forEach((im) => im.addEventListener('load', measure, { once: true }));
  measure();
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
      cap.textContent = `${list[i].startsWith('look1') ? 'Look 01' : 'Look 02'} · ${i + 1} of ${list.length}`;
    } else {
      const v = el('video'); v.src = list[i] === 'teaser' ? vid('teaser') : vid(list[i]); v.poster = poster(list[i]);
      v.controls = true; v.autoplay = true; v.playsInline = true; stage.append(v);
      const r = REELS.find((x) => x.id === list[i]);
      cap.textContent = r ? `Look ${r.n}${r.note ? ' · Kannada' : ''}` : 'Teaser';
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

  const all = [...LOOK1, ...LOOK2];
  document.addEventListener('click', (e) => {
    const p = e.target.closest('[data-open-photo]');
    if (p) { open('photo', all, all.indexOf(p.dataset.openPhoto)); return; }
    const v = e.target.closest('[data-open-video]');
    if (v) {
      const id = v.dataset.openVideo;
      if (id === 'teaser') open('video', ['teaser'], 0);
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
