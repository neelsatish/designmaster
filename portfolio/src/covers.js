// The covers for pieces that aren't made yet: photographs-to-be under a cloth, rendered in Blender (tools/covers.py).
// Each was lit from the left and again from the right; the page fades between the two, so the light follows the cursor
// across the cloth, and drifts by itself when nobody is pointing at it.
export const coverHTML = (key) => `
  <span class="cover" aria-hidden="true"><img alt="" src="./covers/${key}-wide-l.webp" loading="lazy" draggable="false"><img alt="" src="./covers/${key}-wide-r.webp" loading="lazy" draggable="false"></span>`;

// The cursor has left: the drift (the `light` animation in style.css) takes over from where the light is now. Without this it
// would begin again from the left, and the picture would seem to flip.
function letGo(c) {
  const l = Math.min(1, Math.max(0, +getComputedStyle(c).getPropertyValue('--l') || 0));
  const s = 0.5 - Math.sin(Math.asin(1 - 2 * l) / 3), u = 1 - s;                // how far along ease-in-out reaches l
  const x = 1.26 * s * u * u + 1.74 * s * s * u + s * s * s;
  c.style.animationDelay = `${(-14 * (0.12 + 0.76 * x)).toFixed(3)}s`;        // 14 s long, moving between 12% and 88%
  c.classList.remove('held');
}

// one listener serves every cover on the page
if (matchMedia('(hover: hover)').matches) document.addEventListener('pointermove', (e) => {
  const c = e.target.closest?.('.tile-link, .panel-art')?.querySelector('.cover');
  document.querySelectorAll('.cover.held').forEach((x) => { if (x !== c) letGo(x); });
  if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty('--l', Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)).toFixed(3));
  c.classList.add('held');
});
