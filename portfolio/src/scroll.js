// Smooth wheel scrolling for the work part (Lenis). It eases the page's own scroll, so everything that listens to the
// scroll still works. It exists only while the work is open: the voyage eases its own camera, and touch stays native.
import Lenis from 'lenis';

export function smoothScroll(reduce) {
  if (reduce) return null;
  let l = null;
  return {
    start() { l ||= new Lenis({ lerp: 0.12, autoRaf: true, prevent: (el) => !!el.closest?.('.panel, .all, dialog') }); },
    stop() { l?.destroy(); l = null; },
    scrollTo(y, o) { if (l) l.scrollTo(y, o); else scrollTo(0, y); },
  };
}
