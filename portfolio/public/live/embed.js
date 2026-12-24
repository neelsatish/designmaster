// Loaded first by each page in this folder, so the portfolio (src/pages.js) can hold it still while nobody sees it:
// it answers { play: true | false }, and tells the portfolio when the page has drawn itself and when Escape is pressed
// (unless the page says, with keepsEscape(), that it has something of its own to step out of first).
{
  const raf = window.requestAnimationFrame.bind(window), waiting = [], sounds = [];
  let on = true, hushed = [];
  window.requestAnimationFrame = (f) => (on ? raf(f) : (waiting.push(f), 0));
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) window.AudioContext = class extends AC { constructor(...a) { super(...a); sounds.push(this); } };
  const tell = (page) => { if (parent !== window) parent.postMessage({ page }, '*'); };
  addEventListener('message', (e) => {
    if (e.source !== parent || typeof e.data?.play !== 'boolean' || e.data.play === on) return;
    on = e.data.play;
    if (on) { hushed.forEach((s) => s.resume()); hushed = []; waiting.splice(0).forEach((f) => raf(f)); }
    else { hushed = sounds.filter((s) => s.state === 'running'); hushed.forEach((s) => s.suspend()); }
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !window.keepsEscape?.()) tell('escape'); });
  const look = setInterval(() => { if (window.ready) { clearInterval(look); tell('ready'); } }, 80);
}
