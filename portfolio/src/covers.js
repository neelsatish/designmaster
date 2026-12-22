// The covers for pieces that aren't made yet: photographs-to-be under a cloth, rendered in Blender (tools/covers.py).
// Each was lit from the left and again from the right; the page fades between the two, so the light follows the cursor
// across the cloth, and drifts by itself when nobody is pointing at it.
export const coverHTML = (key) => `
  <span class="cover" aria-hidden="true"><img alt="" src="./covers/${key}-wide-l.webp" loading="lazy" draggable="false"><img alt="" src="./covers/${key}-wide-r.webp" loading="lazy" draggable="false"></span>`;

// one listener serves every cover on the page
if (matchMedia('(hover: hover)').matches) document.addEventListener('pointermove', (e) => {
  const c = e.target.closest?.('.tile-link, .panel-art')?.querySelector('.cover');
  document.querySelectorAll('.cover.held').forEach((x) => { if (x !== c) x.classList.remove('held'); });
  if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty('--l', Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)).toFixed(3));
  c.classList.add('held');
});
