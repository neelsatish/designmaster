// Wood-and-moss pieces down the page, generated in ChatGPT to match the hero driftwood (cut-outs on transparent
// backgrounds, source PNGs in Neel's Seerey\wood folder). Each piece hangs from a section edge. Where a piece's wood
// is cut off by its frame, that end either runs off the side of the page or fades out, so no hard cut shows.
//   at:   the section it hangs from;  y: offset from that section's top, as a fraction of the piece's height
//   side: 'left' | 'right' | 'span' (span: wider than the page, both ends run off it)
//   w:    width in px at a 1440 px wide page (scaled with the page; phones get pw if given)
//   over: px past the page edge;  fade: [top, bottom] fractions of the piece's height that fade out
const files = import.meta.glob('./assets/wood/*.webp', { eager: true, import: 'default' });
const PIECES = [
  // A sweeps down and left from the right edge, out from under the hero; its cut end runs off the page
  { file: 'piece-a.webp', at: '#story', y: -0.62, side: 'right', w: 560, pw: 260, over: 30 },
  // D lies along the bottom of the story section from the left edge; left end off the page, right end fades
  { file: 'piece-d.webp', at: '#collection', y: -0.72, side: 'left', w: 720, pw: 300, over: 260, fadeX: [0, 0.16] },
  // C climbs the right edge through the collection, forked twig at the top
  { file: 'piece-c.webp', at: '#collection', y: -0.05, side: 'right', w: 280, pw: 110, over: 110, fade: [0.1, 0.12] },
  // B runs down the left edge into the visit section, and E, the root end, catches it above the footer
  { file: 'piece-b.webp', at: '#visit', y: -0.42, side: 'left', w: 220, pw: 100, over: 80, fade: [0.12, 0.1] },
  { file: 'piece-e.webp', at: '.foot', y: -0.95, side: 'left', w: 270, pw: 130, over: 100, fade: [0.14, 0] },
];

export function initDecor(layer) {
  function place() {
    layer.replaceChildren();
    layer.style.height = '0px';
    layer.style.height = `${document.documentElement.scrollHeight}px`;   // the layer clips pieces that hang past the page sides
    const W = document.documentElement.clientWidth, phone = W < 760, k = Math.min(1, W / 1440);
    for (const p of PIECES) {
      const src = files[`./assets/wood/${p.file}`];
      const sec = document.querySelector(p.at);
      if (!src || !sec) continue;
      const img = new Image();
      img.src = src; img.alt = ''; img.decoding = 'async';
      const w = phone && p.pw ? p.pw : p.w * k;
      img.style.width = `${w}px`;
      if (p.side === 'span') img.style.left = `${(W - w) / 2}px`;
      else img.style[p.side] = `${-(p.over ?? 0) * (phone ? 0.4 : k)}px`;
      const fade = (dir, [a, b]) => `linear-gradient(${dir}, transparent 0, #000 ${a * 100}%, #000 ${100 - b * 100}%, transparent 100%)`;
      if (p.fade || p.fadeX) img.style.maskImage = img.style.webkitMaskImage = p.fade ? fade('to bottom', p.fade) : fade('to right', p.fadeX);
      const put = () => { img.style.top = `${sec.getBoundingClientRect().top + scrollY + p.y * w * img.naturalHeight / img.naturalWidth}px`; };
      img.complete ? put() : (img.onload = put);
      layer.append(img);
    }
  }
  let t;
  const again = () => { clearTimeout(t); t = setTimeout(place, 150); };
  addEventListener('resize', again);
  document.fonts?.ready.then(again);
  place();
}
