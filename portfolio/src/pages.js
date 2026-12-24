// The pieces that are whole pages of their own (public/live/: Room, Pin wall, Mercury), shown in a frame.
// With a mouse they can be used right where they lie; on a touch screen a frame would swallow the finger that wants to scroll,
// so there they are pictures that open the piece, and only the open piece runs.
export const PLAY_IN_PLACE = matchMedia('(hover: hover)').matches;
export const stillHTML = (key) => `<img class="page-still" alt="" src="./live/${key}.webp" loading="lazy" draggable="false">`;

// puts the running page over the still in `box`
export function openPage(box, key, title) {
  const f = Object.assign(document.createElement('iframe'), { className: 'page-live', title, src: `./live/${key}.html`, allow: 'autoplay' });
  let ready = false, on = true;
  const send = () => { if (ready) f.contentWindow?.postMessage({ play: on }, '*'); };
  const hear = (e) => { if (e.source === f.contentWindow && e.data?.page === 'ready') { ready = true; f.classList.add('on'); send(); } };
  addEventListener('message', hear);
  box.append(f);
  return {
    active(v) { on = v; send(); },
    stop() {
      removeEventListener('message', hear);
      // hand its pictures' memory back at once: Room holds a lot of it
      try { f.contentDocument.querySelectorAll('canvas').forEach((c) => c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()); } catch { /* not loaded, or another origin */ }
      f.remove();
    },
    owns: (w) => w === f.contentWindow,
  };
}

// every [data-page] box: loaded when it comes near, still while out of sight or under an open piece, let go of when far away
const watched = new Map();
let held = false;
const run = (w) => w.page?.active(w.seen && !held);
export function holdPages(v) { held = v; watched.forEach(run); }
export function watchPages(root) {
  if (!PLAY_IN_PLACE) return;
  const near = new IntersectionObserver((es) => es.forEach(({ target: b, isIntersecting: is }) => {
    const w = watched.get(b);
    if (is && !w.page) { w.page = openPage(b, b.dataset.page, b.dataset.title); run(w); }
    else if (!is && w.page) { w.page.stop(); w.page = null; }
  }), { rootMargin: '90% 0px' });
  const seen = new IntersectionObserver((es) => es.forEach((e) => { const w = watched.get(e.target); w.seen = e.isIntersecting; run(w); }));
  root.querySelectorAll('[data-page]').forEach((b) => { watched.set(b, { page: null, seen: false }); near.observe(b); seen.observe(b); });
}
