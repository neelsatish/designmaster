// The cut between the laptop and the work: the screen fades to the page colour, the jump happens underneath (land), and the
// new place fades up. The camera is falling into the laptop's screen meanwhile (voyage.js), which already shows the ring of
// cards the page lands on, so the two read as one move.
export async function warp(el, { land, wait = 0 }) {
  const fade = (from, to, ms) => el.animate([{ opacity: from }, { opacity: to }], { duration: ms, easing: 'ease', fill: 'forwards' }).finished;
  el.classList.add('on');
  await new Promise((r) => setTimeout(r, wait));
  await fade(0, 1, 300);
  land?.();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await fade(1, 0, 520);
  el.classList.remove('on');
  el.getAnimations().forEach((a) => a.cancel());
}
